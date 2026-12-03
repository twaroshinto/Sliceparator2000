/* Dependency map between slicer settings (Bambu Studio / Orca semantics).
 *  - GATES: a parent setting switches dependent settings off (e.g. supports disabled → support_* don't matter).
 *  - CAPS: the value actually printed is limited by other settings (volumetric flow, machine limits, min. thickness);
 *          addCalculated() writes calc_* "effective" values into an item's settings.
 *  - COUPLINGS: settings that act together and should be judged together.
 * Texts are bilingual: [pl, en]. */
"use strict";
const Deps = (() => {
  const num = (v) => { const n = parseFloat(String(v ?? "").split(",")[0]); return Number.isFinite(n) ? n : null; };
  const OFF = new Set(["0", "false", "none", "no", "no_brim", "no ironing", "nil", ""]);
  // A missing setting is never "off" (e.g. PrusaSlicer files have different keys).
  const isOff = (v) => v !== undefined && (OFF.has(String(v).trim().toLowerCase()) || num(v) === 0);
  const isOn = (v) => v !== undefined && !isOff(v);
  const lc = (v) => String(v ?? "").trim().toLowerCase();

  // Filament overrides of printer retraction settings ("nil" = not overridden)
  const RETRACT_KEYS = ["retraction_length", "retraction_speed", "deretraction_speed", "z_hop", "z_hop_types", "wipe",
    "wipe_distance", "retract_when_changing_layer", "retraction_minimum_travel", "retract_restart_extra", "retract_before_wipe"];
  const filOverride = (g, k) => { const v = g("filament_" + k); return v !== undefined && lc(v) !== "nil" && v !== "" ? v : undefined; };
  const effRetract = (g, k) => filOverride(g, k) ?? g(k);

  const PLATE_TEMP = /^(hot|cool|eng|textured|textured_cool|supertack)_plate_temp(_initial_layer)?$/;

  const GATES = [
    { id: "supports", parents: ["enable_support", "raft_layers"],
      off: (g) => isOff(g("enable_support")) && !(num(g("raft_layers")) > 0),
      targets: /^(support_|tree_support_)/,
      text: ["Podpory wyłączone (i brak raftu)", "Supports disabled (and no raft)"],
      note: ["Podpory z ręcznych wymuszeń (support enforcer) mogą nadal powstać.", "Manual support enforcers may still create supports."] },
    { id: "treeOnly", parents: ["support_type"], off: (g) => /^normal/i.test(g("support_type") || ""),
      targets: /^tree_support_/, text: ["Podpory typu normal — ustawienia drzewiaste nie działają", "Normal supports — tree settings unused"] },
    { id: "noBrim", parents: ["brim_type"], off: (g) => lc(g("brim_type")) === "no_brim",
      targets: ["brim_width", "brim_object_gap", /^brim_ears/], text: ["Brim wyłączony", "Brim disabled"] },
    { id: "autoBrim", parents: ["brim_type"], off: (g) => lc(g("brim_type")) === "auto_brim",
      targets: ["brim_width"], text: ["Brim automatyczny — szerokość liczy slicer", "Auto brim — width is computed by the slicer"] },
    { id: "noSkirt", parents: ["skirt_loops"], off: (g) => isOff(g("skirt_loops")),
      targets: /^skirt_(?!loops$)/, text: ["Brak skirtu", "No skirt"] },
    { id: "noIroning", parents: ["ironing_type"], off: (g) => isOff(g("ironing_type")),
      targets: /^ironing_(?!type$)/, text: ["Prasowanie wyłączone", "Ironing disabled"] },
    { id: "overhangSpeed", parents: ["enable_overhang_speed"], off: (g) => isOff(g("enable_overhang_speed")),
      targets: [/^overhang_\d_4_speed$/, "overhang_totally_speed"], text: ["Zwalnianie na nawisach wyłączone", "Overhang slowdown disabled"] },
    { id: "layerCooling", parents: ["slow_down_for_layer_cooling"], off: (g) => isOff(g("slow_down_for_layer_cooling")),
      targets: ["slow_down_layer_time", "slow_down_min_speed"], text: ["Zwalnianie dla chłodzenia warstwy wyłączone", "Layer-cooling slowdown disabled"] },
    { id: "fanConst", parents: ["fan_min_speed", "fan_max_speed"], off: (g) => g("fan_min_speed") !== undefined && num(g("fan_min_speed")) === num(g("fan_max_speed")),
      targets: ["fan_cooling_layer_time"], text: ["Wentylator min = maks — prędkość nie zależy od czasu warstwy", "Fan min = max — speed doesn't depend on layer time"] },
    { id: "overhangFan", parents: ["enable_overhang_bridge_fan"], off: (g) => isOff(g("enable_overhang_bridge_fan")),
      targets: ["overhang_fan_speed", "overhang_fan_threshold"], text: ["Osobny wentylator na nawisach wyłączony", "Overhang/bridge fan disabled"] },
    { id: "auxFan", parents: ["auxiliary_fan"], off: (g) => g("auxiliary_fan") !== undefined && isOff(g("auxiliary_fan")),
      targets: ["additional_cooling_fan_speed"], text: ["Drukarka bez wentylatora pomocniczego", "Printer has no auxiliary fan"] },
    { id: "pa", parents: ["enable_pressure_advance"], off: (g) => isOff(g("enable_pressure_advance")),
      targets: ["pressure_advance"], text: ["Własne PA wyłączone — używana jest kalibracja drukarki", "Custom PA disabled — printer calibration is used"] },
    { id: "primeTower", parents: ["enable_prime_tower"], off: (g) => isOff(g("enable_prime_tower")),
      targets: [/^prime_tower_/, /^wipe_tower_/, "prime_volume"], text: ["Wieża czyszcząca wyłączona", "Prime tower disabled"] },
    { id: "vase", parents: ["spiral_mode"], off: (g) => isOn(g("spiral_mode")),
      targets: ["wall_loops", "top_shell_layers", "top_shell_thickness", "sparse_infill_density", "sparse_infill_pattern",
        "sparse_infill_speed", "inner_wall_speed", "internal_solid_infill_speed", "top_surface_speed", "ironing_type",
        "calc_top_shell_thickness", "calc_wall_thickness", "calc_inner_wall_speed", "calc_sparse_infill_speed",
        "calc_internal_solid_infill_speed", "calc_top_surface_speed"],
      text: ["Tryb wazy — jedna ściana, bez wypełnienia i góry", "Vase mode — single wall, no infill or top"] },
    { id: "infillZero", parents: ["sparse_infill_density"], off: (g) => num(g("sparse_infill_density")) === 0,
      targets: [/^sparse_infill_(?!density$)/, "infill_direction", "infill_wall_overlap", "infill_combination", "minimum_sparse_infill_area", "calc_sparse_infill_speed"],
      text: ["Wypełnienie 0%", "Infill 0%"] },
    { id: "infillFull", parents: ["sparse_infill_density"], off: (g) => num(g("sparse_infill_density")) >= 100,
      targets: ["sparse_infill_pattern", "infill_combination", "minimum_sparse_infill_area"],
      text: ["Wypełnienie 100% — drukowane jako pełne", "Infill 100% — printed as solid"] },
    { id: "bedType", parents: ["curr_bed_type"], off: (g) => !!g("curr_bed_type"),
      targets: (k, g) => {
        const m = PLATE_TEMP.exec(k);
        if (!m) return false;
        const hit = Parse3MF.BED.find(([re]) => re.test(g("curr_bed_type") || ""));
        return !!hit && !k.startsWith(hit[1]);
      },
      text: ["Temperatura dla innego typu płyty niż wybrany", "Temperature for a different plate type than selected"] },
    { id: "scarf", parents: ["seam_slope_type"], off: (g) => isOff(g("seam_slope_type")),
      targets: /^seam_slope_(?!type$)/, text: ["Szew skośny wyłączony", "Scarf seam disabled"] },
    { id: "fuzzy", parents: ["fuzzy_skin"], off: (g) => isOff(g("fuzzy_skin")),
      targets: /^fuzzy_skin_/, text: ["Fuzzy skin wyłączony", "Fuzzy skin disabled"] },
    { id: "classicWalls", parents: ["wall_generator"], off: (g) => lc(g("wall_generator")) === "classic",
      targets: /^(min_bead_width|min_feature_size|wall_transition_|wall_distribution_count|initial_layer_min_bead_width)/,
      text: ["Generator ścian Classic — parametry Arachne nie działają", "Classic wall generator — Arachne parameters unused"] },
    { id: "raft", parents: ["raft_layers"], off: (g) => !(num(g("raft_layers")) > 0),
      targets: /^raft_(?!layers$)/, text: ["Brak raftu", "No raft"] },
    { id: "detour", parents: ["reduce_crossing_wall"], off: (g) => isOff(g("reduce_crossing_wall")),
      targets: ["max_travel_detour_distance"], text: ["Omijanie ścian wyłączone", "Avoid crossing walls disabled"] },
    { id: "a2d", parents: ["accel_to_decel_enable"], off: (g) => isOff(g("accel_to_decel_enable")),
      targets: ["accel_to_decel_factor"], text: ["Accel-to-decel wyłączone", "Accel-to-decel disabled"] },
    { id: "filRetract", parents: RETRACT_KEYS.map((k) => "filament_" + k), off: () => true,
      targets: (k, g) => RETRACT_KEYS.includes(k) && filOverride(g, k) !== undefined,
      text: ["Nadpisane przez ustawienie w profilu filamentu", "Overridden by the filament profile"] },
    { id: "noRetract", parents: ["retraction_length", "filament_retraction_length"], off: (g) => num(effRetract(g, "retraction_length")) === 0,
      targets: ["retraction_speed", "deretraction_speed", "retraction_minimum_travel", "retract_when_changing_layer", "wipe", "wipe_distance",
        "retract_restart_extra", "retract_before_wipe", /^filament_(retraction_speed|deretraction_speed|retraction_minimum_travel|retract_when_changing_layer|wipe|wipe_distance)$/],
      text: ["Retrakcja 0 mm", "Retraction 0 mm"] },
    { id: "noZhop", parents: ["z_hop", "filament_z_hop"], off: (g) => num(effRetract(g, "z_hop")) === 0,
      targets: ["z_hop_types", "z_hop_when_prime", "travel_slope", "filament_z_hop_types"], text: ["Z-hop 0 mm", "Z hop 0 mm"] },
    { id: "noWipe", parents: ["wipe", "filament_wipe"], off: (g) => effRetract(g, "wipe") !== undefined && isOff(effRetract(g, "wipe")),
      targets: ["wipe_distance", "filament_wipe_distance"], text: ["Wipe wyłączony", "Wipe disabled"] },
  ];

  // ---- CAPS: calculated effective values
  const FEATURES = [
    ["outer_wall_speed", "outer_wall_line_width"], ["inner_wall_speed", "inner_wall_line_width"],
    ["sparse_infill_speed", "sparse_infill_line_width"], ["internal_solid_infill_speed", "internal_solid_infill_line_width"],
    ["top_surface_speed", "top_surface_line_width"], ["gap_infill_speed", "line_width"],
  ];
  const CAPS = [
    ...FEATURES.map(([speed, width]) => ({ id: "flow_" + speed, calc: "calc_" + speed, raw: [speed],
      limiters: ["filament_max_volumetric_speed", "layer_height", width],
      text: ["Prędkość ograniczona maks. przepływem filamentu (zależy od wysokości warstwy i szerokości linii)",
        "Speed limited by the filament's max volumetric flow (depends on layer height and line width)"] })),
    { id: "accel", calc: "calc_outer_wall_acceleration", raw: ["outer_wall_acceleration"],
      limiters: ["machine_max_acceleration_x", "machine_max_acceleration_y"],
      text: ["Przyspieszenie ograniczone limitem maszyny", "Acceleration limited by the machine limit"] },
    { id: "top", calc: "calc_top_shell_thickness", raw: ["top_shell_layers", "top_shell_thickness"], limiters: ["layer_height"],
      text: ["Grubość góry = max(warstwy × wysokość warstwy, min. grubość)", "Top thickness = max(layers × layer height, min. thickness)"] },
    { id: "bottom", calc: "calc_bottom_shell_thickness", raw: ["bottom_shell_layers", "bottom_shell_thickness"], limiters: ["layer_height"],
      text: ["Grubość dołu = max(warstwy × wysokość warstwy, min. grubość)", "Bottom thickness = max(layers × layer height, min. thickness)"] },
    { id: "walls", calc: "calc_wall_thickness", raw: ["wall_loops"], limiters: ["outer_wall_line_width", "inner_wall_line_width"],
      text: ["Grubość ścian = linia zewn. + (N−1) × linia wewn.", "Wall thickness = outer line + (N−1) × inner line"] },
  ];

  function width(g, k) {
    const nd = num(g("nozzle_diameter")) || 0.4;
    const raw = g(k) ?? g("line_width");
    if (raw === undefined) return nd * 1.05;
    const s = String(raw).trim();
    if (s.endsWith("%")) return (nd * parseFloat(s)) / 100;
    const n = parseFloat(s);
    return n > 0 ? n : nd * 1.05;
  }
  const fmt = (x, d = 0) => String(Math.round(x * 10 ** d) / 10 ** d);

  /** Adds calc_* effective values to an item's settings (mutates eff). */
  function addCalculated(eff) {
    const g = (k) => eff[k]?.value;
    const put = (k, v) => { eff[k] = { value: v, src: "calc" }; };
    const lh = num(g("layer_height")), mvs = num(g("filament_max_volumetric_speed"));
    if (lh > 0 && mvs > 0) {
      for (const [speed, wk] of FEATURES) {
        const s = num(g(speed));
        if (s == null) continue;
        const w = width(g, wk);
        const area = lh * (w - lh * (1 - Math.PI / 4)); // rounded-rectangle extrusion cross-section
        const cap = area > 0 ? mvs / area : Infinity;
        put("calc_" + speed, fmt(s > 0 ? Math.min(s, cap) : cap));
      }
    }
    const a = num(g("outer_wall_acceleration"));
    const mx = num(g("machine_max_acceleration_x")), my = num(g("machine_max_acceleration_y"));
    if (a != null) put("calc_outer_wall_acceleration", fmt(Math.min(a, mx || Infinity, my || Infinity)));
    for (const side of ["top", "bottom"]) {
      const n = num(g(`${side}_shell_layers`)), th = num(g(`${side}_shell_thickness`)) || 0;
      if (n != null && lh > 0) put(`calc_${side}_shell_thickness`, fmt(Math.max(n * lh, n > 0 ? th : 0), 2));
    }
    const wl = num(g("wall_loops"));
    if (wl != null) put("calc_wall_thickness", fmt(wl > 0 ? width(g, "outer_wall_line_width") + (wl - 1) * width(g, "inner_wall_line_width") : 0, 2));
    return eff;
  }

  // ---- COUPLINGS
  const COUPLINGS = [
    { id: "flowTemp", keys: ["filament_max_volumetric_speed", "nozzle_temperature", "outer_wall_speed", "sparse_infill_speed", "layer_height"],
      text: ["Szybszy druk lub grubsza warstwa wymaga większego przepływu, a ten wyższej temperatury dyszy. Zmiana jednego bez drugiego daje niedoekstruzję.",
        "Faster printing or thicker layers need more flow, which needs a hotter nozzle. Changing one without the other causes under-extrusion."] },
    { id: "ringing", keys: ["outer_wall_speed", "outer_wall_acceleration", "default_acceleration"],
      text: ["Ringing na ścianach zależy łącznie od prędkości i przyspieszenia ściany zewnętrznej.", "Ringing on walls depends on outer wall speed and acceleration together."] },
    { id: "stringing", keys: ["nozzle_temperature", "retraction_length", "filament_retraction_length", "travel_speed", "z_hop"],
      text: ["Stringi: wyższa temperatura wymaga dłuższej retrakcji; z-hop może je nasilić.", "Stringing: a hotter nozzle needs longer retraction; z hop can make it worse."] },
    { id: "cooling", keys: ["filament_type", "fan_max_speed", "fan_min_speed", "additional_cooling_fan_speed", "close_fan_the_first_x_layers"],
      text: ["Właściwe chłodzenie zależy od materiału: PLA lubi dużo, PETG umiarkowanie, ABS/ASA mało (warping, słabe łączenie warstw).",
        "Right cooling depends on material: PLA likes a lot, PETG moderate, ABS/ASA little (warping, weak layer bonding)."] },
    { id: "warping", keys: ["filament_type", "bed_temp_effective", "brim_type", "curr_bed_type", "chamber_temperatures"],
      text: ["Odklejanie i warping: materiał, temperatura stołu, typ płyty i brim działają razem.", "Lifting and warping: material, bed temperature, plate type and brim act together."] },
    { id: "firstLayer", keys: ["initial_layer_print_height", "initial_layer_speed", "initial_layer_line_width", "bed_temp_initial_layer_effective", "elefant_foot_compensation"],
      text: ["Pierwsza warstwa: wysokość, prędkość, szerokość linii i temperatura stołu decydują razem o przyczepności i stopie słonia.",
        "First layer: height, speed, line width and bed temperature together decide adhesion and elephant foot."] },
    { id: "topSurface", keys: ["top_shell_layers", "calc_top_shell_thickness", "sparse_infill_density", "sparse_infill_pattern", "top_surface_line_width"],
      text: ["Rzadkie wypełnienie wymaga grubszej góry, inaczej górne warstwy się zapadają (pillowing).", "Sparse infill needs a thicker top, otherwise top layers sag (pillowing)."] },
    { id: "overhangs", keys: ["enable_overhang_speed", "overhang_fan_speed", "wall_sequence", "layer_height", "nozzle_temperature", "enable_support", "support_threshold_angle"],
      text: ["Nawisy: zwalnianie, chłodzenie, kolejność ścian, wysokość warstwy, temperatura i próg podpór działają razem.",
        "Overhangs: slowdown, cooling, wall order, layer height, temperature and support threshold act together."] },
    { id: "bridges", keys: ["bridge_flow", "thick_bridges", "bridge_speed", "overhang_fan_speed"],
      text: ["Mosty: przepływ, grube mosty, prędkość i chłodzenie trzeba stroić razem.", "Bridges: flow, thick bridges, speed and cooling need tuning together."] },
    { id: "supportSurface", keys: ["support_top_z_distance", "layer_height", "support_interface_top_layers", "support_interface_spacing", "support_interface_filament"],
      text: ["Spód nad podporami: odstęp Z, wysokość warstwy i interfejs decydują razem o jakości i łatwości usuwania.",
        "Surface above supports: Z distance, layer height and interface together decide quality and removal."] },
    { id: "smallParts", keys: ["slow_down_layer_time", "slow_down_min_speed", "fan_max_speed", "slow_down_for_layer_cooling"],
      text: ["Małe elementy i czubki: minimalny czas warstwy i chłodzenie działają razem.", "Small parts and tips: minimum layer time and cooling act together."] },
  ];

  // ---- evaluation
  function matches(rule, k, g) {
    if (rule.parents.includes(k)) return false;
    const ts = rule.targets;
    if (typeof ts === "function") return ts(k, g);
    if (ts instanceof RegExp) return ts.test(k);
    return ts.some((t) => (t instanceof RegExp ? t.test(k) : t === k));
  }

  const cache = new WeakMap();
  /** @returns gate rules that make `key` inactive for this item's settings */
  function inactive(key, eff) {
    let c = cache.get(eff);
    if (!c) {
      const g = (k) => eff[k]?.value;
      c = { g, open: GATES.filter((r) => r.off(g)), byKey: new Map() };
      cache.set(eff, c);
    }
    if (!c.byKey.has(key)) c.byKey.set(key, c.open.filter((r) => matches(r, key, c.g)));
    return c.byKey.get(key);
  }

  /** If raw values differ but the effective (calc) value is the same → the difference doesn't reach the print. */
  function neutralized(key, effA, effB) {
    for (const cap of CAPS) {
      if (!cap.raw.includes(key)) continue;
      const a = effA[cap.calc]?.value, b = effB[cap.calc]?.value;
      if (a !== undefined && a === b) return { cap, value: a };
    }
    return null;
  }

  const capsFor = (key) => CAPS.filter((c) => c.raw.includes(key) || c.limiters.includes(key) || c.calc === key);
  const couplingsFor = (key) => COUPLINGS.filter((c) => c.keys.includes(key));
  const tx = (r, lang) => r.text[lang === "pl" ? 0 : 1];
  const nx = (r, lang) => (r.note ? r.note[lang === "pl" ? 0 : 1] : "");

  /** Concrete keys a gate controls, from a set of known keys. */
  function targetsIn(rule, keys, eff) {
    const g = (k) => eff?.[k]?.value;
    return keys.filter((k) => matches(rule, k, g));
  }

  return { GATES, CAPS, COUPLINGS, inactive, neutralized, addCalculated, capsFor, couplingsFor, targetsIn, tx, nx };
})();
