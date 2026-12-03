/* Opis ustawień slicera: [etykieta PL, kategoria, waga wpływu 0–3, podpowiedź].
 * Waga: 3 = często decyduje o udanym/nieudanym wydruku, 2 = zauważalny wpływ,
 * 1 = drobny, 0 = metadane / G-code (domyślnie ukryte).
 * Klucze nieopisane dostają kategorię z reguł poniżej i wagę 1. */
"use strict";
const SettingsMeta = (() => {
  const C = {
    q: "Jakość",
    s: "Wytrzymałość",
    v: "Prędkość",
    a: "Przyspieszenia",
    sup: "Podpory",
    adh: "Przyczepność / 1. warstwa",
    fil: "Filament",
    cool: "Chłodzenie",
    ret: "Retrakcja / przejazdy",
    pr: "Drukarka",
    oth: "Inne",
    meta: "Metadane / G-code",
  };

  const M = {
    // --- Jakość
    layer_height: ["Wysokość warstwy", C.q, 3, "Wyższa = szybciej, ale widoczne schodki na łukach i gorsze nawisy."],
    line_width: ["Szerokość linii (domyślna)", C.q, 2, "Szersze linie = mocniej, ale mniej detali."],
    outer_wall_line_width: ["Szerokość linii – ściana zewnętrzna", C.q, 2, "Wpływa na wygląd powierzchni i wymiary."],
    inner_wall_line_width: ["Szerokość linii – ściany wewnętrzne", C.q, 1, ""],
    top_surface_line_width: ["Szerokość linii – górna powierzchnia", C.q, 1, ""],
    sparse_infill_line_width: ["Szerokość linii – wypełnienie", C.q, 1, ""],
    internal_solid_infill_line_width: ["Szerokość linii – pełne wypełnienie", C.q, 1, ""],
    seam_position: ["Pozycja szwu", C.q, 2, "Wpływa na widoczność szwu (aligned/back/nearest/random)."],
    seam_gap: ["Przerwa szwu", C.q, 1, "Zbyt duża = dziura na szwie, zbyt mała = guzek."],
    seam_slope_type: ["Szew skośny (scarf)", C.q, 1, ""],
    wall_generator: ["Generator ścian", C.q, 2, "Arachne lepiej radzi sobie z cienkimi elementami, Classic bywa równiejszy na prostych ścianach."],
    wall_sequence: ["Kolejność ścian", C.q, 2, "Zewnętrzna najpierw = lepsza dokładność wymiarowa, gorsze nawisy."],
    wall_infill_order: ["Kolejność ścian / wypełnienia", C.q, 2, ""],
    precise_outer_wall: ["Precyzyjna ściana zewnętrzna", C.q, 1, ""],
    detect_overhang_wall: ["Wykrywanie nawisów ścian", C.q, 2, ""],
    enable_overhang_speed: ["Zwalnianie na nawisach", C.q, 3, "Wyłączone = nawisy często się zawijają i opadają."],
    overhang_1_4_speed: ["Prędkość nawisu 10–25%", C.v, 2, ""],
    overhang_2_4_speed: ["Prędkość nawisu 25–50%", C.v, 2, ""],
    overhang_3_4_speed: ["Prędkość nawisu 50–75%", C.v, 2, ""],
    overhang_4_4_speed: ["Prędkość nawisu 75–100%", C.v, 2, ""],
    bridge_flow: ["Przepływ mostów", C.q, 2, "Za wysoki = mosty opadają, za niski = się rwą."],
    thick_bridges: ["Grube mosty", C.q, 2, ""],
    bridge_speed: ["Prędkość mostów", C.v, 2, "Zbyt szybkie mosty opadają."],
    internal_bridge_speed: ["Prędkość mostów wewnętrznych", C.v, 1, ""],
    bridge_angle: ["Kąt mostu", C.q, 1, ""],
    ironing_type: ["Prasowanie", C.q, 2, "Gładsza góra, dłuższy wydruk."],
    ironing_flow: ["Przepływ prasowania", C.q, 1, ""],
    ironing_spacing: ["Odstęp prasowania", C.q, 1, ""],
    ironing_speed: ["Prędkość prasowania", C.q, 1, ""],
    top_surface_pattern: ["Wzór górnej powierzchni", C.q, 1, ""],
    bottom_surface_pattern: ["Wzór dolnej powierzchni", C.q, 1, ""],
    only_one_wall_top: ["Tylko jedna ściana na górze", C.q, 1, ""],
    only_one_wall_first_layer: ["Tylko jedna ściana na 1. warstwie", C.q, 1, ""],
    resolution: ["Rozdzielczość", C.q, 1, ""],
    enable_arc_fitting: ["Dopasowanie łuków (G2/G3)", C.q, 1, ""],
    xy_hole_compensation: ["Kompensacja otworów XY", C.q, 2, "Wpływa na pasowanie otworów."],
    xy_contour_compensation: ["Kompensacja konturu XY", C.q, 2, "Wpływa na wymiary zewnętrzne."],
    elefant_foot_compensation: ["Kompensacja stopy słonia", C.adh, 2, ""],
    fuzzy_skin: ["Fuzzy skin", C.q, 1, ""],
    reduce_crossing_wall: ["Unikaj przejazdów przez ściany", C.ret, 1, "Mniej śladów/stringów na powierzchni."],
    max_travel_detour_distance: ["Maks. objazd przejazdu", C.ret, 1, ""],
    slicing_mode: ["Tryb cięcia", C.q, 1, ""],
    small_perimeter_speed: ["Prędkość małych obwodów", C.v, 2, ""],
    small_perimeter_threshold: ["Próg małych obwodów", C.v, 1, ""],

    // --- Wytrzymałość
    wall_loops: ["Liczba ścian", C.s, 3, "Więcej ścian = sztywniej i lepsza górna powierzchnia, ale dłużej."],
    top_shell_layers: ["Warstwy górne", C.s, 3, "Za mało = pillowing / dziury w górnej powierzchni."],
    top_shell_thickness: ["Grubość górnej powłoki", C.s, 2, ""],
    bottom_shell_layers: ["Warstwy dolne", C.s, 2, ""],
    bottom_shell_thickness: ["Grubość dolnej powłoki", C.s, 1, ""],
    sparse_infill_density: ["Gęstość wypełnienia", C.s, 3, "Niska gęstość może dać zapadanie się górnych warstw."],
    sparse_infill_pattern: ["Wzór wypełnienia", C.s, 2, "Grid/cubic mogą powodować kolizje dyszy przy szybkim druku; gyroid jest spokojniejszy."],
    internal_solid_infill_pattern: ["Wzór pełnego wypełnienia", C.s, 1, ""],
    infill_wall_overlap: ["Nakładanie wypełnienia na ściany", C.s, 1, ""],
    infill_direction: ["Kierunek wypełnienia", C.s, 1, ""],
    infill_combination: ["Łączenie warstw wypełnienia", C.s, 1, ""],
    minimum_sparse_infill_area: ["Min. obszar wypełnienia rzadkiego", C.s, 1, ""],
    ensure_vertical_shell_thickness: ["Zapewnij grubość pionowej powłoki", C.s, 1, ""],
    detect_thin_wall: ["Wykrywanie cienkich ścian", C.s, 1, ""],

    // --- Prędkość
    outer_wall_speed: ["Prędkość ściany zewnętrznej", C.v, 3, "Wyższa = gorsza powierzchnia, ringing, gorsze nawisy."],
    inner_wall_speed: ["Prędkość ścian wewnętrznych", C.v, 2, ""],
    sparse_infill_speed: ["Prędkość wypełnienia", C.v, 2, "Bardzo szybkie wypełnienie może przekraczać maks. przepływ filamentu."],
    internal_solid_infill_speed: ["Prędkość pełnego wypełnienia", C.v, 2, ""],
    top_surface_speed: ["Prędkość górnej powierzchni", C.v, 2, ""],
    gap_infill_speed: ["Prędkość wypełniania szczelin", C.v, 1, ""],
    initial_layer_speed: ["Prędkość 1. warstwy", C.adh, 3, "Za szybka 1. warstwa = słaba przyczepność, odklejanie."],
    initial_layer_infill_speed: ["Prędkość wypełnienia 1. warstwy", C.adh, 2, ""],
    travel_speed: ["Prędkość przejazdów", C.v, 1, ""],
    support_speed: ["Prędkość podpór", C.v, 1, ""],
    support_interface_speed: ["Prędkość interfejsu podpór", C.v, 1, ""],

    // --- Przyspieszenia
    default_acceleration: ["Przyspieszenie domyślne", C.a, 2, "Wysokie = ringing/ghosting, przesunięcia warstw na wysokich modelach."],
    outer_wall_acceleration: ["Przyspieszenie ściany zewnętrznej", C.a, 3, "Wysokie = ringing na powierzchni."],
    inner_wall_acceleration: ["Przyspieszenie ścian wewnętrznych", C.a, 1, ""],
    top_surface_acceleration: ["Przyspieszenie górnej powierzchni", C.a, 1, ""],
    sparse_infill_acceleration: ["Przyspieszenie wypełnienia", C.a, 1, ""],
    initial_layer_acceleration: ["Przyspieszenie 1. warstwy", C.adh, 2, ""],
    travel_acceleration: ["Przyspieszenie przejazdów", C.a, 1, "Wysokie przy wysokich, wąskich modelach może je przewracać."],
    default_jerk: ["Jerk domyślny", C.a, 1, ""],
    outer_wall_jerk: ["Jerk ściany zewnętrznej", C.a, 1, ""],
    accel_to_decel_enable: ["Accel-to-decel", C.a, 1, ""],

    // --- Podpory
    enable_support: ["Podpory włączone", C.sup, 3, "Brak podpór przy nawisach > ~45° to częsta przyczyna porażki."],
    support_type: ["Typ podpór", C.sup, 2, "normal / tree, auto / manual."],
    support_style: ["Styl podpór", C.sup, 1, ""],
    support_threshold_angle: ["Kąt progowy podpór", C.sup, 3, "Wyższy kąt = podpory także pod łagodniejszymi nawisami."],
    support_top_z_distance: ["Odstęp Z podpory od góry", C.sup, 3, "Mały = lepsza powierzchnia pod podporą, ale trudno oderwać; duży = opadający spód."],
    support_bottom_z_distance: ["Odstęp Z podpory od dołu", C.sup, 1, ""],
    support_object_xy_distance: ["Odstęp XY podpory od modelu", C.sup, 2, ""],
    support_on_build_plate_only: ["Podpory tylko od stołu", C.sup, 2, ""],
    support_interface_top_layers: ["Warstwy interfejsu (góra)", C.sup, 2, ""],
    support_interface_bottom_layers: ["Warstwy interfejsu (dół)", C.sup, 1, ""],
    support_interface_spacing: ["Odstęp linii interfejsu", C.sup, 2, ""],
    support_interface_pattern: ["Wzór interfejsu", C.sup, 1, ""],
    support_base_pattern: ["Wzór podpory", C.sup, 1, ""],
    support_base_pattern_spacing: ["Odstęp linii podpory", C.sup, 1, ""],
    support_filament: ["Filament podpór", C.sup, 1, ""],
    support_interface_filament: ["Filament interfejsu podpór", C.sup, 2, ""],
    support_critical_regions_only: ["Podpory tylko krytyczne", C.sup, 2, ""],
    support_remove_small_overhang: ["Pomiń małe nawisy", C.sup, 1, ""],
    tree_support_branch_angle: ["Kąt gałęzi (tree)", C.sup, 1, ""],
    tree_support_branch_diameter: ["Średnica gałęzi (tree)", C.sup, 1, ""],
    tree_support_wall_count: ["Ściany gałęzi (tree)", C.sup, 1, ""],
    raft_layers: ["Warstwy raftu", C.sup, 2, ""],

    // --- Przyczepność
    initial_layer_print_height: ["Wysokość 1. warstwy", C.adh, 3, "Zbyt cienka 1. warstwa jest bardzo czuła na nierówność stołu."],
    initial_layer_line_width: ["Szerokość linii 1. warstwy", C.adh, 2, "Szersza = lepsza przyczepność."],
    brim_type: ["Typ brimu", C.adh, 3, "Brak brimu przy małej powierzchni styku / ABS/ASA = odklejanie i warping."],
    brim_width: ["Szerokość brimu", C.adh, 2, ""],
    brim_object_gap: ["Odstęp brimu od modelu", C.adh, 2, ""],
    skirt_loops: ["Pętle skirtu", C.adh, 1, ""],
    skirt_distance: ["Odstęp skirtu", C.adh, 1, ""],
    bed_temp_effective: ["Temp. stołu – faktyczna (wg typu płyty)", C.adh, 3, "Wyliczona z typu płyty. Za niska = odklejanie, za wysoka (PLA) = stopa słonia/zmiękczenie."],
    bed_temp_initial_layer_effective: ["Temp. stołu 1. warstwa – faktyczna", C.adh, 3, ""],
    curr_bed_type: ["Typ płyty", C.adh, 3, "Inna płyta = inna temperatura stołu i przyczepność."],
    first_layer_print_sequence: ["Kolejność filamentów 1. warstwy", C.adh, 1, ""],

    // --- Filament
    filament_type: ["Typ filamentu", C.fil, 3, ""],
    filament_settings_id: ["Profil filamentu", C.fil, 2, ""],
    filament_vendor: ["Producent filamentu", C.fil, 1, ""],
    nozzle_temperature: ["Temperatura dyszy", C.fil, 3, "Za niska = słaba adhezja warstw, za wysoka = stringi i opadające nawisy."],
    nozzle_temperature_initial_layer: ["Temperatura dyszy 1. warstwy", C.fil, 2, ""],
    hot_plate_temp: ["Temp. stołu (Smooth/High Temp PEI)", C.adh, 3, "Wpływa na przyczepność i warping."],
    hot_plate_temp_initial_layer: ["Temp. stołu 1. warstwa (Smooth PEI)", C.adh, 3, ""],
    textured_plate_temp: ["Temp. stołu (Textured PEI)", C.adh, 3, ""],
    textured_plate_temp_initial_layer: ["Temp. stołu 1. warstwa (Textured PEI)", C.adh, 3, ""],
    cool_plate_temp: ["Temp. stołu (Cool Plate)", C.adh, 2, ""],
    cool_plate_temp_initial_layer: ["Temp. stołu 1. warstwa (Cool Plate)", C.adh, 2, ""],
    eng_plate_temp: ["Temp. stołu (Engineering)", C.adh, 2, ""],
    eng_plate_temp_initial_layer: ["Temp. stołu 1. warstwa (Engineering)", C.adh, 2, ""],
    filament_flow_ratio: ["Współczynnik przepływu", C.fil, 3, "Za niski = dziury/słabe ścianki, za wysoki = nadmiar, bąble, zgrubienia."],
    filament_max_volumetric_speed: ["Maks. przepływ objętościowy", C.fil, 3, "Za wysoki dla danego filamentu = niedoekstruzja przy szybkich ruchach."],
    pressure_advance: ["Pressure advance (K)", C.fil, 2, "Wpływa na narożniki i początek/koniec linii."],
    enable_pressure_advance: ["Własne pressure advance", C.fil, 1, ""],
    filament_retraction_length: ["Retrakcja (filament)", C.ret, 2, ""],
    filament_retraction_speed: ["Prędkość retrakcji (filament)", C.ret, 1, ""],
    filament_density: ["Gęstość filamentu", C.fil, 0, ""],
    filament_cost: ["Cena filamentu", C.fil, 0, ""],
    filament_diameter: ["Średnica filamentu", C.fil, 2, ""],
    filament_shrink: ["Skurcz filamentu", C.fil, 1, ""],
    chamber_temperatures: ["Temperatura komory", C.fil, 2, ""],

    // --- Chłodzenie
    fan_min_speed: ["Wentylator – min.", C.cool, 2, ""],
    fan_max_speed: ["Wentylator – maks.", C.cool, 2, ""],
    close_fan_the_first_x_layers: ["Bez wentylatora przez N pierwszych warstw", C.cool, 2, ""],
    full_fan_speed_layer: ["Pełny wentylator od warstwy", C.cool, 1, ""],
    overhang_fan_speed: ["Wentylator na nawisach", C.cool, 2, "Mniej chłodzenia = gorsze nawisy i mosty."],
    overhang_fan_threshold: ["Próg nawisu dla wentylatora", C.cool, 1, ""],
    enable_overhang_bridge_fan: ["Wentylator na nawisach/mostach", C.cool, 2, ""],
    slow_down_for_layer_cooling: ["Zwalnianie dla chłodzenia warstwy", C.cool, 3, "Wyłączone = małe warstwy (czubki) się topią i deformują."],
    slow_down_layer_time: ["Min. czas warstwy", C.cool, 3, "Krótszy czas = małe modele/czubki nie zdążą ostygnąć."],
    slow_down_min_speed: ["Min. prędkość przy zwalnianiu", C.cool, 1, ""],
    fan_cooling_layer_time: ["Czas warstwy dla pełnego chłodzenia", C.cool, 1, ""],
    additional_cooling_fan_speed: ["Wentylator pomocniczy (aux)", C.cool, 2, "Dla PETG/ABS zbyt mocny = słaba adhezja warstw i warping."],
    reduce_fan_stop_start_freq: ["Ogranicz włączanie/wyłączanie wentylatora", C.cool, 1, ""],
    during_print_exhaust_fan_speed: ["Wentylator wyciągowy podczas druku", C.cool, 1, ""],

    // --- Retrakcja / przejazdy
    retraction_length: ["Długość retrakcji", C.ret, 2, "Za krótka = stringi, za długa = zatkania/niedoekstruzja po przejeździe."],
    retraction_speed: ["Prędkość retrakcji", C.ret, 1, ""],
    deretraction_speed: ["Prędkość deretrakcji", C.ret, 1, ""],
    retraction_minimum_travel: ["Min. przejazd dla retrakcji", C.ret, 1, ""],
    retract_when_changing_layer: ["Retrakcja przy zmianie warstwy", C.ret, 1, ""],
    z_hop: ["Z-hop", C.ret, 2, "Chroni przed zahaczaniem dyszą o model (np. przy zawijających się nawisach)."],
    z_hop_types: ["Rodzaj Z-hop", C.ret, 1, ""],
    wipe: ["Wipe", C.ret, 1, ""],
    wipe_distance: ["Dystans wipe", C.ret, 1, ""],

    // --- Drukarka
    printer_model: ["Model drukarki", C.pr, 2, ""],
    printer_settings_id: ["Profil drukarki", C.pr, 2, ""],
    nozzle_diameter: ["Średnica dyszy", C.pr, 3, ""],
    nozzle_type: ["Typ dyszy", C.pr, 1, ""],
    print_settings_id: ["Profil procesu", C.oth, 2, ""],

    // --- Inne
    print_sequence: ["Kolejność druku (warstwami / obiektami)", C.oth, 2, ""],
    spiral_mode: ["Tryb wazy (spiral)", C.oth, 3, ""],
    enable_prime_tower: ["Wieża czyszcząca", C.oth, 1, ""],
    prime_tower_width: ["Szerokość wieży czyszczącej", C.oth, 1, ""],
    timelapse_type: ["Timelapse", C.oth, 1, ""],
    extruder: ["Slot filamentu (extruder)", C.fil, 2, ""],
    wall_filament: ["Filament ścian", C.fil, 1, ""],
    sparse_infill_filament: ["Filament wypełnienia", C.fil, 1, ""],
    solid_infill_filament: ["Filament pełnego wypełnienia", C.fil, 1, ""],
  };

  // Klucze specyficzne dla filamentu — w pliku są tablicą (jedna wartość na slot AMS).
  const FILAMENT_KEY = /^(filament_|nozzle_temperature|(hot|cool|eng|textured|textured_cool|supertack)_plate_temp|fan_(min|max)_speed|fan_cooling_layer_time|slow_down|close_fan|full_fan|overhang_fan|reduce_fan|additional_cooling|enable_overhang_bridge_fan|temperature_vitrification|pressure_advance$|enable_pressure_advance|chamber_temperatures|activate_air_filtration|during_print_exhaust|complete_print_exhaust|required_nozzle_HRC|default_filament_colour|compatible_prints|compatible_printers_condition|temperature$|first_layer_temperature|bed_temperature|first_layer_bed_temperature|min_fan_speed|max_fan_speed|bridge_fan_speed|disable_fan_first_layers|extrusion_multiplier|cooling$)/;

  const RULES = [
    [/gcode|_template$|^post_process|^notes$|^inherits|^version$|^from$|^name$|^upward_compatible|^compatible_|^different_settings|^print_compatible|^thumbnails|^host_type|^print_host|^printhost|^bbl_|^machine_start|^machine_end|^setting_id|^filament_ids|^filament_colour|^default_filament_colour|^extruder_colour|^bed_custom|^bed_exclude|^printable_area|^printable_height|^head_wrap|^scan_|^wipe_tower_x|^wipe_tower_y|^wipe_tower_rotation|^is_infill_first|^filament_notes|^process_notes|^printer_notes|^flush_volumes|^flush_multiplier|^filament_cost|^filament_density|^filament_settings_id|^filament_vendor$/i, C.meta, 0],
    [/support|raft/, C.sup, 1],
    [/brim|skirt|initial_layer|first_layer|bed_type|plate_temp|elefant/, C.adh, 1],
    [/accel|jerk/, C.a, 1],
    [/speed/, C.v, 1],
    [/fan|cooling|slow_down/, C.cool, 1],
    [/retract|wipe|z_hop|travel/, C.ret, 1],
    [/^filament_|nozzle_temp|pressure_advance/, C.fil, 1],
    [/infill|shell|wall_loops/, C.s, 1],
    [/^machine_|^printer_|^nozzle|^extruder|^bed_|^gcode_flavor|^auxiliary/, C.pr, 1],
    [/ironing|seam|line_width|wall|bridge|overhang|resolution|compensation|layer_height|fuzzy/, C.q, 1],
  ];

  const humanize = (k) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

  function info(key) {
    const m = M[key];
    if (m) return { key, label: m[0], cat: m[1], weight: m[2], hint: m[3], known: true };
    for (const [re, cat, w] of RULES) if (re.test(key)) return { key, label: humanize(key), cat, weight: w, hint: "", known: false };
    return { key, label: humanize(key), cat: C.oth, weight: 1, hint: "", known: false };
  }

  return { info, isFilamentKey: (k) => FILAMENT_KEY.test(k), CATEGORIES: Object.values(C) };
})();
