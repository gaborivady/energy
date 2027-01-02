# Feszültség

Körökre osztott, online energiapiaci társasjáték 1–9 főre, 13 éves kortól. Böngészőben fut, telefonon is. Egyetlen fájl az egész (`index.html`), szerver nem kell hozzá. Magyarul és angolul is játszható.

> **High Voltage** is a turn-based online board game about running a country's power supply, for 1–9 players aged 13 and up. It runs in any modern browser, on phones too, in Hungarian and English. Pick your language on the start screen.

![Játék közben](kepek/jatek.jpg)

## Közzététel GitHub Pagesen

1. A GitHubon hozz létre egy új, **Public** tárolót (New repository), például `feszultseg` néven.
2. Az **Add file › Upload files** gombbal húzd be ennek a mappának a teljes tartalmát, majd **Commit changes**.
3. **Settings › Pages**: a *Source* legyen *Deploy from a branch*, a *Branch* pedig `main` és `/ (root)`. **Save**.
4. Pár perc múlva a játék itt él: `https://FELHASZNÁLÓNÉV.github.io/feszultseg/`

## Online játék

Aki szobát nyit, az a gazda. A többiek QR-kóddal, linkkel vagy a hatjegyű kóddal lépnek be, regisztráció nincs. Az üres helyeket gépi játékosok tölthetik be.

- A váróteremben mindenki az „Ezt választom” gombbal jelzi, hogy megvan az országa. A gazda látja, ki válogat még, de szükség esetén nélkülük is indíthat.
- A játékosok böngészői két nyilvános, ingyenes MQTT-közvetítőn (HiveMQ, EMQX) keresztül üzennek egymásnak a 8884-es és a 8084-es porton. Elég, ha az egyik működik. Ezekre a szolgáltatásokra nincs rendelkezésre állási garancia.
- Az üzenetek titkosítva mennek, a kulcs a szobakódból készül. Baráti játékhoz ez elég, bizalmas adatot viszont ne írj a névmezőbe.
- Ha valaki 20 másodpercre eltűnik, gépi játékos helyettesíti, és ugyanazzal a kóddal visszatérhet. Ha a gazda tűnik el, körülbelül 15 másodperc múlva egy másik játékos gépe viszi tovább a játékot.
- Saját közvetítő: írd át a `BROKERS` listát a `src/net.js` elején, és futtasd újra az összerakást.

## Piac gépi játékosokkal

A termelés lezárása után 15 másodperc felkészülés következik (döntési kártyánál 20, hogy az eredményt is el lehessen olvasni). Ha minden ember megnyomta a „Kész vagyok” gombot, a piac azonnal nyit. A gépek ajánlatai a piac nyitásakor azonnal látszanak, de az első 30 másodpercben csak az emberek köthetnek üzletet. Utána a gépek 3 másodpercenként legfeljebb egy üzletet kötnek egymás közt vagy veletek. Ha minden ember lezárta a kereskedést, nem kell kivárni az időt. Az értékek a `src/session.js` elején írhatók át (`THINK`, `PACE`, a felkészülés pedig `PREP`).

A kereskedés lezárása után egy összefoglaló mutatja folyamábrán és táblázatban, ki kinek, mennyi áramot, mennyiért adott el. 30 másodperc után magától bezárul, a Tovább gombbal hamarabb is. Ha a körben nem volt üzlet, kimarad.

## Térkép: 6 vagy 9 ország

A váróteremben a szoba gazdája választ. A kilencországos térképen három új ország is van: Jégorom (hegyvidék, a vízerőmű 5%-kal olcsóbb), Kalászföld (síkság, a biomassza-erőmű 15%-kal olcsóbb) és Ködrév (tengerpart, az olajerőmű 15%-kal olcsóbb). Az üres országok kimaradnak a játékból, vagy egy gombbal gépi játékosok ülnek a helyükre. Egyensúlypróba: `node tools/szimulacio.js 1000 9`.

## Megjelenés: klasszikus vagy modern

A nyelv mellett a megjelenés is váltható: a kezdőképernyőn, a szabályok ablakában, asztali gépen pedig a fejléc félig teli kör ikonjával is. A böngésző megjegyzi, és online mindenki a saját választását látja. Linkben is megadható: `?design=modern` vagy `?design=klasszikus`. A modern nézet rajzai a `src/modern.js`, a stílusai a `src/modern.css` fájlban vannak; ez utóbbi elé a build teszi oda a `.mod` előtagot.

## Avatár

A kezdőképernyő Avatár gombjával mindenki saját arcot állíthat össze: nem, bőrszín, hajszín, hajhossz, sapka, napszemüveg, ruhaszín. Az eszközön tárolódik, a többieknek csak a beállítások mennek át, kép nem. A gépi játékosok véletlen arcot kapnak. Rajzok: `src/avatar.js`.

- **Ársáv:** a méltányos árat és az ajánlatokat mutatja a külföldi, a tőzsdei és az áramszüneti árhoz képest.
- **Ajánlatok:** külön oszlopban az eladók és a vevők, legjobb árral elöl. Elfogadás előtt látszik, mennyivel jár jobban a játékos, mint üzlet nélkül.
- **Arányos elosztás:** ha egy ajánlatot több ember is elvihet, a közös visszaszámlálás végéig bárki jelentkezhet rá; ha az már lejárt, az első jelentkezéstől 15 másodpercig (`CLAIM` a `src/session.js` elején). Utána az igények arányában kapnak belőle. Ha már senki sem jelentkezhet, azonnal eldől.
- **Gépi vevő és eladó:** először az emberek ajánlatait nézi, azon belül a legjobb árat. Azonos árnál minden emberi ajánlatból arányosan vesz (vagy ad el nekik).

