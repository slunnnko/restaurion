# Návrh: důvěrnost předběžných poptávek a zadání bez registrace (2026-12-06)

Stav: návrh k rozhodnutí, nic neimplementováno. Zdroj: rozhovor s restaurátorkou + 3 agenti (Sonnet), read-only analýza kódu a webu.

## A. Důvěrnost („soutěžím, lidi potřebuju předem, nevím, jestli vyhraju“)

### Model hrozby
- Samotná zakázka je u veřejných zakázek veřejná (Věstník VZ, NEN, profil zadavatele, Hlídač státu). Hledat přes Restaurion zakázky nedává konkurenci smysl, veřejné zdroje jsou úplnější. [web, viz odkazy níže]
- Reálný únik z inzerátu dnes (`mapJobRow`, `functions/api/_shared.ts`, veřejně i anonymům): **kdo** se chystá soutěžit (jméno zadavatele), **co mu chybí** (licence MK ČR / obor), **kde a kdy** (obec, objekt `monumentName`, přesné termíny, fotky), a kanál pro **přetažení lidí**, které shání (kontakty vidí každý přihlášený).
- Výjimka: neveřejné zakázky (VZMR na výzvu, soukromí vlastníci, církve). Tam může být inzerát jediný zdroj informace, a objekt + obec ho prozradí.
- Neuniká: cena, dokumentace nabídky.

### Varianty
| # | Varianta | Co řeší | Co neřeší | Cena |
|---|---|---|---|---|
| 1 | **Skrytý zadavatel** – na kartě místo jména „Restaurátor (ověřená licence)“, jméno a kontakt až po přijetí zájemce | kdo soutěží, přetahování lidí | že potřeba existuje | S–M |
| 2 | **Bez identifikace objektu** – veřejně jen kraj, měsíc, obory a krátké veřejné shrnutí; obec, objekt, přesné termíny, fotky až po odhalení; přesné termíny dál pro párování | dohledání konkrétní zakázky | zájemce-konkurent po odhalení | M |
| 3 | **Detail na schválení** – „Mám zájem“ se mění na „Požádat o detail“, zadavatelka vidí profil žadatele a teprve schválením odhalí detail (nový stav před `pending`) | veto na konkrétního konkurenta | omylem schválený konkurent | M–L |
| 4 | **Pozvat konkrétní lidi z Adresáře** – rozšíření přímého inzerátu (D40) na více příjemců | vše veřejné | hledání neznámých lidí | S–M |
| 5 | **Fáze „soutěž“** – štítek „Předběžná poptávka, zakázka není jistá“, přijetí jen jako měkká rezervace bez blokace dnů | poctivost vůči řemeslníkům, falešně obsazené dny | únik sám o sobě | S–M |
| 6 | **Jen pro spárované** – `visibility='matched'`, mimo nástěnku, vidí jen ti, které vrátí `evaluateMatch` | anonymní procházení, scraping | konkurent s odpovídajícími obory | M |
| 7 | **Automatické skrytí** po datu / po sestavení týmu | délka expozice | – | S |

Nedává smysl: NDA (nevymahatelné), skrývat zakázku jako takovou (je veřejná).

### Doporučení
1 + 2 jako jeden přepínač „Důvěrná poptávka“ (výchozí zapnuto u `subcontract_needed` a `guarantor_needed`) + 5 (štítek a měkká rezervace) + 7. Odhalení detailu navázat na přijetí zájemce (D41 „Kontakt navázán“); varianta 3 až když se ukáže, že přijetí je moc pozdě. Varianta 4 jako rychlá výhra. Varianta 6 odložit (z párování by se stala bezpečnostní hranice).

Hlavní riziko: redakce musí být na jednom místě (`mapJobRow` + detail), stejně jako `mapContact`, jinak prosákne přes `jobs/[id].ts`, upozornění nebo digest (`digest.ts` bere `j.title`). Doplnit AGENTS.md §2, `src/types/api.ts`, testy, `scripts/e2e-local.sh`.

## B. Zadání bez registrace („nejdřív inzerát, e-mail na konci“)

### Dnešní stav
- `requireLogin()` (`src/app/page.tsx`) otevře `LoginModal` dřív, než se otevře `CreateJobModal`: e-mail, kód, zaškrtávátko souhlasu a „zobrazit v Adresáři“ (výchozí ano). To působí jako registrace.
- Účet se už dnes zakládá tiše z e-mailu + kódu (`auth/request-code.ts`, `verify-code.ts`). `POST /api/jobs` vyžaduje jméno ≥ 3 znaky.
- Odpovědi chodí přes digest (`email_digest=1`, `consent_at`), heslo není potřeba.

### Varianty
- **B1 (doporučeno, ~1 den):** formulář inzerátu se otevře i anonymovi. Poslední krok: „Jméno nebo firma“ + „Kam ti pošleme odpovědi?“ (e-mail). Tlačítko Zveřejnit pošle kód, kód se zadá ve stejném okně, pak se inzerát uloží. Souhlas jako věta u tlačítka („Zveřejněním souhlasíš s VOP“), `directory_visible=0` pro účty založené takto. Doplnit Turnstile a limit `job-create` na IP. Totéž pro „Nabízím se“.
- **B2:** inzerát se uloží na serveru jako `pending_email`, potvrzení odkazem z e-mailu (funguje i po zavření okna a na jiném zařízení). Dražší, každý dotaz nad `jobs` potřebuje filtr stavu. Až když se ukáže, že lidé v B1 ztrácejí rozepsané inzeráty.
- **B3:** úplně bez e-mailu, se soukromým odkazem. Nedoporučeno: nejde komu poslat upozornění.

### Konflikty s AGENTS.md §2
- Souhlas: zaškrtávátko se mění na větu u tlačítka. Ověřit proti textu VOP.
- Adresář: pro tichý účet výchozí skrytý, §2 doplnit o větu.

## Zdroje (agent prior-art)
- Zveřejňování VZ: https://tenderpool.cz/blog/kde-se-zverejnuji-verejne-zakazky , https://nen.nipez.cz/en/vestnik , https://www.hlidacstatu.cz/verejnezakazky
- Kvalifikace jinou osobou §83 ZZVZ: https://www.kurzy.cz/zakony/134-2016-zakon-o-zadavani-verejnych-zakazek/paragraf-83/
- Prior art (anonymní / pozvánkové inzeráty): Upwork invite-only, Idealist blind listings, Poptávej.cz (limit odhalení kontaktu), poptavky.net (jen e-mail). Přímý precedent pro důvěrné hledání týmu před soutěží nenalezen [inferred].
