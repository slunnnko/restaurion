<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Restaurion – Agent Instructions (Codex / Claude / Antigravity)

Tento repozitář obsahuje MVP platformy **Restaurion** (`https://restaurion.cz`, Pages projekt `restaurion`): zadavatel vloží zakázku s termínem a obory, každý odpovídající řemeslník (celá ČR) dostane upozornění, odpoví „Mám zájem“ a zadavatel ho přijme. Přehled pro lidi je v [`README.md`](README.md).

## 1. ZÁVAZNÝ DESIGN CONTRACT – NEROZBÍT UI!

Před jakoukoliv úpravou komponent v `src/components/` nebo `src/app/` si **vždy přečti [`docs/UI-DESIGN.md`](docs/UI-DESIGN.md)**.

### Hlavní pravidla, která žádný agent NESMÍ porušit:
1. **Vizuální styl (17. Neo-Brutalism & Bold Pop Studio):**
   - Zachovej `2px solid #111111` rámečky (`border-2 border-[#111111] dark:border-stone-500`) a tvrdé posunuté stíny (`shadow-[5px_5px_0px_#111111]`, `shadow-[3px_3px_0px_#111111]`). Nepoužívej měkké stíny (`shadow-md`, `shadow-lg`).
   - Světlý režim: krémové pozadí `#FAF6EB` s jemnou tečkovanou mřížkou a máslově žlutá Hero sekce `#FEF08A`. Žádný šablonový vzor ani vlys (odstraněny).
   - Tmavý režim (`dark:`): třída `.dark` na `<html>` (D57, D59, D61: v hlavičce je čtvercový přepínač jen s ikonou `Moon`/`Sun` o fixní velikosti `w-11 h-11` (`headerIconBtn`), stejná výška jako `Můj profil` / `Adresář` / `Přihlásit` — přihlášený ukládá `profiles.theme_preference`, anonym `localStorage`; karta „Vzhled“ v `ProfilePage` byla v D61 odstraněna; `src/lib/theme.ts`, skript v `layout.tsx` proti bliknutí). Nové prvky vždy dostanou odpovídající `dark:` třídy.
   - **Fixní rozměrová škála (D59):** používej výhradně sdílené tokeny z `src/components/ui.tsx` (`headerBtn`, `headerIconBtn`, `cardActionBtn`, `cardIconBtn`, `cardInfoBox`, `primaryBtn`, `secondaryBtn`, `dangerBtn`, `inputCls`), vše na jednotné výšce `h-11` (44 px). Nepiš ad-hoc paddingy ani odlišné výšky tlačítek.
   - **Velikosti ikon a štítků (D64):** štítky/čipy, které nejsou tlačítka, používají `badgeCls` (`h-6`, text 11 px; barvy se přidávají u použití); ikony ve štítcích, info boxech a meta řádcích `badgeIconCls` (`w-3.5`); ikony v tlačítkách `btnIconCls` (`w-4`); dlaždice typu `typeTileCls` + `typeTileIconCls` (`w-9`, ikona 18 px); malé velké-písmenné popisky `overlineCls`. `w-5` ikony jen v hlavičce, u zavíracího X, v nadpisech sekcí a v navigaci. Text 9/10 px jen v číselných `UnreadBadge`.
   - **Úpravy a odstranění (D63):** malá tlačítka jsou jen `editIconBtn` (tužka `Pencil`, najetí žlutě) a `removeIconBtn` / `removeSegmentCls` (vždy koš `Trash2`, červená ikona, najetí růžově) z `ui.tsx`; žádný křížek pro odstranění. Tužka vlastníka (`ActionMenu`) je vpravo nahoře přes kartu a ukáže se jen při najetí nebo fokusu (`hoverRevealCls`, na dotyku vždy).
2. **Barvy a ikony typů zakázek (`src/components/JobCard.tsx`, `src/components/CreateJobModal.tsx`):**
   - `subcontract_needed` (**Hledám subdodavatele**): ikona kladívka (`HammerLogo`), smaragdově zelená (`bg-emerald-600`).
   - `guarantor_needed` (**Hledám zaštítění licencí MK ČR**): ikona štítu (`ShieldCheck`), jantarová (`bg-[#F59E0B]`, černá ikona `text-[#111111]`, D63).
   - `craftsman_available` (**Nabízím se**): ikona človíčka (`UserCheck`), elektrická modř (`bg-[#2563EB]`), tlačítko **„Poptat spolupráci“**; termín se zobrazuje jako „Volno“.
   - **Památka (D51):** žádný štítek; na místě je ikona `Church` v malém žlutém čtverci před řádkem místa, s tooltipem **„Kulturní památka“** (nebo *Národní kulturní památka*); nikdy štítek *„Běžný objekt / bez licence“*.
