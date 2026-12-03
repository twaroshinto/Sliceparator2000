# Sliceparator2000 (Slicer Diff)

**Strona / site:** https://twaroshinto.github.io/Sliceparator2000/

🇵🇱 [Polski](#polski) · 🇬🇧 [English](#english)

## Polski

Statyczna strona (HTML + JS, bez serwera, bez zależności) do porównywania ustawień slicera z projektów
`.3mf` z Bambu Studio / OrcaSlicer. Pliki są czytane wyłącznie w przeglądarce, nic nie jest nigdzie wysyłane.
Język interfejsu (polski / angielski) wybiera się automatycznie wg ustawień przeglądarki; wybór z menu jest zapamiętywany.

### Co potrafi

- **Wybór elementów** (projekt, płyta, obiekt, modyfikator/część) z listy albo **klikając na podglądzie 3D**
  płyty (kolory filamentów, modyfikatory półprzezroczyste) lub na miniaturze płyty.
- **Efektywne ustawienia** = globalne → płyta → obiekt → część, ze źródłem każdej wartości; ✎ = zmiana względem
  presetu. Wartości filamentu brane są ze slotu AMS obiektu; liczona jest faktyczna temperatura stołu dla typu płyty.
- **Najbardziej podejrzane różnice** z **oceną istotności 0–100** (wysoka / średnia / niska): waga ustawienia
  dla jakości × wielkość zmiany (dla temperatur i przepływu skala jest czulsza). Tabelę można sortować wg istotności.
- **Analiza dobre vs złe**: oznacz wydruki 👍/👎 — narzędzie wskaże ustawienia rozdzielające grupy i zaproponuje zakres.
- **Przenoszenie ustawień i pobranie 3MF**: zaznacz różnice (kolumna ⇄), wybierz kierunek (domyślnie z 👍 na 👎)
  i pobierz zmodyfikowany projekt. Ustawienia procesu trafiają do obiektu/części/obiektów płyty, typ płyty i kolejność
  druku do płyty, a filament/drukarka do ustawień projektu (Bambu Studio nie pozwala ich ustawić per obiekt — podgląd
  planu to pokazuje). Geometria i pozostałe pliki są kopiowane bajt w bajt; nieaktualny G-code z pociętych płyt jest usuwany.
  Wynik jest od razu wczytywany z powrotem do porównania.
- **Mapa zależności** (zakładka): które ustawienia **wyłączają** inne (np. bez podpór „Odstęp Z podpory” nie ma znaczenia,
  brim wyłączony → szerokość brimu, wypełnienie 0%, generator Classic → parametry Arachne, nadpisania retrakcji w filamencie…),
  które **ograniczają** faktyczną wartość (prędkość vs maks. przepływ filamentu, przyspieszenie vs limit maszyny, grubość góry/dołu/ścian)
  i które trzeba oceniać **razem** (np. temperatura + przepływ + prędkość, stringi, warping). W porównaniu różnice bez znaczenia są
  wyszarzone, mają ocenę 0 i można je ukryć; przy przenoszeniu ustawień pojawia się ostrzeżenie, jeśli ustawienie nie zadziała w celu.
- **Diagnostyka wydruku** (zakładka): wybierz element i objaw z katalogu (np. dziurkowana „skóra” na zaokrągleniach,
  opadające nawisy, brzydki spód nad podporami, stringi, warping, szew, pasy) — narzędzie liczy z geometrii, ile powierzchni
  wpada w każde pasmo prędkości nawisu, sprawdza przepływ każdego elementu względem limitu filamentu i wskazuje podejrzane
  ustawienia z obecną i sugerowaną wartością. Opcjonalnie można wpisać dane z kalibracji filamentu (maks. przepływ, flow ratio, K,
  zakres temperatur, czy był suszony) — wtedy wskaże też rozjazdy z profilem w pliku.
- Czas/masa/ostrzeżenia slicera, modyfikatory zakresu wysokości, zmienna wysokość warstwy, eksport CSV i Markdown.

### Uruchomienie lokalne

Otwórz `index.html` w przeglądarce (działa z dysku, `file://`) albo `python3 -m http.server 8000`.
Przycisk **„załaduj przykład”** wczytuje dwa zmyślone projekty z geometrią.
Strona jest wdrażana na GitHub Pages przez `.github/workflows/pages.yml` przy każdym pushu na `main`.

### Ograniczenia

- Plik musi być **projektem** (Plik → Zapisz projekt). Zapis zmodyfikowanego 3MF: tylko pliki z Bambu Studio / Orca.
- Zmodyfikowany plik warto otworzyć w slicerze i sprawdzić przed drukiem.
- Oceny i podpowiedzi to heurystyka; analiza dobre/złe pokazuje korelację, nie przyczynę.
- Podgląd rysuje do ok. 350 tys. trójkątów (większe modele są przerzedzane).

## English

A static page (HTML + JS, no server, no dependencies) for comparing slicer settings from Bambu Studio / OrcaSlicer
`.3mf` projects. Files are read only in your browser. The UI language (Polish / English) follows the browser's
settings; a choice made in the menu is remembered.

- **Pick elements** (project, plate, object, modifier/part) from the list or **by clicking the 3D plate preview** or a plate thumbnail.
- **Effective settings** (global → plate → object → part) with the source of each value; filament values follow the object's AMS slot.
- **Most suspicious differences** with an **importance rating 0–100** (impact of the setting × size of the change); sortable table.
- **Good vs bad analysis**: rate prints 👍/👎 to find settings that separate the groups and get a suggested range.
- **Transfer settings and download a 3MF**: tick differences (⇄ column), choose the direction and download the modified project.
  Process settings go to the object/part, plate settings to the plate, filament/printer settings to the project (shown in the plan).
  Geometry and other files are copied byte-for-byte; stale G-code is removed. The result is loaded back for verification.
- **Dependency map** (tab): settings that **switch off** others (e.g. supports off → support Z distance doesn't matter), that **limit**
  the effective value (speed vs max volumetric flow, acceleration vs machine limit, shell thickness) and that must be judged **together**.
  Differences that don't matter are greyed out, rated 0 and can be hidden; the transfer plan warns when a setting won't take effect.
- **Print diagnosis** (tab): pick an element and a symptom from the catalog (porous “skin” on gentle curves, drooping overhangs,
  rough surface above supports, stringing, warping, seam, banding…). The tool measures from the geometry how much surface falls
  into each overhang-speed band, checks each feature's flow against the filament limit and lists suspect settings with the current
  and suggested value. Optionally enter your filament calibration (max flow, flow ratio, K, temperature range, dried or not) to also
  flag mismatches with the profile in the file.

## Pliki / Files

```
index.html, styles.css
js/i18n.js           tłumaczenia / translations (pl, en) + language detection
js/zip.js            ZIP/ZIP64 reader + rewriter (DecompressionStream / CompressionStream)
js/parse3mf.js       3MF parser: settings, plates, objects, geometry
js/viewer.js         canvas 3D preview with pixel-exact picking
js/transfer.js       settings transfer → modified 3MF
js/deps.js           dependency map: switches, limits (calculated values), couplings
js/diagnose.js       print diagnosis: overhang bands from geometry, flow check, symptom → suspect settings
js/settings-meta.js  setting labels (pl/en), categories, impact weights, importance rating
js/demo.js           example data
js/app.js            UI
tools/make_sample_3mf.py  test 3MF generator (Bambu layout, with geometry)
```
