import { badJson, jsonResponse, loadOwnProfile, noDb, rateLimit, readJson, requireUser } from './_shared.ts';
import type { PagesContext } from './_shared.ts';
import { stripTitles } from '../../src/lib/names.ts';
import { PROFILE_REGIONS } from '../../src/lib/regions.ts';
import {
  deriveDirectoryGroup,
  isHttpUrl,
  isThemePreference,
  normalizeFacebook,
  normalizeInstagram,
  normalizePhone,
  normalizeWhatsapp,
  displayName,
  splitName,
  str,
  validateNameParts,
  validCraftIds,
  validationResponse,
} from './_lib/validate.ts';
import type { FieldErrors } from './_lib/validate.ts';
import {
  LICENCE_CHECK_BUCKET,
  LICENCE_CHECK_MAX,
  LICENCE_CHECK_WINDOW_MIN,
  licenceRecheckNeeded,
  runLicenceCheck,
} from './_lib/rrkp.ts';

/** GET /api/profile → vlastní profil (jen relace) */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!env.DB) return noDb();
  const auth = await requireUser(request, env.DB);
  if ('response' in auth) return auth.response;
  const profile = await loadOwnProfile(env.DB, auth.userId, env);
  if (!profile) return jsonResponse({ error: 'Profil nenalezen.' }, 404);
  return jsonResponse({ profile });
}