3. **Texty a rozložení:** Hero nadpis **„Najdi práci nebo parťáka“**, jediné tlačítko přidání je v Hero (D32/D33: široké popisné tlačítko „Přidat inzerát“ stylem jako ostatní tlačítka, jen ikona „+“ ve smaragdovém čtverečku, `aria-label="Přidat inzerát"`, od `sm`) a na mobilu uprostřed spodní lišty `Nástěnka | Přidat | Profil` (D36: Adresář je u anonyma tlačítko v hlavičce, u přihlášeného v menu profilu; D50: v profilu tlačítko Adresář není, v Adresáři je ikona zpět na nástěnku jako v profilu, D39); v hlavičce ani v prázdném stavu není. Na kartě tlačítko **„Mám zájem“** a vedle něj vlevo jméno zadavatele (D54); barevný proužek typu je jen u karet bez fotky (D54). Typ inzerátu je jen ikona (dlaždice) s tooltipem s názvem typu (D51), bez pilulek. Odměna na kartě je jen řádek se sumou (`reward.headline`, `break-words`, žádné `truncate`); text „Co se za odměnu očekává“ je jen v detailu inzerátu jako seznam „Co je v ceně“ (D51; nahrazuje dřívější pravidlo, že se na kartě nezkracuje). Texty jsou napevno v kódu (žádné CMS).
4. **Safari `<select>`:** každý `<select>` má `appearance-none`, výšku `h-11`, `pl-10 pr-9` (s ikonou vlevo) a vlastní `<ChevronDown className="... pointer-events-none" />` vpravo.
5. **Fonty v `src/app/layout.tsx`:** `Plus Jakarta Sans` (text) a `Space Grotesk` (nadpisy, `font-serif`) přes `<link>` v `<head>`, ne přes `next/font/google` (build musí projít i bez internetu).

## 2. Soukromí a pravidla dat (nesmí se porušit)

