# Restaurion – UI Design System & Visual Contract (`docs/UI-DESIGN.md`)

> **STOP & READ BEFORE EDITING ANY UI COMPONENT:**
> Tento dokument je závazným zdrojem pravdy (Single Source of Truth) pro vizuální styl, rozložení, barevnost a texty aplikace **Restaurion** (`restaurion.pages.dev`). Žádný agent (Codex, Claude, Antigravity) **NESMÍ** při implementaci backendu, databáze nebo autentizace měnit tento design systém, barvy, stíny, texty tlačítek ani rozložení karet bez výslovného pokynu uživatele.

---

## 1. Základní vizuální směr: Neo-Brutalism & Bold Pop Studio (Varianta 17)

Design kombinuje moderní, odvážný **Neo-Brutalismus** s prvky **B2B katalogu**:
- **Ohraničení (Borders):** Všechny karty, modály, tlačítka, filtry a odznaky mají výrazný `2px` rámeček (`border-2 border-[#111111] dark:border-stone-500`).
- **Tvrdé offsetové stíny (Hard Offset Shadows):** Žádné rozmazané šedé stíny (`shadow-md`, `shadow-lg` jsou zakázané). Používají se výhradně ostré černé posunuté stíny:
  - Karty a panely: `shadow-[5px_5px_0px_#111111] dark:shadow-[5px_5px_0px_#000000]` (hover: `hover:shadow-[7px_7px_0px_#111111]`)
  - Modály: `shadow-[8px_8px_0px_#111111]`
  - Tlačítka a taby: `shadow-[3px_3px_0px_#111111]` nebo `shadow-[2px_2px_0px_#111111]`
- **Typografie (`src/app/layout.tsx` & `src/app/globals.css`):**
  - Nadpisy (`font-serif` / `font-display`): **`Space Grotesk`**
  - Běžný text a UI (`font-sans`): **`Plus Jakarta Sans`**
  - Fonty se načítají přes `<link>` v `src/app/layout.tsx` (nepoužívat `next/font/google`, aby statický build fungoval i offline v sandboxu).
