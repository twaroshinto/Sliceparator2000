# Sliceparator2000 (Slicer Diff) — porównanie ustawień slicera z plików 3MF

Statyczna strona (HTML + JS, bez serwera, bez zależności): wrzucasz projekty `.3mf` z Bambu Studio /
OrcaSlicer, wybierasz dwa elementy i widzisz, czym różnią się ich **efektywne** ustawienia.
Pliki są czytane wyłącznie w przeglądarce, nic nie jest nigdzie wysyłane.

## Uruchomienie

Online: po włączeniu GitHub Pages strona jest pod https://twaroshinto.github.io/Sliceparator2000/
(wdraża ją automatycznie `.github/workflows/pages.yml` przy każdym pushu na `main`).

Lokalnie: otwórz `index.html` w przeglądarce (działa nawet z dysku, `file://`). Albo:

```sh
cd slicer-diff && python3 -m http.server 8000   # http://localhost:8000
```

Przycisk **„załaduj przykład”** wczytuje dwa zmyślone projekty, żeby obejrzeć narzędzie bez własnych plików.

## Co potrafi

- **Elementy do porównania**: ustawienia projektu, płyta, obiekt, modyfikator/część — także z tego samego pliku.
- **Efektywne ustawienia** = globalne → nadpisania płyty → obiektu → części. Przy każdej wartości widać,
  skąd pochodzi; ✎ oznacza zmianę względem systemowego presetu (`different_settings_to_system`).
- **Filament per obiekt**: wartości filamentowe (temperatury, przepływ, chłodzenie…) są brane ze slotu AMS,
  który obiekt faktycznie używa. Wyliczana jest też faktyczna temperatura stołu dla wybranego typu płyty.
- **Najbardziej podejrzane różnice**: ranking wg wagi wpływu ustawienia na jakość i wielkości zmiany,
  z polskimi podpowiedziami. Po oznaczeniu A/B jako 👍/👎 opis pokazuje kierunek zmiany w złym wydruku.
- **Analiza grupowa (dobre vs złe)**: oznacz dowolną liczbę elementów 👍/👎 — narzędzie wskaże ustawienia,
  które rozdzielają obie grupy, i zaproponuje bezpieczny zakres z dobrych wydruków.
- Dodatkowe informacje: miniatury płyt, czas/masa i ostrzeżenia slicera (jeśli projekt był pocięty),
  modyfikatory zakresu wysokości, zmienna wysokość warstwy.
- Filtry (tylko różnice, kategorie, szukaj), eksport do CSV i Markdown.

## Pliki

```
index.html, styles.css
js/zip.js            minimalny czytnik ZIP/ZIP64 (DecompressionStream)
js/parse3mf.js       parser 3MF: project_settings.config, model_settings.config, slice_info.config (+ PrusaSlicer)
js/settings-meta.js  polskie nazwy, kategorie, waga wpływu i podpowiedzi dla ustawień
js/demo.js           dane przykładowe
js/app.js            interfejs
tools/make_sample_3mf.py  generuje testowe pliki 3MF w strukturze Bambu Studio
```

## Ograniczenia

- Plik musi być zapisany jako **projekt** (Plik → Zapisz projekt); eksport samej geometrii nie ma ustawień.
- Geometria (wymiary, orientacja, powierzchnia styku) nie jest jeszcze analizowana, a często to ona
  decyduje o porażce — tak samo jak wilgotny filament czy stan drukarki.
- Wagi wpływu i podpowiedzi to heurystyka, nie wyrocznia. Analiza grupowa pokazuje korelację, nie przyczynę.
- PrusaSlicer: obsługa podstawowa (ustawienia globalne i nadpisania obiektów, bez płyt).
