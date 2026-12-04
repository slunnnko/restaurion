# Restaurion – Status and handoff

State on 2026-12-01. Read this first in a new session, then [`ARCHITECTURE.md`](ARCHITECTURE.md) and [`DECISIONS.md`](DECISIONS.md).
Update this file in place when the state changes. Do not append a history.

Provenance tags: `[measured <date>: <how>]`, `[inferred]`, `[decided by <who>]`.

## 1. Where things are

| Item | State |
| :--- | :--- |
| Branch | `mvp-core`, pushed. PR [#1](https://github.com/slunnnko/restaurion/pull/1) into `main` is open and mergeable. `[measured 2026-11-11: gh pr view 1]` |
| Production | https://restaurion.pages.dev = Pages deployment `fa5a1ac2`, built from commit `05e459b` (D63–D65 on top of D54–D62). Smoke test: `/`, `/api/jobs`, `/api/directory`, `/api/auth/me`, `/api/features` (`splitJobFilters: false, busyDaysWarning: false`) 200; `/api/profile`, `PUT /api/features` (anon), `POST /api/licence-report` (anon) 401. Not yet clicked through in a browser. `[measured 2026-11-30]` |
| Domain | `restaurion.cz` (bought 2026-12-03 at WEDOS, NS `gail`/`jaime.ns.cloudflare.com`), zone `e72c8a85…` on the personal Cloudflare account. Pages custom domains `restaurion.cz` + `www.restaurion.cz` (proxied CNAME → `restaurion.pages.dev`); redirect rule `www` → apex 301. Zone: SSL strict, Always HTTPS, TLS ≥ 1.2, HSTS 6 months, null-mail SPF `-all` + DMARC `p=reject`; cf-scan baseline committed (personal-ops `f78041a9`). DNSSEC enabled at Cloudflare, **pending until the DS record is set at WEDOS** (DS `2371 13 2 345B50E2…892B`). Code defaults (`APP_URL` fallback, digest worker var, rrkp User-Agent) point to `https://restaurion.cz` from D66; not deployed yet. `restaurion.pages.dev` keeps working (no redirect). `[measured 2026-12-04: cf CLI]` |
| D65 | Deployed 2026-12-01 (Pages `fa5a1ac2`, commit `05e459b`), no D1 migration. Board filters prefilled from the profile (saved default filter and Reset removed), profile "O mně", "Přidat odkaz" picker, "Další nastavení" panel with immediate-save toggles. Smoke test: `/` 200, `/api/jobs` 200. `[measured 2026-12-01: curl]` |
| D63, D64 | Deployed 2026-12-01 (Pages `418ff139`, commit `ee8730b`), no D1 migration (`licenceBadge` defaults to `pill` when missing from `site_settings.feature_flags`). D63: unified edit/remove buttons (trash everywhere), hover-only owner pencil, amber guarantor type. D64: admin-switchable licence mark (`pill` / `shield` / `rosette`) and one size scale for icons and badges. Smoke test: `/` 200, `/api/jobs` 200, `/api/features` returns `licenceBadge: "pill"`. `[measured 2026-12-01: curl]` |
| D62 | Deployed 2026-11-30 (`b67feb25`, commit `2e6c004`), no D1 migration needed (reuses `site_settings.feature_flags`). Added `GET/PUT /api/features` (`PUT` gated by `ADMIN_EMAILS`) and the admin-only `Správce · Feature switche` card in `ProfilePage` toggling `splitJobFilters` and `busyDaysWarning` (both default `false`). When `splitJobFilters` is on, `JobFilters` hides `Moje inzeráty` (listings live in `MyJobsPage`), shows fulltext search + separate expandable `Obory` and `Kraje` multi-select chip panels with counts, and lets users save/apply/clear a default craft+region preference (`localStorage`, `src/lib/defaultFilters.ts`) or fill from profile. Tests at `2e6c004`: `npm test` 131/131, `scripts/e2e-local.sh` ALL PASS, tsc, lint and build clean. `[measured 2026-11-30]` |
| D60, D61 | Deployed 2026-11-30 (Pages `24555d1e`, digest worker `5c53d34d`), no D1 migration needed. Single-row `JobCard` footer with unified `h-11` split CTA (`Zájem odeslán`/`V kontaktu`/`Přijato` + `×`), interested workers moved from card face into `JobDetailModal` behind `Zájemci (N)` with full-width rows, mandatory 5–500 char poster reply (`notifications.reason`) on closing a listing with active engagements (`CloseJobModal`) or declining/cancelling an engagement (`EngagementDetailModal`) + rendered in `NotificationsPanel` and daily digest email; retired availability banner and duplicate `Vzhled` card removed from `ProfilePage`, listings/agreements split into dedicated `MyJobsPage` (`Moje zakázky` + `Upozornění` with unread count badge in header menu), WhatsApp restored in profile & `ContactLinks`, header brand logo links back to `/`, clarified `name_mismatch` message. Tests at `474db1b`: `npm test` 123/123, tsc, lint and build clean; `scripts/e2e-local.sh` ALL PASS (pre-review UI fixes). `[measured 2026-11-30]` |
| D58, D59 | Deployed 2026-11-30 (`8a242c29`), no D1 migration needed. Busy-days warning behind `FEATURES.busyDaysWarning` (default off, styled like Odměna), inline card contacts moved into `RespondModal`/`InviteModal`/`MyInterestModal` (kept in `JobDetailModal`), compact `Zájem odeslán ✓` + `×` in bottom-right CTA slot, neutral grey clickable `MK` badges opening `LicenceDetailModal` + `POST /api/licence-report` (Resend → `ADMIN_EMAILS`), icon-only `w-11 h-11` header theme toggle and standardized `h-11` control tokens in `ui.tsx`. Tests at `7337e3e`: `npm test` 122/122, `scripts/e2e-local.sh` ALL PASS, tsc, lint and build clean. `[measured 2026-11-30]` |
| D54–D57 | Deployed 2026-11-30 (`242bf41f`). Migration 0018 applied on remote D1 after backup `backups/restaurion-db-2026-11-30-122012-pre-0018.sql`: row counts unchanged (jobs 24, profiles 10, engagements 5, job_photos 16, notifications 4), groups unchanged (licensed 3, unlicensed 7), `reward_piecework` 0 on all 24 jobs. Tests at `374efa5`: `npm test` 116/116, `scripts/e2e-local.sh` ALL PASS, tsc and build clean. `[measured 2026-11-30]` |
| D52, D53 | Deployed 2026-11-13 (`6bad1bdc`), no D1 change. Tests at `7a3316f`: `npm test` 114/114, `scripts/e2e-local.sh` ALL PASS, tsc clean. Existing profiles keep their stored names; the matcher strips titles, a re-check (`Zkontrolovat znovu` or the nightly cron) updates the result. `[decided by owner 2026-11-13]` |
| D51 | Deployed 2026-11-13 (`88948077`), no D1 change. Tests at `8d0311c`: `npm test` 111/111, `scripts/e2e-local.sh` ALL PASS, tsc and build clean. `[decided by owner 2026-11-13]` |
| D37 | Deployed 2026-11-12 (`aa03d38c`). `[decided by owner 2026-11-12]` |
| D38 | Deployed 2026-11-12 (`a974766a`), migration 0013 applied on remote D1. `[decided by owner 2026-11-12]` |
| D39 | Deployed 2026-11-12 (`56ac4992`). `[decided by owner 2026-11-12]` |
| D40 | Deployed 2026-11-12 (`94699752`), migration 0014 applied on remote D1. `[decided by owner 2026-11-12]` |
| D41 | Deployed 2026-11-13 (`054862c3`), migration 0015 applied on remote D1. `[decided by owner 2026-11-13]` |
| D42 | Deployed 2026-11-13 (`85afb05a`), no D1 change. `[decided by owner 2026-11-13]` |
| D48 | Deployed 2026-11-13 (`2f52ca52`, commit `9cc5be6`), no D1 change. Live HTML has `Přímý kontakt`, no `Adresář s kontakty pro přihlášené` or `Upozornění na zakázky v tvém oboru` badge. `[measured 2026-11-13]` |
| D43–D47 | Deployed 2026-11-13 (`a21c45e5`), migration 0016 applied on remote D1. Tests at `6ce400f`: `npm test` 90/90, `scripts/e2e-local.sh` ALL PASS, tsc and build clean. `[decided by owner 2026-11-13]` |
| D49, D50 | Automatic licence check against rrkp.mkcr.cz (D49) and the Directory back button (D50), **deployed 2026-11-13**: migration `0017` applied to the remote D1 (backup `backups/restaurion-db-2026-11-13-133719-pre-0017.sql`; 9 profiles before and after, 5 columns + index `idx_profiles_licence_registry_verified`), Pages deploy `18b450d0`, digest worker version `e814b6f9` with crons `0 6 * * *` and `30 3 * * *`. Not yet verified: a live licence check from Cloudflare (needs a logged-in save). Risk: the registry is scraped HTML and may change or block Cloudflare egress; the result is then `unavailable` and nothing breaks. `[measured 2026-11-13]` |
| Digest worker | `restaurion-digest` version `5c53d34d` (deployed 2026-11-30 from `474db1b` with close/decline `reason` in digest HTML), crons `0 6 * * *` (digest) and `30 3 * * *` (licence recheck); `RESEND_API_KEY` and `RESEND_FROM` set. `[measured 2026-11-30]` |
| D1 | Migrations `0001`–`0007` applied remotely. `0006` and `0007` were each run once after a backup; row counts of existing tables were unchanged. `[measured 2026-11-11]` |
| Mail | Resend domain `echo.sunhaze.dev` (eu-west-1) verified; DNS records (DKIM, SPF TXT, MX, CNAME) in the `sunhaze.dev` zone, cf-scan baseline updated. Sender `Restaurion <noreply@echo.sunhaze.dev>`. Test mail and a real login-code mail reached `delivered`. Secrets: `RESEND_API_KEY` (sending-only key), `RESEND_FROM`, `ADMIN_EMAILS`, plus an unused legacy `ADMIN_PASSWORD` (no code reads it). `TEST_LOGIN_ECHO` deleted 2026-11-12. `[measured 2026-11-12: wrangler pages secret list]` |
| Tests | `npm test` 68/68, `scripts/e2e-local.sh` ALL PASS, tsc and build clean at `dac4347`. `[measured 2026-11-12]` |
| D1 migration 0009 | Applied remotely 2026-11-12 after a backup; row counts unchanged (jobs 10, profiles 8, engagements 0, notifications 0, blocks 1); 0008 was never applied. `[measured 2026-11-12]` |
| D1 migration 0010 | Applied remotely 2026-11-12 after a backup (`profiles.password_hash`, `password_set_at`); row counts unchanged (profiles 8, jobs 10, engagements 0, sessions 1, notifications 0, blocks 1). `[measured 2026-11-12]` |
| D1 migration 0011 | Applied remotely 2026-11-12 (`profiles.theme_preference`, default `system`); row counts unchanged, all 8 profiles `system`. The pre-migration export failed with an auth error and was not retried before the run; the migration is additive, a backup was taken right after it. `[measured 2026-11-12]` |
| D1 migration 0012 | Applied remotely 2026-11-12 after a backup (`backups/backup-pre-0012-2026-11-12-151446.sql`): `first_name`, `last_name`, `company_name`. Row counts unchanged (profiles 9, jobs 24, engagements 3, notifications 0, blocks 1); 0 profiles without a name part, 0 where the derived name differs from `name`. `[measured 2026-11-12]` |
| Test listings | 14 jobs `seed-j-01`..`14` and 3 engagements `seed-e-*` in production D1 (7 under the owner's profile, 7 under the second test profile), images are R2 photos (see R2 row); `public/seed/*.svg` no longer referenced. Other jobs unchanged (10). Remove with `scripts/seed-test-data-remove.sql`. Backup before: `backups/backup-pre-seed-2026-11-12-133646.sql`. `[measured 2026-11-12]` |
| R2 (job photos) | Enabled 2026-11-12, bucket `restaurion-job-photos`, binding `JOB_PHOTOS` in all three `wrangler.json` scopes. Deployed (Pages `057e7d12`): `/api/photos/...` answers 404 for a missing key, 200 `image/jpeg` for existing ones. 12 test listings have CC0/PD photos (sources: `docs/CONTEXT-2026-11-12-test-photos.md`); seed-j-06 and seed-j-14 have none. Backup before: `backups/backup-pre-photos-2026-11-12-135754.sql`. Non-seed jobs unchanged (10). `[measured 2026-11-12]` |
| Directory content | 0 of 8 existing profiles are visible (pre-0007 profiles start hidden by design, D14). `[measured 2026-11-11: D1 query]` |

D1 backups (local, not in git): `~/Personal/workspace/restaurion/backups/backup-pre-mvp-2026-11-11-063902.sql` (before 0006), `~/Personal/workspace/restaurion/backups/backup-pre-0007-2026-11-11-093913.sql` (before 0007). `~/Personal/workspace/restaurion/backups/backup-pre-0009-2026-11-12-102955.sql` (before 0009), `~/Personal/workspace/restaurion/backups/backup-pre-0010-2026-11-12-121952.sql` (before 0010), `~/Personal/workspace/restaurion/backups/backup-post-0011-2026-11-12-124841.sql` (right after 0011).

## 2. Open risks

1. Anyone can block password login for an e-mail for an hour with 10 wrong attempts (`pw-email` limit). Code login still works, so this is an annoyance, not a lockout.
2. Any logged-in user can bulk-read all contacts (D12, owner decision). There is no pagination beyond 200 directory entries.
3. Two posters who accept the same worker at the same moment can double-book. The busy check and the update are not one transaction.
4. When the 50/day budget for new addresses runs out, the 503 differs for known and unknown emails (minor account enumeration).
5. Not tested on a real iOS device. Dark mode was checked only in code review.
6. Legacy seed jobs and profiles stay in D1. They are hidden (no dates, no consent).

## 3. Next steps

| # | Step | Who | Expected result | Stop if |
| :--- | :--- | :--- | :--- | :--- |
| -1 | Set the DS record at WEDOS for restaurion.cz: `restaurion.cz. 3600 IN DS 2371 13 2 345B50E266F399DF26DA6BEF5354B8D0E585A8A7C2A3EA64E1C18FA03985892B` (WEDOS may ask for the DNSKEY instead: flags 257, protocol 3, alg 13, key from `cf dns dnssec get -z restaurion.cz`). Then `npm run deploy` and `npx wrangler deploy -c workers/digest/wrangler.json` (D66). | owner | `cf dns dnssec get` → `active`; https://restaurion.cz serves the app; a login mail links to restaurion.cz | DNSSEC stays `pending` > 24 h – recheck the DS at WEDOS |
| 0 | Click through D43–D47 in a browser: decline an interest and reopen it (both sides see the grey chip), open a listing detail, add 3 photos with captions, delete one in the detail, admin-delete a test listing with a reason. | owner | every step works, the author sees `job_removed` with the reason | any 5xx – read `wrangler pages deployment tail` |
| 1 | Try the app on https://restaurion.pages.dev: log in with the shown test code, fill the profile, turn on "Zobrazit mě v Adresáři", post a job and an offer. | owner | own profile appears in Adresář; job and offer appear in their tabs | any 5xx – read `wrangler pages deployment tail` |
| 2 | Merge PR [#1](https://github.com/slunnnko/restaurion/pull/1) in GitHub. | owner | `main` = `mvp-core`; the Actions run builds only, it does not deploy (ARCHITECTURE §10) | build fails on `main` |
| 3 | Log in by code, set a password in the profile, log out, log in with the password; then try "Zapomenuté heslo?". | owner | both logins work; after the reset the old password fails | any 5xx – read `wrangler pages deployment tail` |
| 4 | Test on an iPhone (Safari): login, selects, modals, dark mode. | owner | no layout breaks | – |
| 5 | Phase 2 candidates: Google / Apple sign-in, directory pagination, transactional accept, an admin view for reported listings. | next session | a plan in `docs/`, agreed with the owner before code | – |

## 4. How to resume in a new session

- Repo: `~/Personal/workspace/restaurion/eelgrass` (a git worktree), branch `mvp-core`.
- GitHub: the active `gh` account may be a work account without access. Use `GH_TOKEN=$(gh auth token --user slunnnko) gh …` and the same prefix for `git push`.
- Cloudflare: `npx wrangler whoami` must show the personal account. If logged out, the owner runs `npx wrangler login`.
- npm: always pass `--registry https://registry.npmjs.org/`.
- Local loop: `npm run dev` for the UI, `bash scripts/e2e-local.sh` for the API (needs `jq`, `curl`).
- Merging: the local PR gate blocks `gh pr merge` in this repo (no CI checks). Leave the merge to the owner.
- Any D1 change: back up with a timestamped file name, apply locally, then remote, then compare row counts (ARCHITECTURE §8).
