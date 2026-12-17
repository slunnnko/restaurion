import { badJson, createSession, jsonResponse, loadOwnProfile, noDb, rateLimit, readJson, sha256Hex } from '../_shared.ts';
import type { PagesContext } from '../_shared.ts';
import { hashPassword, validateNewPassword } from '../_lib/password.ts';
import { deriveDirectoryGroup } from '../_lib/validate.ts';
import { LISTING_NAME_ERROR, listingNameColumns } from '../../../src/lib/names.ts';

const MAX_ATTEMPTS = 5;

/**
 * POST /api/auth/verify-code {email, code, consent: true, directoryVisible?: boolean, newPassword?: string}
 * S newPassword (reset hesla) se heslo nastaví a smažou se všechny dosavadní relace uživatele.
 * D67: source='listing' + name ("Jméno nebo firma", povinné, 3+ znaky) = tiché založení účtu při zveřejnění inzerátu:
 * nový profil dostane jméno a directory_visible=0; existující profil se jménem se nemění; profilu bez jména jméno doplní
 * a skryje ho z Adresáře (dosud v něm kvůli chybějícímu jménu nebyl).
 * Max. 5 pokusů na nejnovější kód e-mailu, 30/h na IP. directoryVisible=false skryje i existující profil (true nikdy nezapne zpět). Vytvoří profil, nastaví consent_at a cookie `restaurion_session` na 30 dní.
 */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!env.DB) return noDb();
  const db = env.DB;

  const body = await readJson<{
    email?: unknown;
    code?: unknown;
    consent?: unknown;
    directoryVisible?: unknown;
    newPassword?: unknown;
    source?: unknown;
    name?: unknown;
  }>(request);
  if (!body) return badJson();

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!email || !/^\d{6}$/.test(code)) {
    return jsonResponse({ error: 'Zadejte e-mail i 6místný kód.' }, 400);
  }
  if (body.consent !== true) {
    return jsonResponse(
      { error: 'Pro přihlášení je nutný souhlas se zpracováním údajů.', fieldErrors: { consent: 'Souhlas je povinný.' } },
      400
    );
  }

  // Validated before any code attempt is consumed.
  const forListing = body.source === 'listing';
  const listingName = forListing ? listingNameColumns(body.name) : null;
  if (forListing && !listingName) {
    return jsonResponse(
      { error: LISTING_NAME_ERROR, fieldErrors: { name: LISTING_NAME_ERROR } },
      400
    );
  }
  let newPassword: string | null = null;
  if (body.newPassword !== undefined && body.newPassword !== null) {
    const pwError = validateNewPassword(body.newPassword);
    if (pwError) return jsonResponse({ error: pwError, fieldErrors: { newPassword: pwError } }, 400);
    newPassword = body.newPassword as string;
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (!(await rateLimit(db, 'verify-ip', ip, 30, 60))) {
    return jsonResponse({ error: 'Příliš mnoho pokusů. Zkuste to znovu za hodinu.' }, 429);
  }

  // Guesses are compared against every live code but counted only on the latest one, so cap them per e-mail too.
  if (!(await rateLimit(db, 'verify-email', email, 10, 60))) {
    return jsonResponse({ error: 'Příliš mnoho pokusů, vyžádej si nový kód.' }, 429);
  }

  try {
    // Consume an attempt on the latest unexpired code first (atomic), so parallel guesses cannot exceed the cap.
    const consumed = await db
      .prepare(
        `UPDATE login_codes SET attempts = attempts + 1
         WHERE id = (SELECT id FROM login_codes WHERE email = ? AND expires_at > datetime('now') ORDER BY id DESC LIMIT 1)
           AND attempts < ? RETURNING id`
      )
      .bind(email, MAX_ATTEMPTS)
      .first<{ id: number }>();
    if (!consumed) {
      const live = await db
        .prepare(`SELECT id FROM login_codes WHERE email = ? AND expires_at > datetime('now') LIMIT 1`)
        .bind(email)
        .first<{ id: number }>();
      if (!live) return jsonResponse({ error: 'Kód je neplatný nebo vypršel.' }, 401);
      return jsonResponse({ error: 'Příliš mnoho pokusů, vyžádej si nový kód.' }, 429);
    }

    // Any unexpired code of this e-mail is valid, so a newer code requested by someone else does not lock the owner out.
    const codeHash = await sha256Hex(`${email}:${code}`);
    const match = await db
      .prepare(`SELECT id FROM login_codes WHERE email = ? AND code_hash = ? AND expires_at > datetime('now') LIMIT 1`)
      .bind(email, codeHash)
      .first<{ id: number }>();
    if (!match) {
      return jsonResponse({ error: 'Kód je neplatný nebo jeho platnost vypršela.' }, 401);
    }

    // Hash before the code is consumed, so a failure here does not burn the user's code.
    const newHash = newPassword !== null ? await hashPassword(newPassword) : null;

    await db.prepare(`DELETE FROM login_codes WHERE email = ?`).bind(email).run();

    let profile = await db
      .prepare(`SELECT id, name FROM profiles WHERE LOWER(email) = ? LIMIT 1`)
      .bind(email)
      .first<{ id: string; name: string | null }>();

    if (!profile && listingName) {
      // D67: a silent account from the listing form starts hidden from the Adresář.
      const newUserId = `u-${crypto.randomUUID().slice(0, 8)}`;
      await db
        .prepare(
          `INSERT INTO profiles (id, name, first_name, last_name, company_name, directory_group, role, verification_status,
             region, city, bio, email, availability, consent_at, directory_visible)
           VALUES (?, ?, ?, ?, ?, ?, 'unlicensed_craftsman', 'not_applicable', '', '—', '', ?, 'available_now', datetime('now'), 0)`
        )
        .bind(
          newUserId,
          listingName.name,
          listingName.first,
          listingName.last,
          listingName.company,
          deriveDirectoryGroup(null, listingName.company),
          email
        )
        .run();
      profile = { id: newUserId, name: listingName.name };
    } else if (!profile) {
      const newUserId = `u-${crypto.randomUUID().slice(0, 8)}`;
      // Opt-out: listed in the directory unless the login form said otherwise.
      const directoryVisible = body.directoryVisible === false ? 0 : 1;
      await db
        .prepare(
          `INSERT INTO profiles (id, name, role, verification_status, region, city, bio, email, availability, consent_at, directory_visible)
           VALUES (?, '', 'unlicensed_craftsman', 'not_applicable', '', '—', '', ?, 'available_now', datetime('now'), ?)`
        )
        .bind(newUserId, email, directoryVisible)
        .run();
      profile = { id: newUserId, name: '' };
    } else {
      await db
        .prepare(`UPDATE profiles SET consent_at = datetime('now') WHERE id = ? AND consent_at IS NULL`)
        .bind(profile.id)
        .run();
      // An opt-out at login always hides the profile; `true` never re-enables someone who opted out.
      if (body.directoryVisible === false) {
        await db.prepare(`UPDATE profiles SET directory_visible = 0 WHERE id = ?`).bind(profile.id).run();
      }
      // D67: an existing account keeps its name and Adresář setting; the form only fills a missing name.
      // A nameless profile was never listed (name rule), so filling the name hides it instead of publishing it.
      if (listingName && (profile.name ?? '').trim().length < 3) {
        await db
          .prepare(`UPDATE profiles SET name = ?, first_name = ?, last_name = ?, company_name = ?, directory_visible = 0, directory_group = CASE WHEN TRIM(COALESCE(licence_number, '')) <> '' THEN 'licensed' ELSE ? END WHERE id = ?`)
          .bind(listingName.name, listingName.first, listingName.last, listingName.company, deriveDirectoryGroup(null, listingName.company), profile.id)
          .run();
      }
    }

    if (newHash !== null) {
      // One batch (atomic in D1): a reset sets the password and logs the user out everywhere, or does neither.
      await db.batch([
        db
          .prepare(`UPDATE profiles SET password_hash = ?, password_set_at = datetime('now') WHERE id = ?`)
          .bind(newHash, profile.id),
        db.prepare(`DELETE FROM auth_sessions WHERE user_id = ?`).bind(profile.id),
      ]);
    }

    const cookie = await createSession(db, profile.id);
    const user = await loadOwnProfile(db, profile.id, env);
    return jsonResponse({ user }, 200, { 'Set-Cookie': cookie });
  } catch (err) {
    console.error('Chyba při POST /api/auth/verify-code:', err);
    return jsonResponse({ error: 'Nepodařilo se dokončit přihlášení.' }, 500);
  }
}
