/* UI translations (pl / en). Language: user choice (localStorage) > browser languages > en. */
"use strict";
const I18n = (() => {
  const D = {
    pl: {
      docTitle: "Slicer Diff — porównanie ustawień 3MF",
      subtitle: "porównanie ustawień slicera z plików 3MF",
      lead: "Wrzuć projekty 3MF z Bambu Studio / OrcaSlicer (PrusaSlicer podstawowo), wybierz dwa elementy — projekt, płytę, obiekt lub modyfikator — z listy albo klikając na podglądzie, i zobacz, czym różnią się ich <b>efektywne</b> ustawienia (globalne + nadpisania płyty, obiektu i części). Pliki są czytane wyłącznie w Twojej przeglądarce.",
      language: "Język",
      dropMain: "Upuść tutaj pliki .3mf", or: "albo", pick: "wybierz pliki", demo: "załaduj przykład",
      dropHint: "Wskazówka: w Bambu Studio zapisz <i>Plik → Zapisz projekt</i> — eksport samej geometrii nie zawiera ustawień.",
      tabCompare: "Porównanie A ↔ B", tabGroup: "Analiza: dobre vs złe wydruki",
      viewerTitle: "Wybierz na podglądzie",
      viewerHint: "Kliknij obiekt lub modyfikator na podglądzie (albo miniaturę płyty), aby ustawić go jako:",
      viewerAuto: "po wybraniu A przełącz na B",
      viewerLoading: "wczytywanie geometrii…", viewerNone: "brak geometrii w pliku", viewerError: "nie udało się wczytać geometrii",
      viewerRotate: "obróć widok", viewerClickAs: "kliknij → {side}", viewerPlate: "Wybierz całą płytę",
      viewerMany: "Duży model: rysuję co {n}. trójkąt.",
      thisPrint: "Ten wydruk:", good: "👍 dobry", bad: "👎 zły", noRating: "bez oceny",
      onlyDiff: "tylko różnice", hideMeta: "ukryj metadane i G-code", onlyImportant: "tylko istotne (wpływ ●●+)",
      allCats: "wszystkie kategorie", sortCat: "sortuj: kategorie", sortRating: "sortuj: istotność", search: "szukaj ustawienia…", copyMd: "kopiuj Markdown", copied: "skopiowano ✓",
      legend: "Źródło wartości: <span class=\"src\">projekt</span> ustawienie globalne, <span class=\"src s-p\">płyta</span>, <span class=\"src s-o\">obiekt</span>, <span class=\"src s-c\">część</span> — nadpisanie na danym poziomie. ✎ = zmienione względem systemowego presetu. Wpływ (●) to orientacyjna ocena, jak często dane ustawienie decyduje o jakości wydruku; ocena istotności (0–100) łączy ten wpływ z wielkością zmiany.",
      groupTitle: "Oznacz wydruki",
      groupHint: "Oznacz kilka elementów jako 👍 (drukuje się dobrze) i 👎 (drukuje się źle). Narzędzie znajdzie ustawienia, które <b>rozdzielają</b> obie grupy, i zaproponuje zakres z „dobrych” wydruków. Im więcej przykładów, tym mniej przypadkowych zbieżności.",
      groupResultTitle: "Ustawienia, które różnią dobre od złych",
      footer: "Slicer Diff · działa offline, bez serwera · pliki nie opuszczają przeglądarki",
      // project card
      slicer: "Slicer", printer: "Drukarka", process: "Proces", filaments: "Filamenty", modified: "Zmienione vs preset",
      nSettings: "{n} ustawień", noPreview: "brak podglądu", plate: "Płyta {id}", nObjects: "{n} obiekt(y)", remove: "Usuń",
      // items
      itemGlobal: "Ustawienia projektu (globalne)", onPlate: " · płyta {id}", file: "Plik",
      part_modifier_part: "Modyfikator", part_negative_part: "Część ujemna", part_support_blocker: "Bloker podpór",
      part_support_enforcer: "Wymuszenie podpór", part_normal_part: "Część",
      note_time: "Czas druku (z pocięcia): {v}", note_weight: "Masa: {v} g", note_warn: "⚠ Ostrzeżenie slicera: {v}",
      note_range: "Zakres Z {min}–{max} mm: {v}", note_varlayer: "Zmienna wysokość warstwy (layer height profile) — włączona",
      time: "{h} h {m} min", timeMin: "{m} min",
      src_g: "projekt", src_p: "płyta", src_o: "obiekt", src_c: "część",
      // compare
      same: "A i B to ten sam element.",
      summary: "{d} różnic w ustawieniach (w tym {h} o dużym wpływie) · pokazano {v} z {n} ustawień",
      suspectsTitle: "Najbardziej podejrzane różnice",
      suspectsTagged: "A jest oznaczony jako {a}, B jako {b}. Kierunek opisano z perspektywy złego wydruku.",
      suspectsUntagged: "Oznacz A i B jako 👍/👎, a opisy pokażą kierunek zmiany w złym wydruku.",
      suspectsSort: "Posortowane wg oceny istotności (0–100): wpływ ustawienia na jakość × wielkość zmiany.",
      badHigher: "W złym wydruku: wyższa wartość", badLower: "W złym wydruku: niższa wartość", badValue: "Zły wydruk: {v}",
      rating: "Istotność", rHigh: "wysoka", rMid: "średnia", rLow: "niska",
      missing: "brak", empty: "(puste)", modTitle: "zmienione względem presetu systemowego",
      thSetting: "Ustawienie", thDelta: "Δ (B−A)", thImpact: "Wpływ", thRating: "Istotność",
      noDiff: "Brak różnic przy obecnych filtrach 🎉",
      csvCat: "kategoria", csvSetting: "ustawienie", csvKey: "klucz", csvSrcA: "źródło A", csvSrcB: "źródło B",
      csvDiff: "różnica", csvImpact: "wpływ", csvRating: "istotność", yes: "TAK",
      // group
      thElement: "Element", thFile: "Plik", thRatingTag: "Ocena", thGood: "👍 dobre", thBad: "👎 złe", thVerdict: "Wynik", thSuggestion: "Sugestia",
      needBoth: "Oznacz co najmniej jeden element jako 👍 i jeden jako 👎 (masz {g} 👍 i {b} 👎).",
      groupExplain: "{g} 👍 vs {b} 👎. <span class=\"sep-full\">Rozdziela</span> = żadna wartość z dobrych nie występuje w złych (lub zakresy liczbowe się nie nakładają). <span class=\"sep-part\">Częściowo</span> = dobre są zgodne, a złe nie. To korelacja, nie dowód — przy 1–2 przykładach wiele różnic jest przypadkowych; ustawienia o dużym wpływie (●●●) sprawdzaj najpierw.",
      separates: "Rozdziela", partial: "Częściowo",
      keepLE: "Dobre: {g}, złe: {b} → trzymaj ≤ {v}", keepGE: "Dobre: {g}, złe: {b} → trzymaj ≥ {v}",
      allGoodNum: "Wszystkie dobre mają {v}; część złych inne wartości", goodUse: "Dobre używają: {v}",
      allGoodCat: "Wszystkie dobre: {v}; część złych inne",
      noSep: "Nie znaleziono ustawień, które spójnie różnią dobre od złych. Przyczyna może leżeć w geometrii modelu, orientacji, filamencie (wilgoć) albo stanie drukarki.",
      // dependencies
      tabMap: "Mapa zależności", hideMoot: "ukryj różnice bez znaczenia", summaryMoot: " · {m} bez znaczenia (zależności)",
      depBothOff: "Bez znaczenia — nieaktywne w A i B:", depOffA: "Nieaktywne w A:", depOffB: "Nieaktywne w B:",
      depNeutral: "Bez znaczenia — faktyczna wartość w obu: {v}.", depCoupled: "Działa razem z (też zmienione):",
      trInactive: "Nie zadziała w celu:", src_calc: "wyliczone",
      mapTitle: "Mapa zależności między ustawieniami",
      mapHint: "Ustawienia wpływają na siebie: jedne <b>wyłączają</b> inne (np. bez podpór „Odstęp Z podpory” nie ma znaczenia), inne <b>ograniczają</b> faktyczną wartość (np. maks. przepływ filamentu ogranicza prędkość), a niektóre trzeba oceniać <b>razem</b>. Stan pokazano dla wybranych A i B; kliknij ustawienie, aby zobaczyć je w porównaniu.",
      mapPair: "A: {a} · B: {b}",
      mapGates: "Wyłączniki", mapGatesHint: "Lewa strona: ustawienie nadrzędne i jego stan w A/B. Prawa: ustawienia zależne. <span class=\"lg lg-off\">czerwone</span> = nieaktywne w A i B (różnica bez znaczenia), <span class=\"lg lg-half\">pomarańczowe</span> = nieaktywne w jednym, <span class=\"lg lg-on\">szare</span> = aktywne. Kropka ● = wartość różni się między A i B.",
      mapCaps: "Limity — wartości faktyczne", mapCapsHint: "Wartość ustawiona → wartość, z którą drukarka faktycznie drukuje.",
      mapCouplings: "Sprzężenia — oceniaj razem", mapCouplingsHint: "Grupy ustawień, które działają łącznie. Wyróżnione są grupy, w których między A i B zmieniło się więcej niż jedno ustawienie.",
      mapOn: "aktywne", mapOff: "wyłącza", mapMore: "+{n} więcej", mapLimited: "ograniczone",
      mapChanged: "zmienione: {n} z {m}", mapNone: "Brak wyłączników dotyczących ustawień z tych plików.",
      thLimiters: "Zależy od", thEffective: "{s}: ustawione → faktyczne",
      // transfer
      trTitle: "Przenieś ustawienia i pobierz 3MF",
      trHint: "Zaznacz w tabeli (kolumna ⇄) ustawienia, które chcesz skopiować, wybierz kierunek i pobierz zmodyfikowany plik. Geometria i reszta pliku zostają bez zmian.",
      trFrom: "Z", trTo: "na", trNone: "Nic nie zaznaczono — zaznacz ustawienia w kolumnie ⇄ albo użyj przycisku obok.",
      trSelectTop: "zaznacz najistotniejsze", trClear: "wyczyść",
      trNotWritable: "Element docelowy pochodzi z „{f}”, którego nie da się zapisać (przykład albo plik spoza Bambu Studio / Orca). Odwróć kierunek albo wybierz cel z projektu Bambu Studio / Orca.",
      trWhere: "Zapis", trLevel_g: "projekt (globalnie)", trLevel_p: "płyta", trLevel_o: "obiekt", trLevel_objs: "obiekty płyty", trLevel_c: "część / modyfikator",
      trWide: "Bambu Studio nie pozwala ustawić tego dla pojedynczego obiektu — zmiana obejmie cały projekt.",
      trSkipped: "Pominięto (brak wartości w źródle lub nieznany typ płyty): {v}",
      trDownload: "Pobierz zmodyfikowany 3MF ({n})", trWorking: "zapisywanie…",
      trDone: "Zapisano „{f}” i wczytano go do porównania jako nowy plik (wybrany jako {side}).",
      trGcode: "Usunięto nieaktualny G-code z pociętych płyt — potnij projekt ponownie w slicerze.",
      trCheck: "Zaznacz do przeniesienia", errTooBig: "Plik jest za duży do zapisu (ponad 4 GB)", errXml: "Błąd przy zapisie ustawień modelu — plik nie został utworzony.",
      thTransfer: "⇄", trNow: "teraz",
      // errors
      errNotZip: "To nie jest plik ZIP/3MF", errBadZip: "Uszkodzony katalog ZIP", errCompression: "Nieobsługiwana kompresja ZIP",
      errNoSettings: "Brak ustawień slicera w pliku (to tylko geometria 3MF? Zapisz projekt w slicerze jako „Projekt”, nie „Eksport 3MF”).",
      // categories
      cat_q: "Jakość", cat_s: "Wytrzymałość", cat_v: "Prędkość", cat_a: "Przyspieszenia", cat_sup: "Podpory",
      cat_adh: "Przyczepność / 1. warstwa", cat_fil: "Filament", cat_cool: "Chłodzenie", cat_ret: "Retrakcja / przejazdy",
      cat_pr: "Drukarka", cat_oth: "Inne", cat_meta: "Metadane / G-code",
      // demo
      demoGood: "uchwyt_dobry_PLA.3mf", demoBad: "uchwyt_zly_PETG.3mf", demoPlate: "uchwyty",
      demoHolder: "Uchwyt na kabel", demoHook: "Haczyk ścienny", demoMod: "Wzmocnienie otworu",
      demoWarn: "Wykryto nawisy bez podpór na obiekcie: Uchwyt na kabel",
      // diagnosis
      tabDiag: "Diagnostyka wydruku", diagTitle: "Diagnostyka: objaw → podejrzane ustawienia",
      diagHint: "Wybierz element (najlepiej obiekt, który wydrukował się źle), opcjonalnie wpisz dane z kalibracji filamentu i zaznacz objawy. Narzędzie liczy nawisy z geometrii i przepływ z prędkości, a potem wskazuje ustawienia, które najczęściej za tym stoją. To heurystyka — sprawdzaj od <b>głównych podejrzanych</b>.",
      diagElement: "Element", diagFil: "Filament (opcjonalnie, z Twojej kalibracji)", diagFilHint: "Puste pola = wartości z profilu w pliku.",
      fBrand: "Producent i nazwa", fType: "Typ", fTypeFile: "z pliku", fTemp: "Zakres temp. producenta (°C)", fMaxvol: "Maks. przepływ z testu (mm³/s)",
      fFlow: "Flow ratio z kalibracji", fK: "Pressure advance K", fDry: "Suszony?", dryNone: "nie podano", dryYes: "tak", dryNo: "nie, leżał otwarty", dryUnknown: "nie wiem",
      dLayer: "Warstwa", dWalls: "Ściany / wypełnienie", dOuter: "Ściana zewn.", dTemps: "Dysza / stół", dSupport: "Podpory", dOff: "wyłączone",
      dThr: "próg {v}°", dVar: "zmienna {a}–{b} mm",
      diagZones: "Gdzie slicer zwalnia na nawisach",
      diagZonesNote: "Powierzchnie skierowane w dół, z geometrii {what}, dla warstwy {lh} mm i linii {lw} mm. Pasma to część szerokości linii wysunięta poza warstwę niżej, jak w ustawieniu „Prędkość nawisu”.",
      whatObj: "obiektu", whatPlate: "płyty", whatAll: "projektu",
      zOnSupports: "Na podporach", zDeg: "{a}–{b}° od pionu", zAbove: "ponad {a}° od pionu", zFull: "pełna prędkość ściany", zSupports: "podpory",
      diagNoGeo: "Brak geometrii — analiza nawisów pominięta.",
      diagFlows: "Przepływ objętościowy według elementu",
      diagFlowsNote: "Kreska = limit {v} mm³/s ({src}). Czerwone elementy slicer zwalnia do limitu. Liczone dla najgrubszej warstwy {h} mm.",
      limUser: "Twoja kalibracja", limFile: "profil filamentu w pliku",
      diagProblems: "Co widzisz na wydruku?", diagProblemsHint: "Zaznacz jeden lub kilka objawów. Lista niżej sortuje się od głównych podejrzanych.",
      diagFindings: "Podejrzane ustawienia", diagPick: "Zaznacz objaw powyżej.",
      diagNothing: "W pliku nie widać ustawień typowych dla tego objawu — przyczyna może leżeć w sprzęcie, filamencie lub geometrii.",
      sev0: "Info", sev1: "Warto sprawdzić", sev2: "Prawdopodobnie", sev3: "Główny podejrzany",
      thNowSug: "Teraz → sugestia", thWhy: "Dlaczego", diagWhere: "Gdzie:",
    },
    en: {
      docTitle: "Slicer Diff — compare 3MF slicer settings",
      subtitle: "compare slicer settings from 3MF files",
      lead: "Drop 3MF projects from Bambu Studio / OrcaSlicer (basic PrusaSlicer support), pick two elements — project, plate, object or modifier — from the list or by clicking the preview, and see how their <b>effective</b> settings differ (global + plate, object and part overrides). Files are read only in your browser.",
      language: "Language",
      dropMain: "Drop .3mf files here", or: "or", pick: "choose files", demo: "load example",
      dropHint: "Tip: in Bambu Studio use <i>File → Save Project</i> — a geometry-only export has no settings.",
      tabCompare: "Compare A ↔ B", tabGroup: "Analysis: good vs bad prints",
      viewerTitle: "Pick on the preview",
      viewerHint: "Click an object or modifier in the preview (or a plate thumbnail) to set it as:",
      viewerAuto: "switch to B after picking A",
      viewerLoading: "loading geometry…", viewerNone: "no geometry in file", viewerError: "could not load geometry",
      viewerRotate: "rotate view", viewerClickAs: "click → {side}", viewerPlate: "Select the whole plate",
      viewerMany: "Large model: drawing every {n}th triangle.",
      thisPrint: "This print:", good: "👍 good", bad: "👎 bad", noRating: "no rating",
      onlyDiff: "differences only", hideMeta: "hide metadata and G-code", onlyImportant: "important only (impact ●●+)",
      allCats: "all categories", sortCat: "sort: categories", sortRating: "sort: importance", search: "search settings…", copyMd: "copy Markdown", copied: "copied ✓",
      legend: "Value source: <span class=\"src\">project</span> global setting, <span class=\"src s-p\">plate</span>, <span class=\"src s-o\">object</span>, <span class=\"src s-c\">part</span> — override at that level. ✎ = changed from the system preset. Impact (●) is a rough estimate of how often a setting decides print quality; the importance rating (0–100) combines that impact with the size of the change.",
      groupTitle: "Rate prints",
      groupHint: "Mark some elements as 👍 (prints well) and 👎 (prints badly). The tool finds settings that <b>separate</b> the two groups and suggests a range taken from the good prints. More examples = fewer coincidences.",
      groupResultTitle: "Settings that differ between good and bad",
      footer: "Slicer Diff · works offline, no server · files never leave your browser",
      slicer: "Slicer", printer: "Printer", process: "Process", filaments: "Filaments", modified: "Changed vs preset",
      nSettings: "{n} settings", noPreview: "no preview", plate: "Plate {id}", nObjects: "{n} object(s)", remove: "Remove",
      itemGlobal: "Project settings (global)", onPlate: " · plate {id}", file: "File",
      part_modifier_part: "Modifier", part_negative_part: "Negative part", part_support_blocker: "Support blocker",
      part_support_enforcer: "Support enforcer", part_normal_part: "Part",
      note_time: "Print time (sliced): {v}", note_weight: "Weight: {v} g", note_warn: "⚠ Slicer warning: {v}",
      note_range: "Z range {min}–{max} mm: {v}", note_varlayer: "Variable layer height (layer height profile) — on",
      time: "{h} h {m} min", timeMin: "{m} min",
      src_g: "project", src_p: "plate", src_o: "object", src_c: "part",
      same: "A and B are the same element.",
      summary: "{d} setting differences ({h} high-impact) · showing {v} of {n} settings",
      suspectsTitle: "Most suspicious differences",
      suspectsTagged: "A is marked {a}, B is marked {b}. Direction is described from the bad print's point of view.",
      suspectsUntagged: "Mark A and B as 👍/👎 and the cards will show the direction of change in the bad print.",
      suspectsSort: "Sorted by importance rating (0–100): the setting's impact on quality × size of the change.",
      badHigher: "Bad print: higher value", badLower: "Bad print: lower value", badValue: "Bad print: {v}",
      rating: "Importance", rHigh: "high", rMid: "medium", rLow: "low",
      missing: "missing", empty: "(empty)", modTitle: "changed from the system preset",
      thSetting: "Setting", thDelta: "Δ (B−A)", thImpact: "Impact", thRating: "Importance",
      noDiff: "No differences with the current filters 🎉",
      csvCat: "category", csvSetting: "setting", csvKey: "key", csvSrcA: "source A", csvSrcB: "source B",
      csvDiff: "different", csvImpact: "impact", csvRating: "importance", yes: "YES",
      thElement: "Element", thFile: "File", thRatingTag: "Rating", thGood: "👍 good", thBad: "👎 bad", thVerdict: "Result", thSuggestion: "Suggestion",
      needBoth: "Mark at least one element 👍 and one 👎 (you have {g} 👍 and {b} 👎).",
      groupExplain: "{g} 👍 vs {b} 👎. <span class=\"sep-full\">Separates</span> = no value from the good prints appears in the bad ones (or numeric ranges don't overlap). <span class=\"sep-part\">Partial</span> = good prints agree, bad ones don't. This is correlation, not proof — with 1–2 examples many differences are coincidental; check high-impact (●●●) settings first.",
      separates: "Separates", partial: "Partial",
      keepLE: "Good: {g}, bad: {b} → keep ≤ {v}", keepGE: "Good: {g}, bad: {b} → keep ≥ {v}",
      allGoodNum: "All good prints use {v}; some bad ones differ", goodUse: "Good prints use: {v}",
      allGoodCat: "All good: {v}; some bad differ",
      noSep: "No settings consistently separate good from bad. The cause may be model geometry, orientation, filament (moisture) or the printer's condition.",
      tabMap: "Dependency map", hideMoot: "hide differences that don't matter", summaryMoot: " · {m} don't matter (dependencies)",
      depBothOff: "Doesn't matter — inactive in A and B:", depOffA: "Inactive in A:", depOffB: "Inactive in B:",
      depNeutral: "Doesn't matter — same effective value in both: {v}.", depCoupled: "Acts together with (also changed):",
      trInactive: "Won't take effect in the target:", src_calc: "calculated",
      mapTitle: "Dependency map between settings",
      mapHint: "Settings affect each other: some <b>switch off</b> others (e.g. without supports “Support top Z distance” doesn't matter), some <b>limit</b> the effective value (e.g. the filament's max flow caps speed), and some must be judged <b>together</b>. State is shown for the selected A and B; click a setting to see it in the comparison.",
      mapPair: "A: {a} · B: {b}",
      mapGates: "Switches", mapGatesHint: "Left: the controlling setting and its state in A/B. Right: dependent settings. <span class=\"lg lg-off\">red</span> = inactive in A and B (difference doesn't matter), <span class=\"lg lg-half\">orange</span> = inactive in one, <span class=\"lg lg-on\">grey</span> = active. Dot ● = value differs between A and B.",
      mapCaps: "Limits — effective values", mapCapsHint: "Set value → the value the printer actually prints with.",
      mapCouplings: "Couplings — judge together", mapCouplingsHint: "Groups of settings that act together. Groups where more than one setting changed between A and B are highlighted.",
      mapOn: "active", mapOff: "switches off", mapMore: "+{n} more", mapLimited: "limited",
      mapChanged: "changed: {n} of {m}", mapNone: "No switches apply to the settings in these files.",
      thLimiters: "Depends on", thEffective: "{s}: set → effective",
      trTitle: "Transfer settings and download 3MF",
      trHint: "Tick the settings to copy in the table (⇄ column), choose the direction and download the modified file. Geometry and the rest of the file stay untouched.",
      trFrom: "From", trTo: "to", trNone: "Nothing selected — tick settings in the ⇄ column or use the button next to this.",
      trSelectTop: "select most important", trClear: "clear",
      trNotWritable: "The target comes from “{f}”, which can't be written (example data or a non-Bambu/Orca file). Swap the direction or pick a target from a Bambu Studio / Orca project.",
      trWhere: "Written to", trLevel_g: "project (global)", trLevel_p: "plate", trLevel_o: "object", trLevel_objs: "plate's objects", trLevel_c: "part / modifier",
      trWide: "Bambu Studio can't set this per object — the change applies to the whole project.",
      trSkipped: "Skipped (no value in source or unknown plate type): {v}",
      trDownload: "Download modified 3MF ({n})", trWorking: "saving…",
      trDone: "Saved “{f}” and loaded it into the comparison as a new file (selected as {side}).",
      trGcode: "Removed stale G-code from sliced plates — slice the project again in the slicer.",
      trCheck: "Select for transfer", errTooBig: "File too large to write (over 4 GB)", errXml: "Error writing model settings — no file was created.",
      thTransfer: "⇄", trNow: "now",
      errNotZip: "Not a ZIP/3MF file", errBadZip: "Corrupted ZIP directory", errCompression: "Unsupported ZIP compression",
      errNoSettings: "No slicer settings in this file (geometry-only 3MF? Save it from the slicer as a “Project”, not “Export 3MF”).",
      cat_q: "Quality", cat_s: "Strength", cat_v: "Speed", cat_a: "Acceleration", cat_sup: "Supports",
      cat_adh: "Adhesion / first layer", cat_fil: "Filament", cat_cool: "Cooling", cat_ret: "Retraction / travel",
      cat_pr: "Printer", cat_oth: "Other", cat_meta: "Metadata / G-code",
      demoGood: "holder_good_PLA.3mf", demoBad: "holder_bad_PETG.3mf", demoPlate: "holders",
      demoHolder: "Cable holder", demoHook: "Wall hook", demoMod: "Hole reinforcement",
      demoWarn: "Unsupported overhangs detected on object: Cable holder",
      tabDiag: "Print diagnosis", diagTitle: "Diagnosis: symptom → suspect settings",
      diagHint: "Pick an element (ideally the object that printed badly), optionally enter your filament calibration and tick the symptoms. The tool measures overhangs from the geometry and flow from the speeds, then points to the settings most often behind them. It's a heuristic — start with the <b>prime suspects</b>.",
      diagElement: "Element", diagFil: "Filament (optional, from your calibration)", diagFilHint: "Empty fields = values from the profile in the file.",
      fBrand: "Brand and name", fType: "Type", fTypeFile: "from file", fTemp: "Maker's temp range (°C)", fMaxvol: "Max flow from test (mm³/s)",
      fFlow: "Calibrated flow ratio", fK: "Pressure advance K", fDry: "Dried?", dryNone: "not given", dryYes: "yes", dryNo: "no, left open", dryUnknown: "don't know",
      dLayer: "Layer", dWalls: "Walls / infill", dOuter: "Outer wall", dTemps: "Nozzle / bed", dSupport: "Supports", dOff: "off",
      dThr: "threshold {v}°", dVar: "variable {a}–{b} mm",
      diagZones: "Where the slicer slows down on overhangs",
      diagZonesNote: "Downward-facing surfaces from the geometry {what}, for a {lh} mm layer and {lw} mm line. Bands are the share of the line width hanging past the layer below, as in the “Overhang speed” setting.",
      whatObj: "of the object", whatPlate: "of the plate", whatAll: "of the project",
      zOnSupports: "On supports", zDeg: "{a}–{b}° from vertical", zAbove: "over {a}° from vertical", zFull: "full wall speed", zSupports: "supports",
      diagNoGeo: "No geometry — overhang analysis skipped.",
      diagFlows: "Volumetric flow by feature",
      diagFlowsNote: "Line = limit {v} mm³/s ({src}). Red features get slowed down to the limit. Computed for the thickest layer, {h} mm.",
      limUser: "your calibration", limFile: "filament profile in the file",
      diagProblems: "What do you see on the print?", diagProblemsHint: "Pick one or more symptoms. The list below is sorted with prime suspects first.",
      diagFindings: "Suspect settings", diagPick: "Pick a symptom above.",
      diagNothing: "Nothing in the file is typical for this symptom — the cause may be hardware, filament or geometry.",
      sev0: "Info", sev1: "Worth checking", sev2: "Likely", sev3: "Prime suspect",
      thNowSug: "Now → suggestion", thWhy: "Why", diagWhere: "Where:",
    },
  };
  const LANGS = { pl: "Polski", en: "English" };
  const KEY = "slicerdiff.lang";

  function detect() {
    try { const s = localStorage.getItem(KEY); if (s && D[s]) return s; } catch { /* storage blocked */ }
    for (const l of navigator.languages || [navigator.language || ""]) {
      const base = String(l).toLowerCase().split("-")[0];
      if (D[base]) return base;
    }
    return "en";
  }

  let lang = detect();
  const listeners = [];

  function t(key, params) {
    let s = D[lang][key] ?? D.en[key] ?? key;
    if (params) s = s.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? ""));
    return s;
  }

  /** Fill static markup: data-i18n (text), data-i18n-html (trusted HTML from dictionary), data-i18n-ph (placeholder). */
  function apply(root = document) {
    document.documentElement.lang = lang;
    document.title = t("docTitle");
    root.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    root.querySelectorAll("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    root.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    root.querySelectorAll("[data-i18n-title]").forEach((el) => (el.title = t(el.dataset.i18nTitle)));
  }

  function set(l) {
    if (!D[l]) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
    apply();
    listeners.forEach((f) => f(l));
  }

  return { t, apply, set, get lang() { return lang; }, LANGS, onChange: (f) => listeners.push(f) };
})();