- **Pozadí (`src/app/globals.css`):** jednolitá krémová `#FAF6EB` (Dark Mode `#111318`) s jemnou tečkovanou mřížkou (`radial-gradient`, 24 px). Žádný šablonový vzor ani vlys pod Hero sekcí (odstraněno 2026-11 jako příliš „historizující"); Hero sekce má jen `2px` spodní rámeček.

---

## 2. Barevná paleta & Tmavý režim (Light / Dark Mode)

Aplikace plně podporuje **Světlý (výchozí)** i **Tmavý režim** přes třídu `.dark` na `<html>` (`@custom-variant dark (&:where(.dark, .dark *));` v `src/app/globals.css`):

| Prvek | Světlý režim (Light) | Tmavý režim (Dark) |
| :--- | :--- | :--- |
| **Pozadí stránky (`body`)** | Vápenná krémová `#FAF6EB` + jemná tečkovaná mřížka | Hluboký antracit `#111318` + světlá tečkovaná mřížka |
| **Hero sekce** | Jemná máslově žlutá `bg-[#FEF08A]` s černým textem `#111111` | Tmavý panel `dark:bg-[#191B22]` se žlutým nadpisem `dark:text-[#FEF08A]` |
| **Karty a modály** | Čistě bílá `bg-white` | Tmavě břidlicová `dark:bg-[#1C1E26]` |
| **Inputy a `<select>`** | Krémová `bg-[#FFFDF7]` | Tmavá `dark:bg-[#121318]` |
| **Volba vzhledu (D32, D57, D59, D61)** | Čtvercový přepínač jen s ikonou `Moon` / `Sun` v hlavičce (`headerIconBtn`, fixní `w-11 h-11` = 44×44 px, bez textu, stejná výška jako `Můj profil` / `Adresář` / `Přihlásit`; přihlášenému uloží volbu do profilu, anonymovi do `localStorage`). Karta „Vzhled“ v profilu byla v D61 odstraněna. Anonym bez volby: světlý jen když `prefers-color-scheme: light`, jinak tmavý (`resolveTheme` v `src/lib/theme.ts`; skript v `layout.tsx` nastaví třídu před vykreslením) |

---

## 3. Závazné barvy a ikony typů inzerátů (`JobCard.tsx`, `CreateJobModal.tsx`)

Tyto tři typy inzerátů (zakládá je kdokoli přihlášený) mají pevně dané barvy a ikony – **nikdy je neměň**:

1. **Hledám subdodavatele (`subcontract_needed`):**
   - **Ikona:** Kladívko (`<HammerLogo />` ze `src/components/HammerLogo.tsx`)
   - **Barva dlaždice ikony:** Smaragdově zelená `bg-emerald-600 text-white`
   - **Barva odznaku (pill, jen v seznamech mimo kartu; na kartě od D51 není):** `bg-emerald-100 dark:bg-emerald-950/90 text-emerald-950 dark:text-emerald-200`
   - **Horní proužek karty:** `bg-emerald-500`

2. **Hledám zaštítění (`guarantor_needed`):**
   - **Text odznaku:** `Hledám zaštítění licencí MK ČR` (ve formuláři zkráceně `Hledám zaštítění`)
   - **Ikona:** Štít s fajfkou (`<ShieldCheck />` z `lucide-react`)
   - **Barva dlaždice ikony:** Jantarová `bg-[#F59E0B] text-[#111111]` (D63, dřív korálová `#FF5733`)
   - **Barva odznaku (pill, jen v seznamech mimo kartu; na kartě od D51 není):** `bg-[#FFE4DE] dark:bg-[#4A180D] text-[#7C1D0B] dark:text-[#FFB4A2]`
   - **Horní proužek karty:** `bg-[#F59E0B]`

3. **Nabízím se (`craftsman_available`):**
   - **Ikona:** Človíček s fajfkou (`<UserCheck />` z `lucide-react`)
   - **Barva dlaždice ikony:** Elektrická modř `bg-[#2563EB] text-white`
   - **Barva odznaku (pill, jen v seznamech mimo kartu; na kartě od D51 není):** `bg-[#DBEAFE] dark:bg-[#172554] text-[#1E3A8A] dark:text-[#93C5FD]`
   - **Horní proužek karty:** `bg-[#2563EB]`

4. **Památka (`monumentStatus`, D51):**
   - Jen pro `cultural_monument` / `national_monument`: ikona `<Church />` v malém žlutém čtverci (`w-6 h-6 bg-[#FEF08A]`, 2px rámeček) před řádkem místa, s tooltipem **„Kulturní památka“** / **„Národní kulturní památka“**. Žádná pilulka ani žlutý box.
   - **ZÁKAZ:** U běžných objektů / zakázek bez licence (`historic_unregistered`, `craft_work`) se **NIKDY nezobrazuje** žádný štítek *„Běžný objekt / bez licence“*; místo je `MapPin` + obec.

---

## 4. Závazné texty (Copywriting)

- **Hlavní nadpis v Hero sekci:** `Najdi práci nebo parťáka`
- **Podnadpis v Hero sekci:** `Licencovaní restaurátoři zde poptávají zručné subdodavatele, řemeslníci nacházejí odborné zaštítění dle památkového zákona. Propojujeme restaurátory napříč obory.` – ve výchozím stavu **skrytý**, rozbalí se odkazem `Co je Restaurion?`.
- **Tlačítko pro vytvoření inzerátu (D27, přepisuje dřívější pravidlo `+ Přidat`):** jediné je v Hero na `page.tsx`: (D32, D33) široké popisné tlačítko `h-14 px-7`, `text-base font-extrabold`, stylem jako ostatní tlačítka (`bg-white dark:bg-[#252834]`, `border-2 border-[#111111] dark:border-stone-400`, stín `4px` `#111111` / `#000000`, hover `bg-stone-100 dark:hover:bg-[#323644]` + posun o 1 px, `focus-visible` kroužek) a textem „Přidat inzerát“ (`aria-label` a `title` stejné); jediný zelený prvek je ikona `Plus` (`w-5 h-5 stroke-[3]`) ve čtverečku `w-8 h-8 rounded-lg bg-emerald-600 text-white border-2 border-[#111111]`; od `sm`. Na mobilu (`< sm`) je jediné přidání prostřední tlačítko `MobileBottomNav` (D33: `w-14 h-14`, ikona `w-7 h-7`, `-mt-5`, žluté). V hlavičce ani v prázdném stavu nástěnky tlačítko není. `Právní rámec & VOP` je jen v patičce.
- **Hlavní přepínače (Taby):**
  - `Nástěnka zakázek` (s počtem)
  - `Nabízím se` (s počtem)
  - **`Adresář` není tab** (D28): je to samostatná sekce, otevírá se (D36) u anonyma tlačítkem `Adresář` s ikonou `BookUser` a textem v hlavičce vedle `Přihlásit` (stejná velikost); u přihlášeného z menu, které se otevře najetím myší (nebo fokusem z klávesnice) na profilové tlačítko (`Můj profil` · `Adresář`, klik vede rovnou na profil), (D50: `ProfilePage` tlačítko `Adresář` nemá). Tlačítko zpět (D53, mění D39: `BackToBoardButton` v `ui.tsx`, `secondaryBtn` s ikonami `ArrowLeft` + `Briefcase`, od `sm` s textem `Nástěnka`, na mobilu jen ikony, `aria-label` a `title` „Zpět na nástěnku“) je v `ProfilePage` a od D50 i vlevo od nadpisu `Adresář` (vede na nástěnku, na všech šířkách). `MobileBottomNav` má jen `Nástěnka` · `Přidat` (uprostřed, D37: zelený čtverec `bg-emerald-600 text-white` jako Hero tlačítko) · `Profil` (přihlášený: kruh s iniciálami jako v hlavičce, menší; anonym: `LogIn` + `Přihlásit`). V sekci je místo tabů nadpis `Adresář` a vlastní řádek filtrů: hledání, region, návrhy oborů, pilulky skupin `Vše · Firmy · Licencovaní · Bez licence`.
  - Taby řeší i typ inzerátu (poptávka vs. nabídka) – samostatný filtr typu ani stavu (Nové / Archivované) už na nástěnce není.
- **Filtry (`JobFilters.tsx`, logika v `src/lib/jobSearch.ts`, D30):** jedno vyhledávací pole `Hledat zakázku, město, kraj, obor nebo zadavatele…` a přepínač `Moje inzeráty` (jen moje položky v aktuálním tabu, včetně archivovaných). **Select `Všechny regiony` není**: kraje se vybírají přes vyhledávání.
  - Návrhy se skládají ze zakázek aktuálního tabu a jsou po druzích `Obory · Kraje · Města · Zadavatelé`, každý s počtem zakázek. Při psaní do 5 na druh (shoda na začátku slova, bez diakritiky; obory přes kmeny), s prázdným polem a fokusem přehled. Město se stejným názvem jako kraj (Praha) je jen jako kraj. Šipky + Enter vybírají, Backspace v prázdném poli smaže poslední štítek.
  - Vybraný návrh je štítek s `×` v řádku pod polem (multiselect). Štítky stejného druhu se sčítají (Praha NEBO Brno), různé druhy se kombinují (kraj A obor). Volný text zároveň hledá v názvu, popisu, městě, kraji, památce, oborech a jménu zadavatele.
  - Obory (`Kámen & štuk`, `Dřevo & nábytek`, `Nástěnné malby & sgrafita`, `Kovářství & kovy`, `Zlacení & polychromie`) se nabízejí jen když k nim existuje zakázka.
  - **Režim rozdělených filtrů za admin feature switchem `splitJobFilters` (`GET/PUT /api/features`, karta `Správce · Feature switche` v `ProfilePage` jen pro `user.isAdmin`, D62):** v horním řádku je plnotextové pole (`h-11`) a vedle něj dva samostatné `h-11` přepínače **`Obory`** a **`Kraje`** (rozbalují dedikované panely multi-select čipů s živými počty; zobrazují všechny obory/kraje včetně nulových, aby šly uložit do výchozí preference); tlačítko **`Moje inzeráty`** je skryté (inzeráty jsou pod Profilem v `Moje zakázky`); v patičce filtru lze uložit/použít/zrušit výchozí preferenci filtru (`localStorage`, `src/lib/defaultFilters.ts`) nebo předvyplnit obory a kraje jedním klikem podle profilu.
- **Karta Adresáře (`DirectoryCard.tsx`):** jméno, odznak skupiny (`Firma` modrá, `Licencovaný restaurátor` zelená, `Bez licence` bílá), obory, region, zkušenosti, číslo povolení s dovětkem `(uvádí sám)`; žádný odznak ověření (D25). Řádek kontaktů (ikona + popisek: telefon, e-mail, web, Instagram; WhatsApp a Facebook se od D55 nezobrazují) vidí jen přihlášený; anonym má tlačítko **`Kontakty uvidíš po přihlášení`**. Žádná informace o dostupnosti.
- **Kontakty u inzerátu:** stejný řádek kontaktů zadavatele na `JobCard` pro každého přihlášeného. U nabídky `Nabízím se` je termín popsán jako `Volno` a vlastník vidí zájemce jako čipy (D37, viz `Zájemci`) bez tlačítek přijmout / odmítnout.
- **Formulář inzerátu:** třetí typ `Nabízím se` (modrá, `UserCheck`); štítky termínu `Volno od` / `Volno do`, úspěch `Nabídka je venku.`
- **Přihlášení:** druhé zaškrtávátko (výchozí zaškrtnuto) `Můj profil bude vidět v Adresáři (můžeš změnit v profilu)`.
- **Patička:** vlevo `Restaurion – platforma pro památková řemesla` (pevný text), vpravo `Všeobecné obchodní podmínky (VOP)`.
- **Pole „Fotka (nepovinné)“ (`CreateJobModal.tsx`, D34):** před tlačítky; náhled 96×64 px s 2px rámečkem, `Vybrat fotku` / `Vybrat jinou` (`secondaryBtn`, skrytý `input[type=file]` s `accept="image/jpeg,image/png,image/webp"`) a `Odebrat` (`dangerBtn`). Soubor se v prohlížeči zmenší (`src/lib/image.ts`). Při vytvoření se fotka nahraje až po uložení inzerátu; když selže, inzerát zůstane a v potvrzení se ukáže chyba.
- **Formulář inzerátu (`CreateJobModal.tsx`):** bez ukázkových fotek; po názvu je nepovinné pole `Popis práce` (D45, přepisuje dřívější „bez pole Podrobný popis“): `textarea` (`textareaCls`, 5 řádků, `maxLength` 5000, placeholder o tom, co je třeba udělat, o jaký objekt jde, v jakém je stavu a jaký je přístup) s živým počítadlem `N / 5000` vpravo pod polem; ukládá se při vytvoření i úpravě; odměna je strukturovaná (D26): pilulky `Dohodou` (výchozí) / `Hodinová sazba` / `Úkolově` (D56) / `Za celou práci`, částka jen v `Kč` (D56, bez výběru měny), u `Úkolově` a `Za celou práci` povinné pole `Co se za odměnu očekává` (20–1000 znaků; `textarea` 4 řádky s nápovědou `Každou položku napiš na nový řádek.`, D51); u nabídky se pole jmenuje `Moje sazba`. Datumová pole bez hodnoty ukazují překryv `Nevyplněno` (nativní text je průhledný, výchozí hodnota se nenastavuje); stejně formulář bloku v profilu.
- **Hlavička (`Header.tsx`):** logo + `Restaurion` + odznak `Památková řemesla`, s přepínačem vzhledu `Tmavý` / `Světlý` (D57, na všech šířkách), bez tlačítka `Administrace` (odstraněno, D22; správa vlastních inzerátů je v profilu a ve filtru nástěnky `Moje inzeráty`), v hlavičce není tlačítko přidání. D37: pod `md` není v hlavičce profil ani `Přihlásit` (jsou ve `MobileBottomNav`); anonym má `Adresář` na všech šířkách. Od `md`: anonym `Adresář` (ikona + text, při otevřeném Adresáři žluté) a `Přihlásit` stejné velikosti; přihlášený jen profil (kruh s iniciálou, jméno + `Můj profil`, text od `sm`, vždy krémové pozadí) s menu při najetí myší `Můj profil` · `Adresář` (D36). **Samostatný zvonek není (D28)**, upozornění viz `Upozornění (D37)`. Upozornění se otevírají z karty `Máš N nových upozornění` / `Upozornění` nahoře v `ProfilePage`.
- **Velikost tlačítek (D36):** všechna textová tlačítka mají stejnou velikost: `min-h-10 px-4 py-2 text-xs sm:text-sm` (`primaryBtn`, `secondaryBtn`, `dangerBtn` v `ui.tsx`, akce na kartě, `MyListings`, hlavička). Výjimky jsou jen ikonová tlačítka (32 px: `ActionMenu`, ikona profilu v detailu zájemce), čipy zájemců, Hero `Přidat inzerát` a spodní lišta. Řádek se zalamuje (`flex-wrap`), aby se na 375 px nepřetékalo.
- **Moje inzeráty (`MyListings.tsx`, sekce nahoře v `ProfilePage`):** skupiny `Aktivní` a `Ukončené`. Řádek: typ s barvou a ikonou podle kontraktu v §3, název, termín (`Volno` u nabídky), obec, počet zájemců. Aktivní: vpravo nahoře `ActionMenu` (`Upravit`, `Ukončit` s confirm) a pod meta řádkem seznam zájemců (`InterestedList` bez nadpisu). Ukončené jsou jen ke čtení a zešedlé, bez menu a seznamu. Na mobilu se správa otevírá z profilu (do `MobileBottomNav` nepřibývá nic).
- **Prvky správce (`user.isAdmin`):** na cizím inzerátu jediná akce, tedy jedno červené ikonové tlačítko koše (`Trash2`, `bg-[#DC2626]`, `aria-label` „Smazat“) vpravo nahoře, confirm „Smazat inzerát? Zájemci dostanou upozornění.“ (D29). Na vlastním inzerátu je `Smazat` poslední položka menu (červená).
- **Úprava inzerátu (`CreateJobModal.tsx`, prop `editJob`):** nadpis `Upravit inzerát`, tlačítko `Uložit změny`, typ inzerátu je vidět, ale neměnný; status a název objektu jsou jen ke čtení. Posílá se jen změněná pole.
- **Karta (`JobCard.tsx`), akce vlastníka (D29, D37):** dole nadpis `Zájemci (N)` a seznam zájemců (`InterestedList`). `Upravit`, `Ukončit` a `Smazat` jsou v `ActionMenu` vpravo nahoře (viz `Akce vlastníka a správce (D37)`); `ActionMenu` je v samostatném řádku vpravo nahoře (D54), takže nepřekrývá fotku.
- **Akce vlastníka a správce (D37, `ActionMenu.tsx`):** jednotné pravidlo. Jedna akce = jedno ikonové tlačítko (32 px) a spustí se rovnou (žluté, `Smazat` červené). Dvě a více = jedno žluté tlačítko s tužkou (`aria-haspopup="menu"`), klik otevře menu (stejně na dotyku i myši, ne při najetí); položka `Upravit`, `Ukončit`, `Smazat` (červená). Zavře se výběrem, klikem mimo a `Escape`. Styl menu jako v hlavičce (2px rámeček, stín 3px).
- **Zájemci (D37, `InterestedList.tsx`, `EngagementDetailModal.tsx`):** čipy (`min-h-10`, iniciály, jméno, u zakázek stavový štítek; odmítnutí a odstoupení `opacity-60`), bez dat se nic nenačítá a ukáže se `Zatím žádný zájemce.` Klik na čip otevře detail: zpráva, stav, `Přijmout` / `Odmítnout` (jen čekající zakázky), kontakty. Ikona profilu (`UserRound`) vedle jména přepne na profil osoby (`DirectoryCard`) a `← Zpět na detail` vrátí zpět.
- **Upozornění (D37):** nepřečtená upozornění jsou jedno červené číslo (`UnreadBadge` v `ui.tsx`: `bg-[#FF5733]`, 2px rámeček, `99+`) na avataru v hlavičce a v `MobileBottomNav`. Tlačítko profilu se nebarví a podřádek je vždy `Můj profil`; počet je v `aria-label` a `title`.
- **Hlavní akční tlačítko na kartě (`JobCard.tsx`, D38):**
  - U zakázek: **`Mám zájem`**
  - U záložky „Nabízím se“ (`craftsman_available`): **`Poptat spolupráci`** (D40: otevře `InviteModal`, ne `RespondModal`; zůstává vždy, i když už nějaká poptávka odešla)
  - Tlačítko je na celou šířku (`w-full justify-center min-h-12 text-sm sm:text-base`), žluté neo-brutalistické; zobrazuje se bez zájmu nebo po odstoupení (anonymovi také).
- **Můj zájem na kartě (D38):** nevlastník s `myEngagement` (čekající / přijatý / odmítnutý) vidí místo tlačítek nadpis `Tvůj zájem` a jen svůj čip (jméno, jinak `Ty`) (`PersonChip` z `InterestedList.tsx`, stejný vzhled jako u vlastníka, nekliknutelný; u nabídky bez stavového štítku). U čekajícího a přijatého vpravo ikonové tlačítko `X` (32 px, `Odstoupit` / u nabídky `Zrušit zájem`), odmítnutý čip je `opacity-60` bez `X`. Pod čipem řádek `Zadavatel tě přijal` (zelený) / `Zadavatel vybral jinak` (tlumený).
- **Dialog odstoupení (D38, `WithdrawModal.tsx`):** nadpis `Odstoupit od zakázky` (nabídka `Zrušit zájem o nabídku`), krátký text, pole `Důvod (nepovinné)` (max 500 znaků, počítadlo `N/500`), `dangerBtn` `Odstoupit` / `Zrušit zájem` a `secondaryBtn` `Zpět`. Počítá se v code pointech (max 500). Důvod vidí zadavatel jen pod upozorněním `Řemeslník odstoupil…` v `NotificationsPanel` (`Důvod: …`).
- **Zvýraznění karty (D38, D51 bez pilulek):** karta s čekajícím zájmem má `ring-4 ring-[#FEF08A]/80`, s přijatým `ring-4 ring-emerald-500/70`; stav říká sekce `Tvůj zájem` dole. Odmítnutý a odstoupený zájem se nezvýrazňuje; `highlighted` kroužek má přednost.
- **`InviteModal` (D40, `InviteModal.tsx`):** nadpis jméno nabízejícího, volitelná `Zpráva` (≤ 500, počítadlo), řádky vlastních hodících se inzerátů (název, termín, obory) s `Poslat` (`primaryBtn`); řádek s pozvánkou ukazuje stav `Čeká na potvrzení` / `Potvrzeno` / `Nepotvrzeno` (+ `Poslat znovu`) / tlumené `Odmítl` bez tlačítka. Vždy dole `secondaryBtn` `Vytvořit poptávku jen pro <jméno>` (otevře `CreateJobModal` s `directOffer`: obory, termín, kraj z nabídky, typ zakázka, žlutá poznámka `Poptávka se pošle jen <jméno> a na nástěnce nebude. Na potvrzení má 3 dny.`, tlačítko `Poslat poptávku`). Bez vhodného inzerátu text `Nemáš inzerát, který by se hodil.`
- **Karta nabídky (D40):** sekce `Tvůj zájem` ukazuje čipy poptávek (název inzerátu + stav), kroužek při čekající nebo potvrzené poptávce (bez pilulky, D51). Karta zakázky, na kterou jsem pozván: nadpis `Pozvánka od zadavatele`, `Potvrď do 15. 11.`, `Přijmout` / `Odmítnout`; po lhůtě `Nepotvrzeno – lhůta vypršela. Ozvi se zadavateli.`
- **Odmítnutý zájem (D40):** bez čipu a kroužku; karta ukáže tlumený řádek `Zadavatel u tohoto inzerátu vybral jinak.` a žádné tlačítko `Mám zájem`.
- **Přímý inzerát (D40, `MyListings.tsx`):** pilulka `Jen pro <jméno>`; čip zájemce `Čeká na potvrzení` + `do 15. 11.`, `Nepotvrzeno`, `Přijat`. Stav z `job.directInvite`: `Zveřejnit na nástěnce` (potvrzení) je, když nečeká potvrzení ani není přijato; `Poslat znovu` po lhůtě a po zrušení, ne po odmítnutí (tam tlumené `Odmítl`); `Ukončit` zůstává v menu. Odmítnutý a zrušený zájem ze seznamu zmizí; v detailu zájemce u pozvánky je jen `Zrušit poptávku`.
- **`Poptávky pro mě` (D40, `InvitationsList.tsx` v `ProfilePage`):** karta nad `Moje inzeráty`, zobrazí se jen s neprázdným seznamem. Řádek: dlaždice typu, název, termín, obec, odměna, zadavatel, zpráva, termín potvrzení, kontakty zadavatele (`ContactLinks`, i po lhůtě), `Přijmout` / `Odmítnout` (jen čekající a včas), u potvrzených `Potvrzeno` + `Odstoupit` (`WithdrawModal`).
- **Upozornění (D40):** `invited` `<zadavatel> ti poslal poptávku: <název>` (bez jména `Nová poptávka pro tebe: <název>`), `invite_accepted` `Poptávku <název> potvrdil řemeslník`, `invite_declined` `Poptávku <název> řemeslník odmítl`, `invite_cancelled` `Poptávka <název> byla zrušena`; klik na ně otevře profil.
- **Kontakt navázán (D41, `ContactButton` / `NoDealButton` v `ui.tsx`, `engagementBadge` v `engagementStatus.ts`):** nepovinný krok mezi čekáním a přijetím, obě strany ho potvrdí jedním kliknutím. Tlačítko `Kontakt navázán` je `secondaryBtn` s ikonou `Handshake`; pilulka `Kontakt navázán` je modrá (`bg-sky-100 dark:bg-sky-950 text-sky-950 dark:text-sky-200`). Všechny stavové pilulky zájmů berou text a barvu z `engagementBadge` (včetně `Nepotvrzeno`, `Čeká na potvrzení`).
- **Nedohodli jsme se (D41):** po navázání kontaktu místo `Odmítnout` / `Zrušit poptávku` / ×; `dangerBtn` s krátkým potvrzením přímo v místě (`Opravdu ukončit?` + `Ano, nedohodli jsme se` / `Zpět`, bez `window.confirm`). `Přijmout` zůstává. Zájemce na kartě vidí po ukončení tlumený řádek `Nedohodli jste se.` místo `Zadavatel u tohoto inzerátu vybral jinak.`
- **Upozornění (D41):** `contacted` `<jméno> potvrdil navázání kontaktu: <název>` (bez jména `Navázání kontaktu potvrzeno: <název>`), `no_deal` `Nedohodli jste se: <název>`; klik otevře inzerát jako u `accepted`.
- **Spodní lišta (D38):** `Nástěnka` a `Profil` / `Přihlásit` mají vždy rámeček tlačítka (`border-2`, stín 2px, `min-w-16`); nečinné bílé (`dark:bg-[#252834]`), aktivní žluté.

---

## 5. Kritická pravidla pro komponenty a Safari kompatibilitu

1. **Odměna na kartě (`JobCard.tsx`, D51):** jen řádek se sumou (`Label:` `Odměna:` / `Moje sazba:` + `reward.headline`, `Intl.NumberFormat('cs-CZ')`, `Kč`/`€`, `/hod`, `úkolově` nebo `za celou práci`), `break-words`, **bez `truncate`**. Text rozsahu se na kartě nezobrazuje (nahrazuje dřívější pravidlo „nikdy nezkracovat včetně rozsahu“). V detailu (`JobDetailModal.tsx`) je blok odměny: popisek, velká suma a `Co je v ceně` jako seznam, jedna položka na řádek (`rewardScopeItems` ve `src/lib/format.ts`: dělí podle řádků, jediný řádek se `;` podle `;`); bez rozsahu jen suma.
2. **Karta shora dolů (`JobCard.tsx`, D51, D54, D58, D60):** barevný proužek typu jen u inzerátu bez fotky; fotka (+N); `ActionMenu` (tužka) vpravo nahoře přes kartu, vidět jen při najetí nebo fokusu, na dotyku vždy (`hoverRevealCls`, D63); dlaždice typu `w-9` s tooltipem s názvem typu + název (otevře detail); obory; řádek místa (`placeLabel(monumentName, city)`, ikona památky nebo `MapPin`); popis `line-clamp-2` + `Zobrazit celý inzerát`; patička: termín, volitelné upozornění na obsazené dny (za feature flagem `FEATURES.busyDaysWarning`, výchozí vypnuto; při zapnutí stejný rozměr i vizuál jako `Odměna`: `cardInfoBox` + ikona `w-4 h-4`), odměna, spodní jednořádková lišta (`flex items-center justify-between`, nikdy se nezalamuje) s autorem (`PosterByline compact` vlevo) a akcí vpravo (`Mám zájem` / `Poptat spolupráci`, na vlastním inzerátu `Zájemci (N)` otevírající detail se zájemci na plnou šířku, nebo po projevení zájmu sjednocený `h-11` split blok `Zájem odeslán ✓ | koš` / `V kontaktu` / `Přijato ✓ | koš` (D63: odstranění je všude `Trash2` v `removeIconBtn` / `removeSegmentCls`); klik na stav otevře `MyInterestModal` s kontakty a akcemi). Kontakty (`ContactsOrLogin`) na kartě nejsou – přihlášený je vidí po kliknutí na `Mám zájem` (`RespondModal`), na `Zájem odeslán` (`MyInterestModal`) nebo v detailu inzerátu (`JobDetailModal`). Autor (`PosterByline` v `ui.tsx`): iniciály `w-9` žlutě s 2px rámečkem, jméno `font-extrabold`, klikací zelený štítek `ShieldCheck` + `MK ČR` (`bg-emerald-100`, D63) při `poster.licenceVerified` a klikací **šedý** štítek stejného tvaru (`bg-stone-200 dark:bg-stone-700`) při `poster.licenceUnverified`; `DirectoryCard` má u neověřeného čísla klikací šedou pilulku `Nepodařilo se ověřit v rejstříku MK ČR`; klik otevře `LicenceDetailModal` s detaily ověření, odkazem na rejstřík MK ČR a formulářem hlášení správci (`POST /api/licence-report`). Výsledky kontroly v profilu zůstávají barevné (`verified` zeleně, `not_found` / `name_mismatch` / `ambiguous` / `taken` červeně, `unavailable` jantarově). Žádné pilulky (typ, památka, `Mám zájem` / `Přijat` / `Poptáno` / `Pozvánka`, `Můj inzerát`); zůstávají barevné kroužky. Tooltip je `IconTip` v `ui.tsx` (fokusovatelný, hover / fokus / klepnutí, tmavá bublina, 2px rámeček, tvrdý stín).
3. **Volitelné fotografie (`job.imageUrl` a `user.avatarUrl`):**
   - Fotografie ze zakázky (`job.imageUrl`, D34) je volitelná a je úplně nahoře na kartě (barevný proužek pak chybí, D54): `<img>` `aspect-[16/9] w-full object-cover`, `loading="lazy"`, `alt` = název inzerátu, spodní rámeček 2px (`border-[#111111] dark:border-stone-500`), karta ji ořízne zaoblením. Pokud u inzerátu není, karta nezobrazuje prázdný šedý placeholder, ale plynule začíná textem.
   - Profilová fotka (`user.avatarUrl`) má fallback na iniciály uživatele ve žlutém neo-brutalistickém čtverci (`bg-[#FEF08A]`).
4. **Safari `<select>` fix (`JobFilters.tsx`, `CreateJobModal.tsx`, `globals.css`):**
   - Každý `<select>` v aplikaci **MUSÍ** mít `appearance-none` (`-webkit-appearance: none`), pevnou výšku `h-11` (ve filtrech a formulářích), dostatečný pravý padding `pr-9` (a `pl-10` pokud má vlevo ikonu) a vlastní šipku `<ChevronDown className="... pointer-events-none" />`.
   - Bez `appearance-none` Safari na macOS/iOS přepne `<select>` do nativního systémového vzhledu, který ignoruje `padding-left` i výšku a způsobí překrytí textu s ikonou.
- **Jméno v profilu (D52):** pod poli Jméno a Příjmení nápověda `Bez titulů (Mgr., Ing. …), s rejstříkem MK ČR se porovnává jen jméno.`; tituly se odstraní při opuštění pole a při uložení.
5. **Fixní rozměrová škála ovládacích prvků (`src/components/ui.tsx`, D59 — NEMĚNIT AD-HOC):**
   - Každý nový ovládací prvek MUSÍ používat sdílené tokeny z `src/components/ui.tsx` místo ad-hoc paddingu a výšek, aby se rozměry při budoucích úpravách nerozcházely:
     - **Hlavička (`Header.tsx`):** `headerBtn` (fixní `h-11` = 44 px pro `Můj profil`, `Adresář`, `Přihlásit`) a `headerIconBtn` (fixní čtverec `w-11 h-11` = 44×44 px pro přepínač vzhledu). Všechny prvky v pravé části hlavičky mají přesně 44 px na výšku.
     - **Akční tlačítka na kartě (`JobCard.tsx`):** `cardActionBtn` (fixní `h-11` = 44 px pro `Mám zájem`, `Poptat spolupráci`, `Zájem odeslán`, `Kontakt navázán`, `Přijato`) a `cardIconBtn` (fixní čtverec `w-11 h-11` pro `×` zrušení).
     - **Info boxy na kartě (`JobCard.tsx`):** `cardInfoBox` (`flex items-start gap-2 px-3 py-2 rounded-xl border-2 text-xs` + ikona `w-4 h-4`) společně pro `Odměna` i volitelné `Obsazeno`.
     - **Inputy, selecty a tlačítka v modálech:** `inputCls` / `SelectBox` (`h-11`), `primaryBtn` / `secondaryBtn` / `dangerBtn` (`min-h-11 px-4 py-2`).