- **Kontakty** (e-mail, telefon, web, Instagram, WhatsApp — D61 vrátil WhatsApp zpět do profilu i `ContactLinks`; Facebook se od D55 nezadává ani nezobrazuje) vidí **každý přihlášený** uživatel (u inzerátů po kliknutí na „Mám zájem“ nebo v detailu, v Adresáři, u zájemců). **Anonymní návštěvník je nikdy nedostane**: odpověď bez relace neobsahuje e-mail, telefon ani odkazy (UI ukáže „Kontakty uvidíš po přihlášení“). Mapování řádku na kontakt je jen v `mapContact` (`functions/api/_shared.ts`); každý endpoint ho volá jen pro přihlášeného. Pravidlo „kontakt až po přijetí“ neplatí, s výjimkou důvěrné poptávky (D68, další bod).
- **Důvěrná poptávka (D68, D74):** inzerát s `jobs.confidential = 1` vidí celý jen autor, pozvaný u přímého inzerátu (`direct_to`) a řemeslník, jehož engagement je přijatý nebo ho založil zadavatel (pozvánka). Všem ostatním (i anonymům a nepřijatým zájemcům) chodí zkrácená verze: jméno „Restaurátor“ (`poster.id` prázdné) jen se značkou ověřené licence, bez kontaktů, obce, názvu objektu, fotek a přesných dat (`dateFrom`/`dateTo` jen `YYYY-MM`); název, veřejný popis, obory, kraj, status objektu a odměna zůstávají. „Podrobnosti pro přijatého“ (`jobs.private_details`) dostávají jen tytéž osoby, u každého inzerátu, i nedůvěrného; ostatní jen `hasPrivateDetails`. Pravidlo je jen v `src/lib/confidential.ts` (`seesFullListing`, `redactJob`, allowlist) a volá ho jen `mapJobRow`; každý endpoint, který vrací inzerát, musí jít přes `mapJobRow`. Upozornění a souhrn nesou jen název (u `invited` jméno zadavatele pozvanému, který vidí celý inzerát). Párování a upozornění počítají se skutečnými daty.
- **Adresář** (`GET /api/directory`) je veřejný. Vypisuje profily s `directory_visible = 1`, souhlasem (`consent_at`) a jménem o 3+ znacích; zveřejnění je opt-out (přepínač v profilu, zaškrtávátko při přihlášení). Výjimka D67: účet založený tiše při zveřejnění inzerátu bez přihlášení začíná s `directory_visible = 0`, dokud ho uživatel nezapne.
- **Zveřejnění bez registrace (D67):** `CreateJobModal` se otevře i anonymovi; koncept je jen v prohlížeči. Poslední krok chce „Jméno nebo firma“ (3+ znaky) a e-mail; `POST /api/jobs {validateOnly}` koncept zkontroluje, `request-code` vyžaduje token Turnstile u každé žádosti o kód, i u přihlášení a obnovy hesla (D73, když je nastaven `TURNSTILE_SECRET_KEY`; `purpose: 'listing'` mění jen text e-mailu), `verify-code {source: 'listing', name}` založí účet tiše (existující účet se jménem se nemění; účtu bez jména se jméno doplní a v Adresáři zůstane skrytý), pak se inzerát uloží. Souhlas je věta u tlačítka, `consent_at` se nastaví stejně. `POST /api/jobs` má limit 10 nových inzerátů za hodinu na IP (`job-create`).
- **Ukončená jednání** (D43: odmítnutí, odstoupení, nedohodli jsme se) zůstávají vidět oběma stranám; vrátit je (`reopen`) smí jen strana, která je ukončila. **Odstranění inzerátu správcem** (D46) vyžaduje důvod, který dostane autor (`job_removed`).
- **Bloky nedostupnosti a obsazené dny** vidí jen jejich vlastník; nikdy nejsou v Adresáři ani v jiné veřejné odpovědi. Zadavatel vidí zájemce jen u vlastního inzerátu. **Přímý inzerát** (`visibility = 'direct'`, D40) vidí jen jeho autor a pozvaná osoba (`direct_to`); není na nástěnce ani v cizím `mine=1` a nikdo jiný ho nenačte.
- **Nabídky „Nabízím se“** nespouštějí párovací upozornění, nemají přijetí/odmítnutí (409) a nikdy neobsazují dny. `Poptat spolupráci` na nabídce je pozvánka od zadavatele (D40, `/api/jobs/:id/invite`); `respond` na nabídku je 409.
- **Pravidlo párování** (obor, dostupnost, částečný překryv) existuje jen v `src/lib/matching.ts`. Nekopíruj ho jinam, volej `evaluateMatch` / `countBusyDays`.
- Obsazené dny počítají jen přijaté engagementy zakázek (`subcontract_needed`, `guarantor_needed`) se `status = 'active'`. Přijetí zakázky stále zablokuje termíny a pošle upozornění.
- Kontrakt API je `src/types/api.ts`; změna endpointu = změna kontraktu, testů a `scripts/e2e-local.sh`.
- Do gitu nepatří žádné secrets (jen názvy: `RESEND_API_KEY`, `RESEND_FROM`, `APP_URL`, `TEST_LOGIN_ECHO`, `ADMIN_EMAILS`, `TURNSTILE_SECRET_KEY`; veřejný klíč webu `NEXT_PUBLIC_TURNSTILE_SITE_KEY` se dává při buildu).. Číslo povolení uvádí uživatel sám a server ho automaticky porovná s veřejným Rejstříkem restaurátorů MK ČR (číslo + jméno, D49; `functions/api/_lib/rrkp.ts`); výsledek je jen informativní (VOP §3). Tituly nepatří do jmen (D52, `src/lib/names.ts` `stripTitles`: profil je ukládá bez titulů, porovnání je ignoruje). Značka licence u jména (styl přepíná správce: `pill` výchozí = štítek `ShieldCheck` + `MK ČR`, `shield` = zelený čtvercový štít, `rosette` = rozeta `BadgeCheck`; `features.licenceBadge`, D63, D64): zelená jen při ověření v rejstříku, šedá (`licenceUnverified`) při neúspěšné kontrole (`not_found`, `name_mismatch`, `ambiguous`, `taken`); neověřeno ani nedostupno nemá žádnou.

## 3. Struktura projektu