## Nyelv

- A nyelv a kezdőképernyőn választható, játék közben pedig a felső sávban (számítógépen) vagy a **?** gomb alatt a szabályoknál (telefonon is) váltható.
- Mindenki a saját nyelvén játszik, egy szobában is lehet magyar és angol játékos.
- Első megnyitáskor a böngésző nyelve dönt. Link, amely mindig angolul nyílik meg: `…/feszultseg/?lang=en`, magyarul: `?lang=hu`.

## Szabályok

A győztes az, akinek a végén a legnagyobb a vagyona: **pénz + erőművek értéke − hitel + díjak**. Mindenki 250 tallérral és 80 MW igénnyel indul.

Egy kör: **hírek** (igény, időjárás, üzemanyagárak, esemény vagy döntési kártya) → **termelés** (atom, gáz, szén szabályozása) → **piac** (adás-vétel 0,50 és 1,50 tallér között) → **elszámolás** → minden harmadik körben **árverés** → **építés**.

| Erőmű | MW | Ár | Üzemanyag/MW | Állítható körönként | Legfeljebb | Értékvesztés/kör |
|---|---|---|---|---|---|---|
| Atom | 20–100 | 350 | 0,15–0,25 | ±20 | 3 | 1% |
| Gáz | 10–50 | 100 | 0,18–0,36 | ±25 | 4 | 3% |
| Szén | 10–60 | 82 | 0,22–0,40 | ±15 | 3 | 5% |
| Víz | 0–30, átlag 21 | 92 | – | – | 3 | 1% |
| Szél | 0–20, átlag 12 | 45 | – | – | 5 | 2% |
| Nap | 0–10, átlag 6 | 20 | – | – | 8 | 2% |
| Akkumulátor | 20 tárolás | 40 | – | – | 4 | 4% |
| **Geotermikus** (csak hegyvidék) | mindig 15 | 70 | – | – | 3 | 3% |
| **Biomassza** (csak síkság) | 10–30 | 80 | 0,15–0,25 | ±10 | 3 | 3% |
| **Olaj** (csak tengerpart) | 0–40 | 45 | 0,30–0,50 | ±40 | 3 | 3% |

- Az azonos típusú erőművek egyre drágábbak (atom +5%, gáz és szén +8%, nap +12%, akkumulátor +15%, szél +20%, víz +35%, geotermikus +35%, biomassza +30%, olaj +5% darabonként).
- Az ország adottsága (+10 MW víz-, nap- vagy szélenergia körönként) csak akkor jár, ha működik legalább egy hozzá illő erőmű.
- Új erőmű értéke az alapár 70%-a, utána körönként csökken, de 30% alá nem megy.
- Külföld 1,00 tallérért ad és 0,20 tallérért vesz áramot, de egy országnak körönként legfeljebb 10 MW-ot ad.
- **Áramtőzsde:** a kereskedés lezárása után automatikusan lép be. Napi készlete országonként 0, 1, 2 vagy 3 MW (véletlenszerűen), 1,30 tallérért ad és 0,35-ért vesz, és arányosan oszt el. Az értékek a `src/engine.js` `RULES.ex` sorában állíthatók.
- **Áramszünet:** ami az import és a tőzsde után is hiányzik, MW-onként 1,50 tallérba kerül, és az ország elsötétül a térképen.
- **Döntési kártyák** (3., 6., 9., 12., 15. kör): hét különböző kártya, mindenki titokban választ, a termelés lezárása után derül ki az eredmény.
- **Árverés** (a 2., 5., 8., 11., 14. kör végén): zárt borítékos licit hat egyedi nagyberuházásra. Csak a győztes fizet, a legkisebb licit 20 tallér.

| Nagyberuházás | Hatás | Értéke a vagyonban |
|---|---|---|
| Fúziós kísérleti erőmű | 25 MW körönként, üzemanyag nélkül | 60 |
| Árapály-erőmű | 15 MW megújuló körönként | 45 |
| Hegyi víztározó | 60 MW tárolás | 40 |
| Tenger alatti kábel | +40 MW import, +0,25 tallér/MW export | 40 |
| Kutatóközpont | 15%-kal olcsóbb építés | 40 |
| Okoshálózat | 40%-kal olcsóbb üzemanyag | 40 |

- Hitel: 100 tallér, körönként 7 tallér kamat, legfeljebb 3 darab.
- Négy díj a végén: Zöld nagydíj, A piac királya, Önellátó ország, Energiamix-díj.

## Fejlesztőknek

- `src/engine.js`: szabályok, számok, események, gépi játékosok. **Az értékeket itt lehet átírni.**
- `src/i18n.js`: az országok, erőművek és események angol szövegei. A felület szövegei a `src/ui.js`-ben állnak `L('magyar', 'English')` párokban.
- `src/session.js`, `src/net.js`: online játék. `src/ui.js`, `src/art.js`, `src/audio.js`, `src/style.css`, `src/modern.js`, `src/modern.css`: felület, rajzok, hangok.
- `node tools/build.js` újra összerakja az `index.html`-t. Csak Node kell hozzá, külső csomag nem.
- `node tools/szimulacio.js 1500` gépi játékosokat játszat egymás ellen, és kiírja a stratégiák és országok győzelmi arányát. Szabálymódosítás után érdemes lefuttatni.

## Felhasznált munkák

- QR-kód: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), Kazuhiko Arase, MIT licenc.
- Betűtípusok: Sansita, Signika és Instrument Sans, SIL Open Font License 1.1 (`src/fonts`).