/** PUT /api/profile → úprava VLASTNÍHO profilu (žádné id v požadavku se nepřijímá). E-mail se nemění. */
export async function onRequestPut(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!env.DB) return noDb();
  const db = env.DB;
  const auth = await requireUser(request, db);
  if ('response' in auth) return auth.response;

  const body = await readJson<Record<string, unknown>>(request);
  if (!body) return badJson();

  const errors: FieldErrors = {};
  const sets: string[] = [];
  const binds: unknown[] = [];
  const set = (col: string, value: unknown) => {
    sets.push(`${col} = ?`);
    binds.push(value);
  };

  if ('firstName' in body || 'lastName' in body || 'companyName' in body || 'name' in body) {
    const stored = await db
      .prepare(`SELECT first_name, last_name, company_name FROM profiles WHERE id = ?`)
      .bind(auth.userId)
      .first<{ first_name: string; last_name: string; company_name: string }>();
    let first = stored?.first_name ?? '';
    let last = stored?.last_name ?? '';
    let company = stored?.company_name ?? '';
    if ('name' in body && !('firstName' in body || 'lastName' in body)) ({ first, last } = splitName(str(body.name)));
    if ('firstName' in body) first = str(body.firstName);
    if ('lastName' in body) last = str(body.lastName);
    if ('companyName' in body) company = str(body.companyName);
    Object.assign(errors, validateNameParts(first, last, company));
    // D52: titles do not belong in names; company name stays untouched.
    first = stripTitles(first);
    last = stripTitles(last);
    set('first_name', first);
    set('last_name', last);
    set('company_name', company);
    set('name', displayName(first, last, company));
  }
  if ('phone' in body) {
    const raw = str(body.phone);
    const phone = normalizePhone(raw);
    if (phone === null) {
      // A legacy stored value sent back unchanged must not block unrelated saves.
      const stored = await db.prepare(`SELECT phone FROM profiles WHERE id = ?`).bind(auth.userId).first<{ phone: string | null }>();
      if (raw !== (stored?.phone ?? '')) errors.phone = 'Zadej číslo s předvolbou, např. +420 777 123 456.';
    } else set('phone', phone || null);
  }
  if ('region' in body) {
    const region = str(body.region);
    // D55: one or more kraje joined by ", ", or "Celá ČR" alone.
    const parts = region === '' ? [] : region.split(', ');
    const valid =
      region.length <= 400 &&
      parts.every((p) => PROFILE_REGIONS.includes(p)) &&
      new Set(parts).size === parts.length &&
      !(parts.includes('Celá ČR') && parts.length > 1);
    if (!valid) errors.region = 'Vyber kraje ze seznamu.';
    set('region', region);
  }
  if ('crafts' in body) {
    const crafts = validCraftIds(body.crafts);
    if (!crafts) errors.crafts = 'Vyberte obory ze seznamu.';
    set('crafts', JSON.stringify(crafts ?? []));
  }
  if ('experienceText' in body) {
    const text = str(body.experienceText);
    if (text.length > 1000) errors.experienceText = 'Nejvýše 1000 znaků.';
    set('experience_text', text);
  }
  if ('portfolioUrl' in body) {
    const url = str(body.portfolioUrl);
    if (url !== '' && !isHttpUrl(url)) errors.portfolioUrl = 'Zadejte odkaz začínající http:// nebo https://.';
    set('portfolio_url', url || null);
  }
  if ('licenceNumber' in body) {
    const lic = str(body.licenceNumber);
    if (lic.length > 40) errors.licenceNumber = 'Nejvýše 40 znaků.';
    set('licence_number', lic || null);
  }
  if ('instagram' in body) {
    const handle = normalizeInstagram(str(body.instagram));
    if (handle === null) errors.instagram = 'Zadej uživatelské jméno nebo odkaz na Instagram (písmena, čísla, tečka, podtržítko).';
    set('instagram', handle || null);
  }
  if ('whatsapp' in body) {
    const wa = normalizeWhatsapp(str(body.whatsapp));
    if (wa === null) errors.whatsapp = 'Zadej číslo s předvolbou, nebo uživatelské jméno WhatsApp (např. @jan.novak).';
    set('whatsapp', wa || null);
  }
  if ('facebook' in body) {
    const fb = str(body.facebook);
    const fbNorm = normalizeFacebook(fb);
    if (fbNorm === null) errors.facebook = 'Zadejte odkaz na Facebook (https://facebook.com/…).';
    set('facebook', fbNorm || null);
  }
  for (const [key, col] of [
    ['emailDigest', 'email_digest'],
    ['acceptingJobs', 'accepting_jobs'],
    ['directoryVisible', 'directory_visible'],
  ] as const) {
    if (key in body) {
      if (typeof body[key] !== 'boolean') errors[key] = 'Očekává se ano/ne.';
      set(col, body[key] ? 1 : 0);
    }
  }
  if ('themePreference' in body) {
    if (!isThemePreference(body.themePreference)) errors.themePreference = 'Vyberte vzhled ze seznamu.';
    else set('theme_preference', body.themePreference);
  }
  if (Object.keys(errors).length > 0) return validationResponse(errors);

  // D55: the directory group is derived from the values this request leaves behind (body.group is ignored).
  if ('licenceNumber' in body || 'companyName' in body) {
    const stored = await db
      .prepare(`SELECT licence_number, company_name FROM profiles WHERE id = ?`)
      .bind(auth.userId)
      .first<{ licence_number: string | null; company_name: string | null }>();
    const pickBind = (col: string, fallback: string | null | undefined) =>
      sets.includes(`${col} = ?`) ? (binds[sets.indexOf(`${col} = ?`)] as string | null) : fallback;
    set(
      'directory_group',
      deriveDirectoryGroup(pickBind('licence_number', stored?.licence_number), pickBind('company_name', stored?.company_name)),
    );
  }

  // D49: a changed licence number, or a changed name while a number is set, invalidates the verification.
  let recheck = false;
  if ('licenceNumber' in body || 'firstName' in body || 'lastName' in body || 'name' in body) {
    const before = await db
      .prepare(`SELECT licence_number, first_name, last_name FROM profiles WHERE id = ?`)
      .bind(auth.userId)
      .first<{ licence_number: string | null; first_name: string; last_name: string }>();
    const idx = (col: string) => binds[sets.indexOf(`${col} = ?`)];
    const pick = (col: string, stored: string | null | undefined) =>
      sets.includes(`${col} = ?`) ? (idx(col) as string | null) : stored ?? null;
    const beforeId = {
      licenceNumber: before?.licence_number ?? null,
      firstName: before?.first_name ?? '',
      lastName: before?.last_name ?? '',
    };
    const afterId = {
      licenceNumber: pick('licence_number', before?.licence_number),
      firstName: pick('first_name', before?.first_name) ?? '',
      lastName: pick('last_name', before?.last_name) ?? '',
    };
    if (licenceRecheckNeeded(beforeId, afterId)) {
      recheck = true;
      sets.push(
        'licence_verified = 0',
        'licence_scope = NULL',
        'licence_registry_id = NULL',
        'licence_registry_name = NULL',
        'licence_check_result = NULL',
        'licence_checked_at = NULL'
      );
    }
  }

  try {
    if (sets.length > 0) {
      await db
        .prepare(`UPDATE profiles SET ${sets.join(', ')}, updated_at = datetime('now') WHERE id = ?`)
        .bind(...binds, auth.userId)
        .run();
    }
    // The inline check shares the rate limit of POST /api/profile/licence-check; when it is hit the row stays reset.
    if (recheck && (await rateLimit(db, LICENCE_CHECK_BUCKET, auth.userId, LICENCE_CHECK_MAX, LICENCE_CHECK_WINDOW_MIN))) {
      try {
        await runLicenceCheck(db, auth.userId, env);
      } catch (err) {
        console.error('Kontrola licence po uložení profilu selhala:', err);
      }
    }
    const profile = await loadOwnProfile(db, auth.userId, env);
    return jsonResponse({ profile });
  } catch (err) {
    console.error('Chyba při PUT /api/profile:', err);
    return jsonResponse({ error: 'Nepodařilo se uložit profil.' }, 500);
  }
}
