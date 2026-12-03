/* Setting descriptions: [category, weight 0–3, PL label, EN label, PL hint, EN hint].
 * Weight: 3 = often decides whether a print succeeds, 2 = noticeable, 1 = minor,
 * 0 = metadata / G-code (hidden by default). Unknown keys get a category from RULES and weight 1. */
"use strict";
const SettingsMeta = (() => {
  const M = {
    // --- Quality
    layer_height: ["q", 3, "Wysokość warstwy", "Layer height", "Wyższa = szybciej, ale widoczne schodki na łukach i gorsze nawisy.", "Higher = faster, but visible stair-stepping on curves and worse overhangs."],
    line_width: ["q", 2, "Szerokość linii (domyślna)", "Line width (default)", "Szersze linie = mocniej, ale mniej detali.", "Wider lines = stronger, but less detail."],
    outer_wall_line_width: ["q", 2, "Szerokość linii – ściana zewnętrzna", "Line width – outer wall", "Wpływa na wygląd powierzchni i wymiary.", "Affects surface look and dimensions."],
    inner_wall_line_width: ["q", 1, "Szerokość linii – ściany wewnętrzne", "Line width – inner walls", "", ""],
    top_surface_line_width: ["q", 1, "Szerokość linii – górna powierzchnia", "Line width – top surface", "", ""],
    sparse_infill_line_width: ["q", 1, "Szerokość linii – wypełnienie", "Line width – sparse infill", "", ""],
    internal_solid_infill_line_width: ["q", 1, "Szerokość linii – pełne wypełnienie", "Line width – internal solid infill", "", ""],
    seam_position: ["q", 2, "Pozycja szwu", "Seam position", "Wpływa na widoczność szwu (aligned/back/nearest/random).", "Affects how visible the seam is (aligned/back/nearest/random)."],
    seam_gap: ["q", 1, "Przerwa szwu", "Seam gap", "Zbyt duża = dziura na szwie, zbyt mała = guzek.", "Too large = gap at the seam, too small = a blob."],
    seam_slope_type: ["q", 1, "Szew skośny (scarf)", "Scarf seam", "", ""],
    wall_generator: ["q", 2, "Generator ścian", "Wall generator", "Arachne lepiej radzi sobie z cienkimi elementami, Classic bywa równiejszy na prostych ścianach.", "Arachne handles thin features better; Classic is often cleaner on straight walls."],
    wall_sequence: ["q", 2, "Kolejność ścian", "Wall order", "Zewnętrzna najpierw = lepsza dokładność wymiarowa, gorsze nawisy.", "Outer wall first = better dimensional accuracy, worse overhangs."],
    wall_infill_order: ["q", 2, "Kolejność ścian / wypełnienia", "Wall / infill order", "", ""],
    precise_outer_wall: ["q", 1, "Precyzyjna ściana zewnętrzna", "Precise outer wall", "", ""],
    detect_overhang_wall: ["q", 2, "Wykrywanie nawisów ścian", "Detect overhang walls", "", ""],
    enable_overhang_speed: ["q", 3, "Zwalnianie na nawisach", "Slow down on overhangs", "Wyłączone = nawisy często się zawijają i opadają.", "Off = overhangs often curl up and droop."],
    overhang_1_4_speed: ["v", 2, "Prędkość nawisu 10–25%", "Overhang speed 10–25%", "", ""],
    overhang_2_4_speed: ["v", 2, "Prędkość nawisu 25–50%", "Overhang speed 25–50%", "", ""],
    overhang_3_4_speed: ["v", 2, "Prędkość nawisu 50–75%", "Overhang speed 50–75%", "", ""],
    overhang_4_4_speed: ["v", 2, "Prędkość nawisu 75–100%", "Overhang speed 75–100%", "", ""],
    bridge_flow: ["q", 2, "Przepływ mostów", "Bridge flow", "Za wysoki = mosty opadają, za niski = się rwą.", "Too high = bridges sag, too low = they break."],
    thick_bridges: ["q", 2, "Grube mosty", "Thick bridges", "", ""],
    bridge_speed: ["v", 2, "Prędkość mostów", "Bridge speed", "Zbyt szybkie mosty opadają.", "Bridges printed too fast sag."],
    internal_bridge_speed: ["v", 1, "Prędkość mostów wewnętrznych", "Internal bridge speed", "", ""],
    bridge_angle: ["q", 1, "Kąt mostu", "Bridge angle", "", ""],
    ironing_type: ["q", 2, "Prasowanie", "Ironing", "Gładsza góra, dłuższy wydruk.", "Smoother top, longer print."],
    ironing_flow: ["q", 1, "Przepływ prasowania", "Ironing flow", "", ""],
    ironing_spacing: ["q", 1, "Odstęp prasowania", "Ironing spacing", "", ""],
    ironing_speed: ["q", 1, "Prędkość prasowania", "Ironing speed", "", ""],
    top_surface_pattern: ["q", 1, "Wzór górnej powierzchni", "Top surface pattern", "", ""],
    bottom_surface_pattern: ["q", 1, "Wzór dolnej powierzchni", "Bottom surface pattern", "", ""],
    only_one_wall_top: ["q", 1, "Tylko jedna ściana na górze", "Only one wall on top", "", ""],
    only_one_wall_first_layer: ["q", 1, "Tylko jedna ściana na 1. warstwie", "Only one wall on first layer", "", ""],
    resolution: ["q", 1, "Rozdzielczość", "Resolution", "", ""],
    enable_arc_fitting: ["q", 1, "Dopasowanie łuków (G2/G3)", "Arc fitting (G2/G3)", "", ""],
    xy_hole_compensation: ["q", 2, "Kompensacja otworów XY", "XY hole compensation", "Wpływa na pasowanie otworów.", "Affects how holes fit."],
    xy_contour_compensation: ["q", 2, "Kompensacja konturu XY", "XY contour compensation", "Wpływa na wymiary zewnętrzne.", "Affects outer dimensions."],
    elefant_foot_compensation: ["adh", 2, "Kompensacja stopy słonia", "Elephant foot compensation", "", ""],
    fuzzy_skin: ["q", 1, "Fuzzy skin", "Fuzzy skin", "", ""],
    reduce_crossing_wall: ["ret", 1, "Unikaj przejazdów przez ściany", "Avoid crossing walls", "Mniej śladów/stringów na powierzchni.", "Fewer marks/strings on the surface."],
    max_travel_detour_distance: ["ret", 1, "Maks. objazd przejazdu", "Max travel detour", "", ""],
    slicing_mode: ["q", 1, "Tryb cięcia", "Slicing mode", "", ""],
    small_perimeter_speed: ["v", 2, "Prędkość małych obwodów", "Small perimeter speed", "", ""],
    small_perimeter_threshold: ["v", 1, "Próg małych obwodów", "Small perimeter threshold", "", ""],

    // --- Strength
    wall_loops: ["s", 3, "Liczba ścian", "Wall loops", "Więcej ścian = sztywniej i lepsza górna powierzchnia, ale dłużej.", "More walls = stiffer and a better top surface, but slower."],
    top_shell_layers: ["s", 3, "Warstwy górne", "Top shell layers", "Za mało = pillowing / dziury w górnej powierzchni.", "Too few = pillowing / holes in the top surface."],
    top_shell_thickness: ["s", 2, "Grubość górnej powłoki", "Top shell thickness", "", ""],
    bottom_shell_layers: ["s", 2, "Warstwy dolne", "Bottom shell layers", "", ""],
    bottom_shell_thickness: ["s", 1, "Grubość dolnej powłoki", "Bottom shell thickness", "", ""],
    sparse_infill_density: ["s", 3, "Gęstość wypełnienia", "Sparse infill density", "Niska gęstość może dać zapadanie się górnych warstw.", "Low density can make top layers sag."],
    sparse_infill_pattern: ["s", 2, "Wzór wypełnienia", "Sparse infill pattern", "Grid/cubic mogą powodować kolizje dyszy przy szybkim druku; gyroid jest spokojniejszy.", "Grid/cubic can cause nozzle collisions at high speed; gyroid is gentler."],
    internal_solid_infill_pattern: ["s", 1, "Wzór pełnego wypełnienia", "Internal solid infill pattern", "", ""],
    infill_wall_overlap: ["s", 1, "Nakładanie wypełnienia na ściany", "Infill/wall overlap", "", ""],
    infill_direction: ["s", 1, "Kierunek wypełnienia", "Infill direction", "", ""],
    infill_combination: ["s", 1, "Łączenie warstw wypełnienia", "Infill combination", "", ""],
    minimum_sparse_infill_area: ["s", 1, "Min. obszar wypełnienia rzadkiego", "Minimum sparse infill area", "", ""],
    ensure_vertical_shell_thickness: ["s", 1, "Zapewnij grubość pionowej powłoki", "Ensure vertical shell thickness", "", ""],
    detect_thin_wall: ["s", 1, "Wykrywanie cienkich ścian", "Detect thin walls", "", ""],

    // --- Speed
    outer_wall_speed: ["v", 3, "Prędkość ściany zewnętrznej", "Outer wall speed", "Wyższa = gorsza powierzchnia, ringing, gorsze nawisy.", "Higher = worse surface, ringing, worse overhangs."],
    inner_wall_speed: ["v", 2, "Prędkość ścian wewnętrznych", "Inner wall speed", "", ""],
    sparse_infill_speed: ["v", 2, "Prędkość wypełnienia", "Sparse infill speed", "Bardzo szybkie wypełnienie może przekraczać maks. przepływ filamentu.", "Very fast infill can exceed the filament's max flow."],
    internal_solid_infill_speed: ["v", 2, "Prędkość pełnego wypełnienia", "Internal solid infill speed", "", ""],
    top_surface_speed: ["v", 2, "Prędkość górnej powierzchni", "Top surface speed", "", ""],
    gap_infill_speed: ["v", 1, "Prędkość wypełniania szczelin", "Gap infill speed", "", ""],
    initial_layer_speed: ["adh", 3, "Prędkość 1. warstwy", "First layer speed", "Za szybka 1. warstwa = słaba przyczepność, odklejanie.", "First layer too fast = poor adhesion, parts coming loose."],
    initial_layer_infill_speed: ["adh", 2, "Prędkość wypełnienia 1. warstwy", "First layer infill speed", "", ""],
    travel_speed: ["v", 1, "Prędkość przejazdów", "Travel speed", "", ""],
    support_speed: ["v", 1, "Prędkość podpór", "Support speed", "", ""],
    support_interface_speed: ["v", 1, "Prędkość interfejsu podpór", "Support interface speed", "", ""],

    // --- Acceleration
    default_acceleration: ["a", 2, "Przyspieszenie domyślne", "Default acceleration", "Wysokie = ringing/ghosting, przesunięcia warstw na wysokich modelach.", "High = ringing/ghosting, layer shifts on tall models."],
    outer_wall_acceleration: ["a", 3, "Przyspieszenie ściany zewnętrznej", "Outer wall acceleration", "Wysokie = ringing na powierzchni.", "High = ringing on the surface."],
    inner_wall_acceleration: ["a", 1, "Przyspieszenie ścian wewnętrznych", "Inner wall acceleration", "", ""],
    top_surface_acceleration: ["a", 1, "Przyspieszenie górnej powierzchni", "Top surface acceleration", "", ""],
    sparse_infill_acceleration: ["a", 1, "Przyspieszenie wypełnienia", "Sparse infill acceleration", "", ""],
    initial_layer_acceleration: ["adh", 2, "Przyspieszenie 1. warstwy", "First layer acceleration", "", ""],
    travel_acceleration: ["a", 1, "Przyspieszenie przejazdów", "Travel acceleration", "Wysokie przy wysokich, wąskich modelach może je przewracać.", "High values can knock over tall, narrow models."],
    default_jerk: ["a", 1, "Jerk domyślny", "Default jerk", "", ""],
    outer_wall_jerk: ["a", 1, "Jerk ściany zewnętrznej", "Outer wall jerk", "", ""],
    accel_to_decel_enable: ["a", 1, "Accel-to-decel", "Accel-to-decel", "", ""],

    // --- Supports
    enable_support: ["sup", 3, "Podpory włączone", "Supports enabled", "Brak podpór przy nawisach > ~45° to częsta przyczyna porażki.", "No supports under overhangs steeper than ~45° is a common cause of failure."],
    support_type: ["sup", 2, "Typ podpór", "Support type", "normal / tree, auto / manual.", "normal / tree, auto / manual."],
    support_style: ["sup", 1, "Styl podpór", "Support style", "", ""],
    support_threshold_angle: ["sup", 3, "Kąt progowy podpór", "Support threshold angle", "Wyższy kąt = podpory także pod łagodniejszymi nawisami.", "Higher angle = supports also under gentler overhangs."],
    support_top_z_distance: ["sup", 3, "Odstęp Z podpory od góry", "Support top Z distance", "Mały = lepsza powierzchnia pod podporą, ale trudno oderwać; duży = opadający spód.", "Small = better surface above supports but hard to remove; large = drooping underside."],
    support_bottom_z_distance: ["sup", 1, "Odstęp Z podpory od dołu", "Support bottom Z distance", "", ""],
    support_object_xy_distance: ["sup", 2, "Odstęp XY podpory od modelu", "Support/object XY distance", "", ""],
    support_on_build_plate_only: ["sup", 2, "Podpory tylko od stołu", "Supports on build plate only", "", ""],
    support_interface_top_layers: ["sup", 2, "Warstwy interfejsu (góra)", "Top interface layers", "", ""],
    support_interface_bottom_layers: ["sup", 1, "Warstwy interfejsu (dół)", "Bottom interface layers", "", ""],
    support_interface_spacing: ["sup", 2, "Odstęp linii interfejsu", "Interface line spacing", "", ""],
    support_interface_pattern: ["sup", 1, "Wzór interfejsu", "Interface pattern", "", ""],
    support_base_pattern: ["sup", 1, "Wzór podpory", "Support base pattern", "", ""],
    support_base_pattern_spacing: ["sup", 1, "Odstęp linii podpory", "Support base line spacing", "", ""],
    support_filament: ["sup", 1, "Filament podpór", "Support filament", "", ""],
    support_interface_filament: ["sup", 2, "Filament interfejsu podpór", "Support interface filament", "", ""],
    support_critical_regions_only: ["sup", 2, "Podpory tylko krytyczne", "Critical regions only", "", ""],
    support_remove_small_overhang: ["sup", 1, "Pomiń małe nawisy", "Ignore small overhangs", "", ""],
    tree_support_branch_angle: ["sup", 1, "Kąt gałęzi (tree)", "Tree branch angle", "", ""],
    tree_support_branch_diameter: ["sup", 1, "Średnica gałęzi (tree)", "Tree branch diameter", "", ""],
    tree_support_wall_count: ["sup", 1, "Ściany gałęzi (tree)", "Tree support walls", "", ""],
    raft_layers: ["sup", 2, "Warstwy raftu", "Raft layers", "", ""],

    // --- Adhesion
    initial_layer_print_height: ["adh", 3, "Wysokość 1. warstwy", "First layer height", "Zbyt cienka 1. warstwa jest bardzo czuła na nierówność stołu.", "A very thin first layer is very sensitive to an uneven bed."],
    initial_layer_line_width: ["adh", 2, "Szerokość linii 1. warstwy", "First layer line width", "Szersza = lepsza przyczepność.", "Wider = better adhesion."],
    brim_type: ["adh", 3, "Typ brimu", "Brim type", "Brak brimu przy małej powierzchni styku / ABS/ASA = odklejanie i warping.", "No brim with a small contact area or ABS/ASA = lifting and warping."],
    brim_width: ["adh", 2, "Szerokość brimu", "Brim width", "", ""],
    brim_object_gap: ["adh", 2, "Odstęp brimu od modelu", "Brim/object gap", "", ""],
    skirt_loops: ["adh", 1, "Pętle skirtu", "Skirt loops", "", ""],
    skirt_distance: ["adh", 1, "Odstęp skirtu", "Skirt distance", "", ""],
    bed_temp_effective: ["adh", 3, "Temp. stołu – faktyczna (wg typu płyty)", "Bed temperature – effective (for plate type)", "Wyliczona z typu płyty. Za niska = odklejanie, za wysoka (PLA) = stopa słonia/zmiękczenie.", "Derived from the plate type. Too low = lifting, too high (PLA) = elephant foot / softening."],
    bed_temp_initial_layer_effective: ["adh", 3, "Temp. stołu 1. warstwa – faktyczna", "Bed temperature first layer – effective", "", ""],
    curr_bed_type: ["adh", 3, "Typ płyty", "Plate type", "Inna płyta = inna temperatura stołu i przyczepność.", "Different plate = different bed temperature and adhesion."],
    first_layer_print_sequence: ["adh", 1, "Kolejność filamentów 1. warstwy", "First layer filament sequence", "", ""],

    // --- Filament
    filament_type: ["fil", 3, "Typ filamentu", "Filament type", "", ""],
    filament_settings_id: ["fil", 2, "Profil filamentu", "Filament profile", "", ""],
    filament_vendor: ["fil", 1, "Producent filamentu", "Filament vendor", "", ""],
    nozzle_temperature: ["fil", 3, "Temperatura dyszy", "Nozzle temperature", "Za niska = słaba adhezja warstw, za wysoka = stringi i opadające nawisy.", "Too low = weak layer bonding, too high = stringing and drooping overhangs."],
    nozzle_temperature_initial_layer: ["fil", 2, "Temperatura dyszy 1. warstwy", "Nozzle temperature – first layer", "", ""],
    hot_plate_temp: ["adh", 1, "Temp. stołu (Smooth/High Temp PEI)", "Bed temp (Smooth/High Temp PEI)", "Wpływa na przyczepność i warping.", "Affects adhesion and warping."],
    hot_plate_temp_initial_layer: ["adh", 1, "Temp. stołu 1. warstwa (Smooth PEI)", "Bed temp first layer (Smooth PEI)", "", ""],
    textured_plate_temp: ["adh", 1, "Temp. stołu (Textured PEI)", "Bed temp (Textured PEI)", "", ""],
    textured_plate_temp_initial_layer: ["adh", 1, "Temp. stołu 1. warstwa (Textured PEI)", "Bed temp first layer (Textured PEI)", "", ""],
    cool_plate_temp: ["adh", 1, "Temp. stołu (Cool Plate)", "Bed temp (Cool Plate)", "", ""],
    cool_plate_temp_initial_layer: ["adh", 1, "Temp. stołu 1. warstwa (Cool Plate)", "Bed temp first layer (Cool Plate)", "", ""],
    eng_plate_temp: ["adh", 1, "Temp. stołu (Engineering)", "Bed temp (Engineering)", "", ""],
    eng_plate_temp_initial_layer: ["adh", 1, "Temp. stołu 1. warstwa (Engineering)", "Bed temp first layer (Engineering)", "", ""],
    filament_flow_ratio: ["fil", 3, "Współczynnik przepływu", "Flow ratio", "Za niski = dziury/słabe ścianki, za wysoki = nadmiar, bąble, zgrubienia.", "Too low = gaps/weak walls, too high = over-extrusion, blobs, bulges."],
    filament_max_volumetric_speed: ["fil", 3, "Maks. przepływ objętościowy", "Max volumetric speed", "Za wysoki dla danego filamentu = niedoekstruzja przy szybkich ruchach.", "Too high for the filament = under-extrusion on fast moves."],
    pressure_advance: ["fil", 2, "Pressure advance (K)", "Pressure advance (K)", "Wpływa na narożniki i początek/koniec linii.", "Affects corners and line starts/ends."],
    enable_pressure_advance: ["fil", 1, "Własne pressure advance", "Custom pressure advance", "", ""],
    filament_retraction_length: ["ret", 2, "Retrakcja (filament)", "Retraction length (filament)", "", ""],
    filament_retraction_speed: ["ret", 1, "Prędkość retrakcji (filament)", "Retraction speed (filament)", "", ""],
    filament_density: ["fil", 0, "Gęstość filamentu", "Filament density", "", ""],
    filament_cost: ["fil", 0, "Cena filamentu", "Filament cost", "", ""],
    filament_diameter: ["fil", 2, "Średnica filamentu", "Filament diameter", "", ""],
    filament_shrink: ["fil", 1, "Skurcz filamentu", "Filament shrinkage", "", ""],
    chamber_temperatures: ["fil", 2, "Temperatura komory", "Chamber temperature", "", ""],

    // --- Cooling
    fan_min_speed: ["cool", 2, "Wentylator – min.", "Fan – min speed", "", ""],
    fan_max_speed: ["cool", 2, "Wentylator – maks.", "Fan – max speed", "", ""],
    close_fan_the_first_x_layers: ["cool", 2, "Bez wentylatora przez N pierwszych warstw", "No cooling for the first N layers", "", ""],
    full_fan_speed_layer: ["cool", 1, "Pełny wentylator od warstwy", "Full fan speed at layer", "", ""],
    overhang_fan_speed: ["cool", 2, "Wentylator na nawisach", "Overhang fan speed", "Mniej chłodzenia = gorsze nawisy i mosty.", "Less cooling = worse overhangs and bridges."],
    overhang_fan_threshold: ["cool", 1, "Próg nawisu dla wentylatora", "Overhang fan threshold", "", ""],
    enable_overhang_bridge_fan: ["cool", 2, "Wentylator na nawisach/mostach", "Overhang/bridge fan", "", ""],
    slow_down_for_layer_cooling: ["cool", 3, "Zwalnianie dla chłodzenia warstwy", "Slow down for layer cooling", "Wyłączone = małe warstwy (czubki) się topią i deformują.", "Off = small layers (tips) melt and deform."],
    slow_down_layer_time: ["cool", 3, "Min. czas warstwy", "Minimum layer time", "Krótszy czas = małe modele/czubki nie zdążą ostygnąć.", "Shorter = small models/tips don't have time to cool."],
    slow_down_min_speed: ["cool", 1, "Min. prędkość przy zwalnianiu", "Minimum print speed when slowing down", "", ""],
    fan_cooling_layer_time: ["cool", 1, "Czas warstwy dla pełnego chłodzenia", "Layer time for full cooling", "", ""],
    additional_cooling_fan_speed: ["cool", 2, "Wentylator pomocniczy (aux)", "Auxiliary fan speed", "Dla PETG/ABS zbyt mocny = słaba adhezja warstw i warping.", "Too strong for PETG/ABS = weak layer bonding and warping."],
    reduce_fan_stop_start_freq: ["cool", 1, "Ogranicz włączanie/wyłączanie wentylatora", "Reduce fan stop/start frequency", "", ""],
    during_print_exhaust_fan_speed: ["cool", 1, "Wentylator wyciągowy podczas druku", "Exhaust fan during print", "", ""],

    // --- Retraction / travel
    retraction_length: ["ret", 2, "Długość retrakcji", "Retraction length", "Za krótka = stringi, za długa = zatkania/niedoekstruzja po przejeździe.", "Too short = stringing, too long = clogs/under-extrusion after travel."],
    retraction_speed: ["ret", 1, "Prędkość retrakcji", "Retraction speed", "", ""],
    deretraction_speed: ["ret", 1, "Prędkość deretrakcji", "Deretraction speed", "", ""],
    retraction_minimum_travel: ["ret", 1, "Min. przejazd dla retrakcji", "Minimum travel for retraction", "", ""],
    retract_when_changing_layer: ["ret", 1, "Retrakcja przy zmianie warstwy", "Retract on layer change", "", ""],
    z_hop: ["ret", 2, "Z-hop", "Z hop", "Chroni przed zahaczaniem dyszą o model (np. przy zawijających się nawisach).", "Keeps the nozzle from hitting the model (e.g. curled overhangs)."],
    z_hop_types: ["ret", 1, "Rodzaj Z-hop", "Z hop type", "", ""],
    wipe: ["ret", 1, "Wipe", "Wipe", "", ""],
    wipe_distance: ["ret", 1, "Dystans wipe", "Wipe distance", "", ""],

    // --- Printer
    printer_model: ["pr", 2, "Model drukarki", "Printer model", "", ""],
    printer_settings_id: ["pr", 2, "Profil drukarki", "Printer profile", "", ""],
    nozzle_diameter: ["pr", 3, "Średnica dyszy", "Nozzle diameter", "", ""],
    nozzle_type: ["pr", 1, "Typ dyszy", "Nozzle type", "", ""],
    print_settings_id: ["oth", 2, "Profil procesu", "Process profile", "", ""],

    // --- Calculated effective values (deps.js) — not settable, shown to compare what is really printed
    calc_outer_wall_speed: ["v", 3, "Prędkość ściany zewn. – faktyczna (limit przepływu)", "Outer wall speed – effective (flow limit)", "Ustawiona prędkość, ale nie więcej niż pozwala maks. przepływ filamentu przy tej warstwie i linii.", "Set speed, capped by the filament's max flow at this layer height and line width."],
    calc_inner_wall_speed: ["v", 2, "Prędkość ścian wewn. – faktyczna (limit przepływu)", "Inner wall speed – effective (flow limit)", "", ""],
    calc_sparse_infill_speed: ["v", 2, "Prędkość wypełnienia – faktyczna (limit przepływu)", "Sparse infill speed – effective (flow limit)", "", ""],
    calc_internal_solid_infill_speed: ["v", 2, "Prędkość pełnego wypełnienia – faktyczna (limit przepływu)", "Internal solid infill speed – effective (flow limit)", "", ""],
    calc_top_surface_speed: ["v", 2, "Prędkość górnej powierzchni – faktyczna (limit przepływu)", "Top surface speed – effective (flow limit)", "", ""],
    calc_gap_infill_speed: ["v", 1, "Prędkość szczelin – faktyczna (limit przepływu)", "Gap infill speed – effective (flow limit)", "", ""],
    calc_outer_wall_acceleration: ["a", 3, "Przyspieszenie ściany zewn. – faktyczne (limit maszyny)", "Outer wall acceleration – effective (machine limit)", "", ""],
    calc_top_shell_thickness: ["s", 3, "Grubość góry – faktyczna [mm]", "Top shell thickness – effective [mm]", "Większa z: warstwy × wysokość warstwy oraz minimalna grubość.", "The larger of: layers × layer height and the minimum thickness."],
    calc_bottom_shell_thickness: ["s", 2, "Grubość dołu – faktyczna [mm]", "Bottom shell thickness – effective [mm]", "", ""],
    calc_wall_thickness: ["s", 3, "Grubość ścian – faktyczna [mm]", "Wall thickness – effective [mm]", "Linia zewnętrzna + (liczba ścian − 1) × linia wewnętrzna.", "Outer line + (wall loops − 1) × inner line."],

    // --- Other
    print_sequence: ["oth", 2, "Kolejność druku (warstwami / obiektami)", "Print sequence (by layer / by object)", "", ""],
    spiral_mode: ["oth", 3, "Tryb wazy (spiral)", "Spiral vase mode", "", ""],
    enable_prime_tower: ["oth", 1, "Wieża czyszcząca", "Prime tower", "", ""],
    prime_tower_width: ["oth", 1, "Szerokość wieży czyszczącej", "Prime tower width", "", ""],
    timelapse_type: ["oth", 1, "Timelapse", "Timelapse", "", ""],
    extruder: ["fil", 2, "Slot filamentu (extruder)", "Filament slot (extruder)", "", ""],
    wall_filament: ["fil", 1, "Filament ścian", "Wall filament", "", ""],
    sparse_infill_filament: ["fil", 1, "Filament wypełnienia", "Sparse infill filament", "", ""],
    solid_infill_filament: ["fil", 1, "Filament pełnego wypełnienia", "Solid infill filament", "", ""],
  };

  // Category order = display order.
  const CATEGORIES = ["q", "s", "v", "a", "sup", "adh", "fil", "cool", "ret", "pr", "oth", "meta"];

  // Per-filament keys — stored as arrays in the file (one value per AMS slot).
  const FILAMENT_KEY = /^(filament_|nozzle_temperature|(hot|cool|eng|textured|textured_cool|supertack)_plate_temp|fan_(min|max)_speed|fan_cooling_layer_time|slow_down|close_fan|full_fan|overhang_fan|reduce_fan|additional_cooling|enable_overhang_bridge_fan|temperature_vitrification|pressure_advance$|enable_pressure_advance|chamber_temperatures|activate_air_filtration|during_print_exhaust|complete_print_exhaust|required_nozzle_HRC|default_filament_colour|compatible_prints|compatible_printers_condition|temperature$|first_layer_temperature|bed_temperature|first_layer_bed_temperature|min_fan_speed|max_fan_speed|bridge_fan_speed|disable_fan_first_layers|extrusion_multiplier|cooling$)/;

  const RULES = [
    [/gcode|_template$|^post_process|^notes$|^inherits|^version$|^from$|^name$|^upward_compatible|^compatible_|^different_settings|^print_compatible|^thumbnails|^host_type|^print_host|^printhost|^bbl_|^machine_start|^machine_end|^setting_id|^filament_ids|^filament_colour|^default_filament_colour|^extruder_colour|^bed_custom|^bed_exclude|^printable_area|^printable_height|^head_wrap|^scan_|^wipe_tower_x|^wipe_tower_y|^wipe_tower_rotation|^is_infill_first|^filament_notes|^process_notes|^printer_notes|^flush_volumes|^flush_multiplier|^filament_cost|^filament_density|^filament_settings_id|^filament_vendor$/i, "meta", 0],
    [/support|raft/, "sup", 1],
    [/brim|skirt|initial_layer|first_layer|bed_type|plate_temp|elefant/, "adh", 1],
    [/accel|jerk/, "a", 1],
    [/speed/, "v", 1],
    [/fan|cooling|slow_down/, "cool", 1],
    [/retract|wipe|z_hop|travel/, "ret", 1],
    [/^filament_|nozzle_temp|pressure_advance/, "fil", 1],
    [/infill|shell|wall_loops/, "s", 1],
    [/^machine_|^printer_|^nozzle|^extruder|^bed_|^gcode_flavor|^auxiliary/, "pr", 1],
    [/ironing|seam|line_width|wall|bridge|overhang|resolution|compensation|layer_height|fuzzy/, "q", 1],
  ];

  const humanize = (k) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  const cache = new Map();

  /** @returns {{key, label, cat, weight, hint, known}} in the given language ("pl" | "en"). */
  function info(key, lang = "pl") {
    const ck = lang + "|" + key;
    if (cache.has(ck)) return cache.get(ck);
    const m = M[key];
    const en = lang !== "pl";
    let r;
    if (m) r = { key, cat: m[0], weight: m[1], label: en ? m[3] : m[2], hint: en ? m[5] : m[4], known: true };
    else {
      r = { key, cat: "oth", weight: 1, label: humanize(key), hint: "", known: false };
      for (const [re, cat, w] of RULES) if (re.test(key)) { r.cat = cat; r.weight = w; break; }
    }
    cache.set(ck, r);
    return r;
  }

  /** Importance rating 0–100 for a difference: setting weight × size of the change. */
  // Settings where a few percent already matter (temperatures, flow) use a finer scale.
  const SENSITIVE = /temp|flow_ratio|pressure_advance|nozzle_diameter|layer_height|line_width|z_distance/;
  const WEIGHT_FACTOR = [0, 0.3, 0.6, 1];
  /** Importance rating 0–100 of a difference: setting weight × size of the change (saturating curve).
   *  Weight 3 can reach 100 ("high" ≥ 67), weight 2 tops out at 60, weight 1 at 30. */
  function rating(key, weight, delta, missing) {
    if (!weight) return 0;
    let mag; // 0..1
    if (missing) mag = 0.5;
    else if (!delta) mag = 0.7; // categorical change (no_brim → auto_brim, PLA → PETG)
    else if (delta.pct == null || !isFinite(delta.pct)) mag = 0.8; // change from 0
    else mag = 1 - Math.exp(-Math.abs(delta.pct) / (SENSITIVE.test(key) ? 10 : 40));
    return Math.round(WEIGHT_FACTOR[weight] * (0.3 + 0.7 * mag) * 100);
  }

  return { info, rating, isFilamentKey: (k) => FILAMENT_KEY.test(k), CATEGORIES };
})();