- `src/app/page.tsx` – hlavní stránka (nástěnka, filtry, modály, přepnutí na profil); `src/app/globals.css`, `src/app/layout.tsx`.
- `src/components/` – `Header`, `MobileBottomNav`, `JobFilters`, `JobCard`, `DirectoryFilters`, `DirectoryCard`, `CreateJobModal`, `RespondModal`, `EngagementDetailModal`, `ActionMenu`, `InterestedList`, `WithdrawModal`, `InviteModal`, `InvitationsList`, `LoginModal`, `NotificationsPanel`, `ProfilePage`, `LegalNoticeModal`, `HammerLogo`, `ui` (sdílené prvky).
- `src/lib/` – `api.ts` (fetch wrapper), `matching.ts` (párování), `confidential.ts` (zkrácení důvěrné poptávky, D68), `crafts.ts` (obory), `regions.ts`, `format.ts`.
- `src/types/api.ts` – kontrakt API; `src/types/index.ts` – typy UI.
- `functions/api/` – Cloudflare Pages Functions: `auth/` (request-code, verify-code, login-password, password, me, logout), `directory.ts`, `features.ts` (D62, D64: i `licenceBadge`; `GET` veřejné, `PUT` správce `ADMIN_EMAILS`, uloženo v `site_settings.feature_flags`), `jobs.ts`, `jobs/[id].ts`, `jobs/[id]/respond.ts`, `jobs/[id]/engagements.ts`, `engagements/[id].ts`, `profile.ts`, `availability/`, `notifications/`.
- Kontrola licence (D49): `functions/api/_lib/rrkp.ts` (parsery + `checkLicence` / `runLicenceCheck`), `functions/api/profile/licence-check.ts` (`POST /api/profile/licence-check`), fixtury `tests/fixtures/rrkp-*.html`.
- `functions/api/_shared.ts` (mapování řádků, rate limit, e-mail), `functions/api/_lib/` (`data.ts`, `validate.ts`, `digest.ts`, `password.ts`, `photo.ts`, `turnstile.ts` D67); widget Turnstile je `src/components/Turnstile.tsx`.
- Fotky inzerátu (D34, D45, D47, až 6): `functions/api/jobs/[id]/photos.ts` (POST přidá jednu, vlastník), `functions/api/jobs/[id]/photos/[photoId].ts` (DELETE, PATCH popisku D47), `functions/api/_lib/jobPhotos.ts` (kontrola vlastníka), `src/lib/limits.ts` (`MAX_JOB_PHOTOS`, `MAX_DESCRIPTION`, `MAX_PHOTO_CAPTION`), `src/components/JobDetailModal.tsx` (detail inzerátu, D44), `functions/api/photos/[[path]].ts` (veřejné čtení z R2, binding `JOB_PHOTOS`), `src/lib/image.ts` (zmenšení v prohlížeči). Binding je jen na nejvyšší úrovni `wrangler.json`; produkční se přidá po zapnutí R2.
- `workers/digest/` – plánovaný Worker (denní souhrn, úklid starých řádků).
- `migrations/` – D1 migrace `0001`–`0007`, `0009`–`0019` (0006, 0007, 0009–0019 se pouští jednou; 0019 = `jobs.confidential` a `jobs.private_details` D68; 0018 = `jobs.reward_piecework` D56 a dopočtená `directory_group` D55; 0017 = kontrola licence D49; 0013 = `notifications.reason`, 0014 = pozvánky D40 včetně přestavby `notifications`, 0015 = krok Kontakt navázán D41 včetně přestavby `notifications` bez CHECK na `type`; 0016 = `engagements.ended_by` D43 a tabulka `job_photos` D45 s přenosem `jobs.image_url`; 0013–0019 musí běžet na vzdálené D1 před nasazením Pages).
- `tests/` – unit testy (`npm test`); `scripts/e2e-local.sh` – end-to-end test API proti lokální D1.
- `docs/UI-DESIGN.md` (design, zákaz měnit UI bez pokynu), `docs/BACKEND-PLAN.md` (endpointy a migrace).
- **Nová session začíná v [`docs/STATUS.md`](docs/STATUS.md)** (co je nasazené, rizika, další kroky), pak [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) a [`docs/DECISIONS.md`](docs/DECISIONS.md). Při změně stavu aktualizuj `STATUS.md`, při novém rozhodnutí přidej řádek do `DECISIONS.md`.

## 4. Build, test a nasazení

- Vývoj: `npm run dev`. Kontroly: `npx tsc --noEmit -p .`, `npx eslint src`, `npm test`, `bash scripts/e2e-local.sh`.
- Build: `npm run build` (statický export do `./out`).
- Nasazení Pages: `npm run deploy`; digest worker: `npx wrangler deploy -c workers/digest/wrangler.json`. Nasazuje jen člověk, agent nikdy nespouští `wrangler --remote` ani deploy.
- Při instalaci balíčků použij `--registry https://registry.npmjs.org/`.
