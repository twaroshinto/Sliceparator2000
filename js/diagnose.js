/* Print diagnosis: pick a symptom seen on the print and get the settings most likely behind it.
 *  - overhangHist(): area of downward-facing surfaces per 1° of overhang angle, from the plate geometry
 *  - context(): one element's effective settings + geometry + optional filament data from the user
 *  - PROBLEMS: symptom catalog; each rule returns findings {sev 0–3, key, label?, cur, sug, why, where}
 * Texts are bilingual [pl, en] (like deps.js); tx() picks the current language. Heuristics, not certainty. */
"use strict";
const Diagnose = (() => {
  const tx = (v) => (Array.isArray(v) ? v[I18n.lang === "pl" ? 0 : 1] : v);
  const n = (v) => { const x = parseFloat(String(v ?? "").split(",")[0]); return Number.isFinite(x) ? x : NaN; };
  const f2 = (x) => String(+(+x).toFixed(2));
  const r1 = (x) => String(Math.round(x * 10) / 10);
  const cm2 = (a) => (a / 100).toFixed(a < 1000 ? 1 : 0) + " cm²";

  // ---------------------------------------------------------------- geometry
  /** Downward-facing area (mm²) per 1° of angle from vertical (0 = wall, 90 = ceiling).
   *  Faces within 0.3 mm of an object's lowest point are bed contact and skipped. stride scales decimated meshes back. */
  function overhangHist(drawables, stride = 1) {
    const hist = new Array(91).fill(0);
    const byObj = new Map();
    for (const d of drawables) {
      if (d.subtype && d.subtype !== "normal_part") continue;
      if (!byObj.has(d.objId)) byObj.set(d.objId, []);
      byObj.get(d.objId).push(d.tris);
    }
    let size = [0, 0, 0];
    for (const list of byObj.values()) {
      let zmin = Infinity, zmax = -Infinity, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const v of list) for (let i = 0; i < v.length; i += 3) {
        if (v[i] < x0) x0 = v[i]; if (v[i] > x1) x1 = v[i]; if (v[i + 1] < y0) y0 = v[i + 1]; if (v[i + 1] > y1) y1 = v[i + 1];
        if (v[i + 2] < zmin) zmin = v[i + 2]; if (v[i + 2] > zmax) zmax = v[i + 2];
      }
      size = [Math.max(size[0], x1 - x0), Math.max(size[1], y1 - y0), Math.max(size[2], zmax - zmin)];
      for (const v of list) for (let i = 0; i + 8 < v.length; i += 9) {
        const ux = v[i + 3] - v[i], uy = v[i + 4] - v[i + 1], uz = v[i + 5] - v[i + 2];
        const wx = v[i + 6] - v[i], wy = v[i + 7] - v[i + 1], wz = v[i + 8] - v[i + 2];
        const nz = ux * wy - uy * wx;
        if (nz >= 0) continue;
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, len = Math.hypot(nx, ny, nz);
        if (!len || (v[i + 2] + v[i + 5] + v[i + 8]) / 3 - zmin < 0.3) continue;
        hist[Math.min(90, Math.floor(Math.asin(Math.min(1, -nz / len)) * 180 / Math.PI))] += (len / 2) * stride;
      }
    }
    return { hist, size, objects: byObj.size };
  }

  // ---------------------------------------------------------------- context
  const MAT = {
    PLA: { t: [190, 230], bed: [50, 65], layerTime: 8 },
    PETG: { t: [225, 260], bed: [65, 80], fanHigh: 70, layerTime: 6 },
    ABS: { t: [235, 275], bed: [90, 105], fanHigh: 40, layerTime: 6 },
    ASA: { t: [235, 275], bed: [90, 105], fanHigh: 40, layerTime: 6 },
    TPU: { t: [200, 240], bed: [30, 45], layerTime: 8 },
    PA: { t: [255, 300], bed: [80, 110], fanHigh: 40, layerTime: 6 },
    PC: { t: [255, 300], bed: [95, 115], fanHigh: 30, layerTime: 6 },
  };
  function matKey(t) {
    t = String(t || "").toUpperCase();
    if (t.startsWith("PLA")) return "PLA"; if (/^(PETG|PET|PCTG)/.test(t)) return "PETG";
    if (t.startsWith("ABS")) return "ABS"; if (t.startsWith("ASA")) return "ASA"; if (/^(TPU|TPE)/.test(t)) return "TPU";
    if (/^(PA|NYLON)/.test(t)) return "PA"; if (t.startsWith("PC")) return "PC"; return null;
  }

  /** @param item  element from Parse3MF (effective settings, project, filIdx)
   *  @param geo   overhangHist() result or null
   *  @param fil   {brand, type, temp, maxvol, flow, k, dry} from the form (all optional) */
  function context(item, geo, fil = {}) {
    const p = item.project, eff = item.effective;
    const raw = (k) => {
      const e = eff[k];
      if (!e) return undefined;
      // Filament arrays with several values per slot (e.g. standard / high-flow nozzle) are joined by the parser.
      const a = p.global?.[k];
      if (e.src === "g" && SettingsMeta.isFilamentKey(k) && Array.isArray(a) && a.length > p.nFil && a.length % p.nFil === 0) {
        return String(a[(item.filIdx || 0) * (a.length / p.nFil)]);
      }
      return e.value;
    };
    const s = (k) => { const v = raw(k); return v == null ? "" : String(v).split(",")[0].trim(); };
    const has = (k) => raw(k) !== undefined && raw(k) !== "" && String(raw(k)).toLowerCase() !== "nil";
    const src = (k) => eff[k]?.src || null;
    const nozzle = n(raw("nozzle_diameter")) || 0.4;
    const g = (k) => {
      const v = s(k);
      if (v.endsWith("%")) return k.includes("line_width") ? (nozzle * parseFloat(v)) / 100 : parseFloat(v);
      return n(v);
    };
    const lw = (k) => (g(k) > 0 ? g(k) : g("line_width") > 0 ? g("line_width") : nozzle * 1.05);
    const lh = g("layer_height") || 0.2;

    const objIds = item.kind === "plate" ? p.plates.find((x) => x.id === item.plateId)?.objectIds || []
      : item.objId != null ? [item.objId] : p.objects.map((o) => o.id);
    const vls = p.objects.filter((o) => objIds.includes(o.id) && o.vlh).map((o) => o.vlh);
    const vlh = vls.length ? { min: Math.min(...vls.map((v) => v.min)), max: Math.max(...vls.map((v) => v.max)) } : null;
    const lhMax = Math.max(lh, vlh ? vlh.max : 0);

    const ftypeFile = s("filament_type") || "", ftype = fil.type || ftypeFile, mk = matKey(ftype), mat = MAT[mk] || null;
    const owLw = lw("outer_wall_line_width"), owSpeed = g("outer_wall_speed");
    const supportOn = /^(1|true)$/i.test(s("enable_support"));
    let thr = g("support_threshold_angle"); if (!(thr > 0)) thr = 30;
    const supAng = supportOn ? 90 - thr : 91;
    const ovOn = s("enable_overhang_speed") !== "0" && s("enable_overhang_speed") !== "false";
    const ovSp = (k) => (ovOn && g(k) > 0 ? g(k) : owSpeed);
    const ang = (f) => (Math.atan((f * owLw) / lh) * 180) / Math.PI;
    const hist = geo?.hist || null;
    // Overhang degree = how much of the line width hangs past the layer below (Bambu/Orca "Overhang speed" bands).
    const Z = [[0, 0.1, ["Prawie pion (<10% linii)", "Near-vertical (<10% of line)"], null],
      [0.1, 0.25, ["Łagodny nawis 10–25%", "Gentle overhang 10–25%"], "overhang_1_4_speed"],
      [0.25, 0.5, ["Nawis 25–50%", "Overhang 25–50%"], "overhang_2_4_speed"],
      [0.5, 0.75, ["Nawis 50–75%", "Overhang 50–75%"], "overhang_3_4_speed"],
      [0.75, 1, ["Nawis 75–100%", "Overhang 75–100%"], "overhang_4_4_speed"],
      [1, Infinity, ["Ponad 100% (jak most)", "Over 100% (bridge-like)"], "overhang_totally_speed"]];
    const zones = Z.map(([fa, fb, name, key]) => {
      const a = ang(fa), b = fb === Infinity ? 91 : ang(fb), speed = key ? ovSp(key) : owSpeed;
      let area = 0;
      if (hist) for (let i = 0; i <= 90; i++) { const c = i + 0.5; if (c >= a && c < b && c < supAng) area += hist[i]; }
      return { a, b, name, key, speed, area, full: !!key && has(key) && speed >= owSpeed };
    });
    let supArea = 0;
    if (hist) for (let i = 0; i <= 90; i++) if (i + 0.5 >= supAng) supArea += hist[i];

    const limitFile = g("filament_max_volumetric_speed"), limitUser = n(fil.maxvol);
    const limit = limitUser > 0 ? Math.min(limitUser, limitFile > 0 ? limitFile : Infinity) : limitFile;
    const FEAT = [[["Ściana zewnętrzna", "Outer wall"], "outer_wall_speed", "outer_wall_line_width"],
      [["Ściany wewnętrzne", "Inner walls"], "inner_wall_speed", "inner_wall_line_width"],
      [["Wypełnienie", "Sparse infill"], "sparse_infill_speed", "sparse_infill_line_width"],
      [["Wypełnienie pełne", "Solid infill"], "internal_solid_infill_speed", "internal_solid_infill_line_width"],
      [["Górna powierzchnia", "Top surface"], "top_surface_speed", "top_surface_line_width"],
      [["Pierwsza warstwa", "First layer"], "initial_layer_speed", "initial_layer_line_width", true]];
    const flows = FEAT.filter((f) => g(f[1]) > 0).map(([name, sk, wk, first]) => {
      const h = first ? g("initial_layer_print_height") || lh : lhMax, w = lw(wk);
      return { name, key: sk, speed: g(sk), w, h, flow: g(sk) * h * (w - h * (1 - Math.PI / 4)) };
    });

    const bedType = s("curr_bed_type"), bedHit = bedType && Parse3MF.BED.find(([re]) => re.test(bedType));
    const bedKey = bedHit ? bedHit[1] : "hot_plate_temp";
    const userT = (String(fil.temp || "").match(/\d{3}/g) || []).map(Number);
    return { item, p, s, g, has, src, raw, nozzle, lh, lhMax, vlh, ftype, ftypeFile, mk, mat, owLw, owSpeed, zones, supArea,
      supportOn, thr, ovOn, hasGeo: !!hist, size: geo?.size || [0, 0, 0], limit, limitFile, limitUser, flows, bedType, bedKey,
      fil, userT, temp: g("nozzle_temperature"), filName: s("filament_settings_id"), vendor: s("filament_vendor") };
  }

  // ---------------------------------------------------------------- rules
  const W = {
    spd: ["Proces → Prędkość", "Process → Speed"], str: ["Proces → Wytrzymałość", "Process → Strength"],
    q: ["Proces → Jakość", "Process → Quality"], sup: ["Proces → Podpory", "Process → Support"],
    oth: ["Proces → Inne", "Process → Others"], cool: ["Filament → Chłodzenie", "Filament → Cooling"],
    fil: ["Filament → Filament", "Filament → Filament"], adv: ["Filament → Zaawansowane", "Filament → Advanced"],
    ext: ["Drukarka → Ekstruder", "Printer → Extruder"], hw: ["Drukarka", "Printer"], side: ["Pasek boczny → Filament", "Sidebar → Filament"],
    dryer: ["Suszarka", "Filament dryer"], plate: ["Płyta", "Plate"], tools: ["Pasek narzędzi", "Toolbar"],
  };
  const F = (sev, key, cur, sug, why, where, label) => ({ sev, key, cur: Array.isArray(cur) ? cur : String(cur), sug, why, where, label });
  const pct = (C, k) => C.g(k) + "%";

  const common = {
    profile: (C) => {
      const b = String(C.fil.brand || "").trim().toLowerCase();
      if (!b || (C.filName + " " + C.vendor).toLowerCase().includes(b.split(/\s+/)[0])) return [];
      return [F(2, "filament_settings_id", C.filName, [`profil z Twoją kalibracją (${C.fil.brand})`, `the profile with your calibration (${C.fil.brand})`],
        [`Projekt używa profilu „${C.filName}”. Wyniki kalibracji (flow, przepływ) działają tylko wtedy, gdy ten profil jest wybrany w projekcie.`,
          `The project uses “${C.filName}”. Calibration results (flow, max flow) only apply when that profile is selected in the project.`], W.side,
        ["Profil filamentu", "Filament profile"])];
    },
    dry: (C, sev) => C.fil.dry === "no"
      ? [F(sev, null, ["niesuszony", "not dried"], ["suszenie (PLA ok. 50–55 °C, 6–8 h)", "dry it (PLA about 50–55 °C, 6–8 h)"],
        ["Wilgotny filament pieni się i daje pory, nitki i matowe łaty, których nie poprawią ustawienia.", "Wet filament foams and leaves pores, strings and dull patches that no setting will fix."], W.dryer, ["Wilgoć w filamencie", "Moisture in filament"])]
      : C.fil.dry === "unknown"
        ? [F(0, null, ["nie wiadomo", "unknown"], ["jeśli szpula leżała otwarta, wysusz ją przed kolejną próbą", "if the spool sat open, dry it before the next attempt"],
          ["Wilgoć daje objawy podobne do złych ustawień.", "Moisture looks a lot like bad settings."], W.dryer, ["Wilgoć w filamencie", "Moisture in filament"])] : [],
    maxvol: (C) => (C.limitUser > 0 && C.limitFile > C.limitUser + 0.5
      ? [F(3, "filament_max_volumetric_speed", C.limitFile + " mm³/s", [`≤ ${C.limitUser} mm³/s (Twoja kalibracja)`, `≤ ${C.limitUser} mm³/s (your calibration)`],
        ["Projekt pozwala na większy przepływ niż wyszło z kalibracji, więc najszybsze odcinki mogą nie nadążać.", "The project allows more flow than your calibration found, so the fastest moves can fall behind."], W.fil)] : []),
    flowRatio: (C) => {
      const u = n(C.fil.flow), f = C.g("filament_flow_ratio");
      return u > 0 && f > 0 && Math.abs(u - f) > 0.015
        ? [F(2, "filament_flow_ratio", f, [`${u} (Twoja kalibracja)`, `${u} (your calibration)`], ["Profil w projekcie ma inny współczynnik przepływu niż Twoja kalibracja.", "The project's profile has a different flow ratio than your calibration."], W.fil)] : [];
    },
    temp: (C, dir) => {
      const t = C.temp, rng = C.userT.length ? [C.userT[0], C.userT[1] ?? C.userT[0]] : C.mat?.t;
      if (!rng || !(t > 0)) return [];
      const out = [];
      if (dir !== "low" && t > rng[1] - 3) out.push(F(2, "nozzle_temperature", t + " °C", `${rng[1] - 10}–${rng[1] - 5} °C`,
        [`Temperatura przy górnej granicy zakresu ${rng.join("–")} °C: materiał wolniej zastyga i bardziej się ciągnie.`, `Temperature is at the top of the ${rng.join("–")} °C range: the plastic sets slower and strings more.`], W.fil));
      if (dir !== "high" && t < rng[0] + 5) out.push(F(2, "nozzle_temperature", t + " °C", `${rng[0] + 10}–${rng[0] + 15} °C`,
        [`Temperatura przy dolnej granicy zakresu ${rng.join("–")} °C: przy szybkim druku dysza nie nadąży z topieniem.`, `Temperature is at the bottom of the ${rng.join("–")} °C range: at speed the hotend can't melt fast enough.`], W.fil));
      return out;
    },
    bed: (C, dir) => {
      const t = C.g(C.bedKey);
      if (!C.mat || !(t > 0)) return [];
      const [lo, hi] = C.mat.bed;
      if (dir !== "high" && t < lo) return [F(2, C.bedKey, t + " °C", `${lo}–${hi} °C`, [`Stół chłodniejszy niż typowo dla ${C.mk}.`, `Bed is cooler than usual for ${C.mk}.`], W.fil)];
      if (dir === "high" && t > hi) return [F(1, C.bedKey, t + " °C", `${lo}–${hi} °C`, ["Za gorący stół rozmiękcza dolne warstwy.", "A bed that is too hot softens the bottom layers."], W.fil)];
      return [];
    },
    lh: (C, sev) => (C.lhMax > 0.2 ? [F(sev, "layer_height", C.vlh ? [`zmienna ${f2(C.vlh.min)}–${f2(C.vlh.max)} mm`, `variable ${f2(C.vlh.min)}–${f2(C.vlh.max)} mm`] : C.lh + " mm", "0.12–0.16 mm",
      ["Grubsza warstwa to większy schodek na zaokrągleniach: każda linia mniej opiera się na poprzedniej.", "A thicker layer means bigger steps on curves: each line rests less on the one below."], W.q)] : []),
  };
  const hw = (sev, label, sug, why) => F(sev, null, "—", sug, why, W.hw, label);

  const PROBLEMS = [
    { id: "skin", name: ["Dziurkowana „skóra” na zaokrągleniach", "Porous “skin” on gentle curves"],
      look: ["Rzędy szczelin i porów, rozstępy na kopułach i policzkach; obok gładkie fragmenty.", "Rows of slits and pores on domes and cheeks, next to smooth patches."],
      rules: (C) => {
        const out = [], gentle = C.zones[1], mid = C.zones[2];
        if (C.ovOn && gentle.full && gentle.area > 150) out.push(F(3, "overhang_1_4_speed", (C.g("overhang_1_4_speed") || 0) + (I18n.lang === "pl" ? " (bez zwalniania)" : " (no slowdown)"), "40–60 mm/s",
          [`${cm2(gentle.area)} powierzchni to łagodne nawisy drukowane pełną prędkością ściany zewnętrznej (${C.owSpeed} mm/s). Bardziej strome miejsca slicer drukuje wolno, więc wychodzą gładkie.`,
            `${cm2(gentle.area)} of the surface is gentle overhang printed at full outer-wall speed (${C.owSpeed} mm/s). Steeper areas are slowed down, which is why they come out smooth.`], W.spd));
        if (C.owSpeed > 120) out.push(F(gentle.area + mid.area > 300 ? 3 : 2, "outer_wall_speed", C.owSpeed + " mm/s", "60–100 mm/s",
          ["Szybka ściana zewnętrzna na zaokrąglonym modelu nie zdąży się oprzeć i zastygnąć na poprzedniej warstwie.", "A fast outer wall on a rounded model doesn't get to settle and set on the layer below."], W.spd));
        if (!C.ovOn) out.push(F(3, "enable_overhang_speed", "0", "1", ["Bez tego wszystkie nawisy drukują się pełną prędkością.", "Without it every overhang prints at full speed."], W.spd));
        if (C.g("wall_loops") < 3) out.push(F(2, "wall_loops", C.g("wall_loops"), "3–4", ["Przy 2 ścianach zewnętrzna na nawisie ma słabe oparcie i łatwo się ugina.", "With 2 walls the outer one has little to rest on over an overhang and sags."], W.str));
        if (C.g("sparse_infill_density") < 12) out.push(F(1, "sparse_infill_density", pct(C, "sparse_infill_density"), "15%", ["Rzadkie wypełnienie słabo podpiera ściany na pochyłościach.", "Sparse infill barely backs up walls on slopes."], W.str));
        out.push(...common.lh(C, 2));
        const ow = C.flows.find((f) => f.key === "outer_wall_speed");
        if (ow && C.limit > 0 && ow.flow > 0.7 * C.limit) out.push(F(2, "outer_wall_speed", r1(ow.flow) + " mm³/s", [`poniżej ${r1(0.6 * C.limit)} mm³/s`, `below ${r1(0.6 * C.limit)} mm³/s`],
          [`Ściana zewnętrzna ${ow.flow > C.limit ? "przekracza limit filamentu" : "zużywa"} (${Math.round((ow.flow / C.limit) * 100)}% limitu). Limit z kalibracji to maksimum, przy którym ekstruder jeszcze nadąża, a nie prędkość dla ładnej powierzchni.`,
            `The outer wall ${ow.flow > C.limit ? "exceeds the filament's limit" : "uses a large share of the filament's limit"} (${Math.round((ow.flow / C.limit) * 100)}%). The calibrated limit is where the extruder still keeps up, not a speed for a nice surface.`], W.spd,
          ["Przepływ ściany zewnętrznej", "Outer wall flow"]));
        if (C.mk === "PLA" && C.has("overhang_fan_speed") && C.g("overhang_fan_speed") < 100) out.push(F(2, "overhang_fan_speed", pct(C, "overhang_fan_speed"), "100%", ["PLA na nawisach potrzebuje pełnego nawiewu.", "PLA needs full cooling on overhangs."], W.cool));
        if (/^outer wall\/inner/i.test(C.s("wall_sequence"))) out.push(F(1, "wall_sequence", C.s("wall_sequence"), "inner wall/outer wall", ["Gdy ściana zewnętrzna idzie pierwsza, na nawisie nie ma się o co oprzeć.", "With the outer wall first there is nothing to rest on over an overhang."], W.q));
        out.push(...common.profile(C), ...common.maxvol(C), ...common.flowRatio(C), ...common.dry(C, 2), ...common.temp(C, "high"));
        return out;
      } },
    { id: "overhangs", name: ["Opadające, postrzępione nawisy", "Drooping, ragged overhangs"],
      look: ["Spód uszu, brody czy otworów zwisa, linie się rozjeżdżają albo zawijają.", "Undersides of ears, chins or holes droop; lines spread or curl."],
      rules: (C) => {
        const out = [], steep = C.zones[4].area + C.zones[5].area;
        if (!C.supportOn && steep > 200) out.push(F(3, "enable_support", "0", "1 (tree auto)", [`${cm2(steep)} powierzchni to nawisy powyżej 75% szerokości linii, drukowane bez podpór.`, `${cm2(steep)} of the surface overhangs more than 75% of the line width and prints without supports.`], W.sup));
        else if (C.supportOn && steep > 300) out.push(F(2, "support_threshold_angle", C.thr + "°", `${C.thr + 10}–${C.thr + 15}°`, [`${cm2(steep)} stromych nawisów nie łapie się w podpory przy obecnym progu.`, `${cm2(steep)} of steep overhang falls outside supports at the current threshold.`], W.sup));
        if (C.supportOn && /^(1|true)$/i.test(C.s("support_on_build_plate_only"))) out.push(F(1, "support_on_build_plate_only", "1", ["0 (jeśli nawis jest nad modelem)", "0 (if the overhang is above the model)"], ["Podpory nie powstaną tam, gdzie pod nawisem jest inna część modelu.", "No supports where another part of the model is below the overhang."], W.sup));
        if (!C.ovOn) out.push(F(3, "enable_overhang_speed", "0", "1", ["Bez tego wszystkie nawisy drukują się pełną prędkością.", "Without it every overhang prints at full speed."], W.spd));
        if (C.ovOn && C.g("overhang_3_4_speed") > 30) out.push(F(2, "overhang_3_4_speed", C.g("overhang_3_4_speed") + " mm/s", "20–30 mm/s", ["Strome nawisy potrzebują czasu, żeby zastygnąć.", "Steep overhangs need time to set."], W.spd));
        if (C.ovOn && C.g("overhang_4_4_speed") > 15) out.push(F(2, "overhang_4_4_speed", C.g("overhang_4_4_speed") + " mm/s", "10 mm/s", ["Prawie poziome nawisy wymagają minimalnej prędkości.", "Nearly flat overhangs need the lowest speed."], W.spd));
        if (C.has("overhang_fan_speed") && C.g("overhang_fan_speed") < 100 && !C.mat?.fanHigh) out.push(F(2, "overhang_fan_speed", pct(C, "overhang_fan_speed"), "100%", ["Pełny nawiew na nawisach.", "Full cooling on overhangs."], W.cool));
        if (C.mk === "PLA" && C.has("additional_cooling_fan_speed") && C.s("auxiliary_fan") !== "0" && C.g("additional_cooling_fan_speed") < 50) out.push(F(1, "additional_cooling_fan_speed", pct(C, "additional_cooling_fan_speed"), "70–100%", ["Wentylator boczny mocno pomaga PLA na nawisach.", "The aux fan helps PLA a lot on overhangs."], W.cool));
        out.push(...common.lh(C, 2), ...common.temp(C, "high"), ...common.dry(C, 1));
        return out;
      } },
    { id: "underside", name: ["Brzydka powierzchnia nad podporami", "Rough surface above supports"],
      look: ["Spód nad podporami chropowaty, z rowkami albo siatką.", "The surface over supports is rough, grooved or shows a grid."],
      rules: (C) => {
        if (!C.supportOn) return [F(0, "enable_support", "0", "—", ["Podpory są wyłączone; jeśli spód jest brzydki, to przez nawisy (zobacz „Opadające nawisy”).", "Supports are off; a rough underside comes from overhangs (see “Drooping overhangs”)."], W.sup)];
        const out = [];
        if (C.g("support_interface_top_layers") < 3) out.push(F(2, "support_interface_top_layers", C.g("support_interface_top_layers"), "3–4", ["Więcej warstw styku daje równiejsze podparcie.", "More interface layers give an even base."], W.sup));
        if (C.g("support_interface_spacing") > 0.2) out.push(F(3, "support_interface_spacing", C.g("support_interface_spacing") + " mm", "0–0.2 mm", ["Rzadki interface: filament ugina się między liniami i odciska ich wzór.", "Sparse interface: the filament sags between its lines and copies their pattern."], W.sup));
        if (C.g("support_top_z_distance") > C.lh + 0.01) out.push(F(2, "support_top_z_distance", C.g("support_top_z_distance") + " mm", C.lh + " mm", ["Szczelina większa niż warstwa daje zwisające linie.", "A gap larger than a layer leaves hanging lines."], W.sup));
        if (C.s("support_interface_pattern") === "auto") out.push(F(1, "support_interface_pattern", "auto", "rectilinear_interlaced / concentric", ["Gęsty, przeplatany wzór lepiej rozkłada podparcie.", "A dense interlaced pattern spreads the support better."], W.sup));
        if (C.p.nFil > 1 && C.mk === "PLA" && !(C.g("support_interface_filament") > 0)) out.push(F(1, "support_interface_filament", "0", ["PETG (z AMS) i Top Z distance 0", "PETG (with AMS) and top Z distance 0"], ["PLA nie klei się do PETG, więc spód wychodzi niemal gładki.", "PLA doesn't bond to PETG, so the underside comes out almost smooth."], W.sup));
        if (C.has("support_ironing") && C.s("support_ironing") === "0") out.push(F(1, "support_ironing", "0", "1", ["Prasowanie interfejsu wygładza powierzchnię pod modelem.", "Ironing the interface smooths the surface under the model."], W.sup));
        if (C.g("bridge_flow") > 1) out.push(F(1, "bridge_flow", C.g("bridge_flow"), "0.95–1", ["Nadmiar materiału nad podporami zwisa.", "Extra plastic over supports sags."], W.q));
        return out;
      } },
    { id: "removal", name: ["Podpory trudno się odrywają", "Supports are hard to remove"],
      look: ["Podpory zrośnięte z modelem, wyrywają kawałki powierzchni.", "Supports fused to the model, tearing off bits of surface."],
      rules: (C) => {
        if (!C.supportOn) return [];
        const out = [];
        if (C.g("support_top_z_distance") < 0.15 && !(C.g("support_interface_filament") > 0)) out.push(F(3, "support_top_z_distance", C.g("support_top_z_distance") + " mm", "0.2 mm", ["Przy tym samym materiale potrzebna jest szczelina.", "With the same material a gap is needed."], W.sup));
        if (C.has("support_interface_spacing") && C.g("support_interface_spacing") === 0) out.push(F(2, "support_interface_spacing", "0", "0.2–0.3 mm", ["Pełny interfejs z tego samego materiału mocniej się skleja.", "A solid interface in the same material bonds harder."], W.sup));
        if (C.g("support_object_xy_distance") < 0.3) out.push(F(2, "support_object_xy_distance", C.g("support_object_xy_distance") + " mm", "0.35–0.5 mm", ["Podpory dotykają ścian bocznych.", "Supports touch the side walls."], W.sup));
        if (/^normal/i.test(C.s("support_type"))) out.push(F(1, "support_type", C.s("support_type"), "tree(auto)", ["Podpory drzewkowe mniej dotykają organicznych kształtów.", "Tree supports touch organic shapes less."], W.sup));
        out.push(...common.temp(C, "high"));
        return out;
      } },
    { id: "supportFail", name: ["Podpory przewracają się lub odklejają", "Supports topple or come loose"],
      look: ["Gałęzie łamią się w trakcie, podpora odpada od stołu.", "Branches snap mid-print or the support lets go of the bed."],
      rules: (C) => {
        if (!C.supportOn) return [];
        const out = [], tree = /tree/i.test(C.s("support_type"));
        if (tree && C.g("tree_support_branch_diameter") < 3) out.push(F(2, "tree_support_branch_diameter", C.g("tree_support_branch_diameter") + " mm", "3–5 mm", ["Cienkie gałęzie przy wysokim modelu się chwieją.", "Thin branches wobble on a tall model."], W.sup));
        const wc = C.g("tree_support_wall_count");
        if (tree && wc >= 0 && wc < 2) out.push(F(1, "tree_support_wall_count", wc, "2", ["Grubsze ścianki gałęzi są sztywniejsze.", "Thicker branch walls are stiffer."], W.sup));
        if (C.g("support_speed") > 150) out.push(F(1, "support_speed", C.g("support_speed") + " mm/s", "80–120 mm/s", ["Mniej szarpania przy wysokich podporach.", "Less jerking on tall supports."], W.spd));
        out.push(...common.bed(C));
        return out;
      } },
    { id: "stringing", name: ["Nitkowanie (stringing)", "Stringing"],
      look: ["Cienkie nitki i włoski między elementami.", "Thin strings and hairs between features."],
      rules: (C) => {
        const out = [...common.dry(C, 3), ...common.temp(C, "high")];
        const fk = C.has("filament_retraction_length") ? "filament_retraction_length" : "retraction_length", rl = C.g(fk);
        if (rl > 0 && rl < 0.6) out.push(F(1, fk, rl + " mm", "0.8 mm", ["Krótka retrakcja przy direct drive może zostawiać nitki.", "Short retraction on a direct drive can leave strings."], W.ext));
        if (C.g("travel_speed") > 0 && C.g("travel_speed") < 300) out.push(F(1, "travel_speed", C.g("travel_speed") + " mm/s", "400–500 mm/s", ["Wolne przejazdy dają czas na wyciek.", "Slow travel gives the nozzle time to ooze."], W.spd));
        if (C.s("wipe") === "0") out.push(F(1, "wipe", "0", "1", ["Wycieranie dyszy przy retrakcji zmniejsza nitki.", "Wiping while retracting reduces strings."], W.ext));
        out.push(...common.profile(C));
        if (!out.length) out.push(hw(0, ["Ustawienia wyglądają typowo", "Settings look typical"], ["wysusz filament, zrób test temperatury", "dry the filament, run a temperature tower"], ["Przy typowych ustawieniach najczęstszą przyczyną nitek jest wilgoć.", "With typical settings, moisture is the most common cause."]));
        return out;
      } },
    { id: "warping", name: ["Odklejanie od stołu, podwinięte rogi", "Lifting, curled corners"],
      look: ["Rogi podnoszą się, model odrywa się w trakcie.", "Corners lift, the part comes loose mid-print."],
      rules: (C) => {
        const out = [...common.bed(C)], fp = Math.max(C.size[0], C.size[1]), hot = ["ABS", "ASA", "PA", "PC", "PETG"].includes(C.mk);
        if (C.s("brim_type") === "no_brim" && (hot || fp > 80)) out.push(F(hot ? 2 : 1, "brim_type", "no_brim", "outer_only, 5 mm", [`Duży ślad (${Math.round(fp)} mm) lub materiał skłonny do skurczu.`, `Large footprint (${Math.round(fp)} mm) or a material that shrinks.`], W.oth));
        if (hot && C.mat.fanHigh && C.g("fan_max_speed") > C.mat.fanHigh) out.push(F(2, "fan_max_speed", pct(C, "fan_max_speed"), "≤ " + C.mat.fanHigh + "%", [`${C.mk} przy mocnym nawiewie kurczy się i odkleja.`, `${C.mk} shrinks and lifts with strong cooling.`], W.cool));
        if (C.g("initial_layer_speed") > 60) out.push(F(1, "initial_layer_speed", C.g("initial_layer_speed") + " mm/s", "30–50 mm/s", ["Wolniejsza pierwsza warstwa lepiej się przykleja.", "A slower first layer sticks better."], W.spd));
        if (hot && C.g("close_fan_the_first_x_layers") < 3) out.push(F(1, "close_fan_the_first_x_layers", C.g("close_fan_the_first_x_layers"), "3", ["Ciepłe pierwsze warstwy mniej się kurczą.", "Warm first layers shrink less."], W.cool));
        out.push(hw(0, ["Czystość płyty", "Clean plate"], ["umyj płytę płynem do naczyń i ciepłą wodą", "wash the plate with dish soap and warm water"], ["Tłuszcz z palców to częsta przyczyna, której nie widać w ustawieniach.", "Finger grease is a common cause the settings can't show."]));
        return out;
      } },
    { id: "firstLayer", name: ["Słaba pierwsza warstwa", "Poor first layer"],
      look: ["Linie się nie łączą, przerwy, pierwsza warstwa szorstka.", "Lines don't join, gaps, a rough first layer."],
      rules: (C) => {
        const out = [...common.bed(C)], fl = C.flows.find((f) => f.key === "initial_layer_speed");
        if (C.g("initial_layer_speed") > 50) out.push(F(2, "initial_layer_speed", C.g("initial_layer_speed") + " mm/s", "30–50 mm/s", ["Szybka pierwsza warstwa słabiej się dociska.", "A fast first layer doesn't press down as well."], W.spd));
        if (C.g("initial_layer_print_height") < 0.2) out.push(F(1, "initial_layer_print_height", C.g("initial_layer_print_height") + " mm", "0.2 mm", ["Grubsza pierwsza warstwa wybacza nierówności stołu.", "A thicker first layer forgives an uneven bed."], W.q));
        if (fl && fl.w < 0.45) out.push(F(1, "initial_layer_line_width", f2(fl.w) + " mm", "0.5 mm", ["Szersze linie lepiej się dociskają.", "Wider lines press down better."], W.q));
        out.push(hw(0, ["Płyta i poziomowanie", "Plate and levelling"], ["umyj płytę, uruchom kalibrację poziomowania", "wash the plate, run bed levelling"], ["Tych przyczyn nie ma w pliku.", "These causes aren't in the file."]));
        return out;
      } },
    { id: "underExtrusion", name: ["Niedoekstrudowanie, szczeliny w ścianach", "Under-extrusion, gaps in walls"],
      look: ["Cienkie, prześwitujące ściany, przerwy między liniami.", "Thin, see-through walls, gaps between lines."],
      rules: (C) => {
        const out = [...common.maxvol(C)];
        for (const f of C.flows) if (C.limit > 0 && f.flow > C.limit) out.push(F(2, f.key, `${r1(f.flow)} mm³/s @ ${f.speed} mm/s`, `≤ ${r1(C.limit)} mm³/s`,
          ["Ten element wymaga więcej niż limit filamentu, więc slicer po cichu go zwalnia i prędkość skacze między elementami.", "This feature needs more than the filament's limit, so the slicer quietly slows it and speed jumps between features."], W.spd,
          [`${tx(f.name)}: limit przepływu`, `${tx(f.name)}: flow limit`]));
        const ow = C.flows.find((f) => f.key === "outer_wall_speed");
        if (ow && C.limit > 0 && ow.flow > 0.8 * C.limit) out.push(F(2, "outer_wall_speed", `${ow.speed} mm/s (${r1(ow.flow)} mm³/s)`, Math.floor((0.6 * C.limit) / (ow.h * (ow.w - ow.h * (1 - Math.PI / 4)))) + " mm/s",
          ["Ściana zewnętrzna pracuje blisko limitu przepływu.", "The outer wall runs close to the flow limit."], W.spd));
        if (C.g("filament_flow_ratio") < 0.95) out.push(F(2, "filament_flow_ratio", C.g("filament_flow_ratio"), ["0.98 (lub z kalibracji)", "0.98 (or calibrated)"], ["Niski współczynnik przepływu daje cienkie linie.", "A low flow ratio gives thin lines."], W.fil));
        out.push(...common.flowRatio(C), ...common.temp(C, "low"), ...common.dry(C, 2), ...common.profile(C));
        return out;
      } },
    { id: "blobs", name: ["Grudki, pryszcze, nadmiar materiału", "Blobs, zits, over-extrusion"],
      look: ["Kropki i guzki na ścianach, napływy na startach linii.", "Dots and bumps on walls, bulges where lines start."],
      rules: (C) => {
        const out = [];
        if (C.g("filament_flow_ratio") > 1) out.push(F(2, "filament_flow_ratio", C.g("filament_flow_ratio"), ["0.95–0.98 (lub z kalibracji)", "0.95–0.98 (or calibrated)"], ["Za dużo materiału.", "Too much plastic."], W.fil));
        if (C.has("seam_slope_type") && C.s("seam_slope_type") === "none") out.push(F(1, "seam_slope_type", "none", "external / all", ["Szew skośny ukrywa start i koniec pętli.", "A scarf seam hides where loops start and end."], W.q));
        if (C.s("smooth_speed_discontinuity_area") === "0") out.push(F(1, "smooth_speed_discontinuity_area", "0", "1", ["Gwałtowne zmiany prędkości zostawiają grudki.", "Abrupt speed changes leave blobs."], W.q));
        if (n(C.fil.k) > 0) out.push(F(1, "pressure_advance", C.s("enable_pressure_advance") === "1" ? C.s("pressure_advance") : ["z drukarki", "from printer"], String(C.fil.k),
          ["Sprawdź, czy wartość K z kalibracji jest przypisana do slotu filamentu w drukarce.", "Check that your calibrated K is assigned to the filament slot on the printer."], W.adv));
        out.push(...common.flowRatio(C), ...common.temp(C, "high"), ...common.dry(C, 1));
        return out;
      } },
    { id: "seam", name: ["Widoczny szew", "Visible seam"],
      look: ["Pionowa blizna lub rząd kropek wzdłuż modelu.", "A vertical scar or line of dots up the model."],
      rules: (C) => {
        const out = [];
        if (C.s("seam_position") === "random") out.push(F(1, "seam_position", "random", "aligned / back", ["Losowy szew rozsiewa pryszcze po całej powierzchni.", "A random seam scatters zits over the whole surface."], W.q));
        if (C.has("seam_slope_type") && C.s("seam_slope_type") === "none") out.push(F(2, "seam_slope_type", "none", "external", ["Szew skośny zaciera miejsce domknięcia pętli.", "A scarf seam blends where the loop closes."], W.q));
        if (C.owSpeed > 150) out.push(F(1, "outer_wall_speed", C.owSpeed + " mm/s", "100–150 mm/s", ["Przy szybkiej ścianie szew jest bardziej widoczny.", "The seam shows more with a fast outer wall."], W.spd));
        out.push(F(0, null, "—", ["narzędzie malowania szwu", "seam painting tool"], ["Możesz przenieść szew w niewidoczne miejsce.", "You can move the seam somewhere hidden."], W.tools, ["Malowanie szwu", "Seam painting"]));
        return out;
      } },
    { id: "topSurface", name: ["Dziury lub „poduszki” na górze", "Holes or pillowing on top"],
      look: ["Na płaskiej górze widać wypełnienie, wybrzuszenia albo przerwy.", "Infill shows through the flat top, with bumps or gaps."],
      rules: (C) => {
        const out = [];
        if (C.g("top_shell_layers") * C.lh < 0.8 || C.g("top_shell_layers") < 4) out.push(F(2, "top_shell_layers", C.g("top_shell_layers"), Math.max(5, Math.ceil(1 / C.lh)), ["Za mało warstw górnych, żeby przykryć wypełnienie.", "Too few top layers to cover the infill."], W.str));
        if (C.g("sparse_infill_density") < 12) out.push(F(2, "sparse_infill_density", pct(C, "sparse_infill_density"), "15%", ["Przy rzadkim wypełnieniu górne warstwy nie mają się na czym oprzeć.", "With sparse infill the top layers have little to rest on."], W.str));
        if (C.g("top_surface_speed") > 200) out.push(F(1, "top_surface_speed", C.g("top_surface_speed") + " mm/s", "150 mm/s", ["Wolniejsza góra jest gładsza.", "A slower top is smoother."], W.spd));
        if (C.s("ironing_type") === "no ironing") out.push(F(0, "ironing_type", "no ironing", "top", ["Prasowanie wygładza płaskie góry kosztem czasu.", "Ironing smooths flat tops at the cost of time."], W.q));
        return out;
      } },
    { id: "ringing", name: ["Echa przy krawędziach (ringing)", "Ringing / ghosting"],
      look: ["Faliste powtórzenia za narożnikami i otworami.", "Wavy echoes after corners and holes."],
      rules: (C) => {
        const out = [];
        if (C.g("outer_wall_acceleration") > 5000) out.push(F(2, "outer_wall_acceleration", C.g("outer_wall_acceleration") + " mm/s²", "3000–5000 mm/s²", ["Duże przyspieszenia wzbudzają drgania.", "High acceleration excites vibration."], W.spd));
        if (C.owSpeed > 150) out.push(F(2, "outer_wall_speed", C.owSpeed + " mm/s", "100–150 mm/s", ["Szybsza ściana zewnętrzna mocniej pokazuje drgania.", "A faster outer wall shows vibration more."], W.spd));
        out.push(hw(0, ["Mechanika", "Mechanics"], ["kalibracja drgań, napięcie pasków, stabilne podłoże", "vibration calibration, belt tension, a solid surface"], ["Echa zależą też od drukarki i stołu, na którym stoi.", "Ringing also depends on the printer and what it stands on."]));
        return out;
      } },
    { id: "bridges", name: ["Zwisające mosty", "Sagging bridges"],
      look: ["Linie między podporami zwisają lub się rwą.", "Lines between supports sag or break."],
      rules: (C) => {
        const out = [];
        if (C.g("bridge_speed") > 50) out.push(F(1, "bridge_speed", C.g("bridge_speed") + " mm/s", "25–50 mm/s", ["Wolniejszy most ma czas zastygnąć.", "A slower bridge has time to set."], W.spd));
        if (C.g("bridge_flow") > 1.05 || C.g("bridge_flow") < 0.85) out.push(F(1, "bridge_flow", C.g("bridge_flow"), "0.9–1", ["Niewłaściwy przepływ na moście.", "Wrong flow on bridges."], W.q));
        if (C.s("thick_bridges") === "0") out.push(F(1, "thick_bridges", "0", ["1 (dla długich mostów)", "1 (for long bridges)"], ["Grubsze linie mostu są sztywniejsze.", "Thicker bridge lines are stiffer."], W.q));
        if (C.mk === "PLA" && C.has("overhang_fan_speed") && C.g("overhang_fan_speed") < 100) out.push(F(2, "overhang_fan_speed", pct(C, "overhang_fan_speed"), "100%", ["Mosty z PLA potrzebują pełnego nawiewu.", "PLA bridges need full cooling."], W.cool));
        return out;
      } },
    { id: "banding", name: ["Pasy i nierówne warstwy", "Banding, uneven layers"],
      look: ["Poziome pasy o innym połysku lub grubości.", "Horizontal bands with a different sheen or thickness."],
      rules: (C) => {
        const out = [];
        if (C.vlh && C.vlh.max - C.vlh.min > 0.08) out.push(F(2, "layer_height", `${f2(C.vlh.min)}–${f2(C.vlh.max)} mm`, ["wygładź profil (Smooth) albo stała warstwa", "smooth the profile or use a fixed height"], ["Zmiana wysokości warstwy zmienia przepływ i połysk, co widać jako pasy.", "Changing layer height changes flow and sheen, which shows as bands."], W.q,
          ["Zmienna wysokość warstwy", "Variable layer height"]));
        for (const f of C.flows) if (C.limit > 0 && f.flow > C.limit) out.push(F(1, f.key, r1(f.flow) + " mm³/s", `≤ ${r1(C.limit)} mm³/s`, ["Na grubszych warstwach slicer zwalnia ten element, więc prędkość zmienia się z warstwy na warstwę.", "On thicker layers the slicer slows this feature, so speed changes from layer to layer."], W.spd,
          [`${tx(f.name)}: limit przepływu`, `${tx(f.name)}: flow limit`]));
        if (C.g("slow_down_layer_time") > 10) out.push(F(1, "slow_down_layer_time", C.g("slow_down_layer_time") + " s", "4–8 s", ["Na małych przekrojach drukarka mocno zwalnia, co zmienia wygląd warstw.", "Small cross-sections slow down a lot, changing how layers look."], W.cool));
        out.push(hw(0, ["Filament i oś Z", "Filament and Z axis"], ["sprawdź średnicę filamentu i smarowanie osi Z", "check filament diameter and Z-axis lubrication"], ["Regularne pasy co kilka mm wskazują zwykle na mechanikę.", "Bands repeating every few mm usually point to mechanics."]));
        return out;
      } },
    { id: "weak", name: ["Kruche wydruki, rozwarstwianie", "Brittle prints, layer splitting"],
      look: ["Model pęka wzdłuż warstw, wystające elementy łatwo się łamią.", "Parts split along layers, protrusions snap easily."],
      rules: (C) => {
        const out = [];
        if (C.g("wall_loops") < 3) out.push(F(2, "wall_loops", C.g("wall_loops"), "3–4", ["Ściany dają większość wytrzymałości.", "Walls carry most of the strength."], W.str));
        if (C.g("sparse_infill_density") < 15) out.push(F(2, "sparse_infill_density", pct(C, "sparse_infill_density"), "15–20%", ["Rzadkie wypełnienie słabo łączy ścianki.", "Sparse infill ties the walls together poorly."], W.str));
        if (C.mat?.fanHigh && C.g("fan_max_speed") > C.mat.fanHigh) out.push(F(2, "fan_max_speed", pct(C, "fan_max_speed"), "≤ " + C.mat.fanHigh + "%", [`Mocny nawiew osłabia sklejanie warstw ${C.mk}.`, `Strong cooling weakens ${C.mk} layer bonding.`], W.cool));
        if (C.lhMax > 0.24) out.push(F(1, "layer_height", f2(C.lhMax) + " mm", "0.2 mm", ["Grube warstwy słabiej się sklejają.", "Thick layers bond less."], W.q));
        out.push(...common.temp(C, "low"), ...common.dry(C, 2));
        return out;
      } },
    { id: "elephant", name: ["Stopa słonia", "Elephant foot"],
      look: ["Dół modelu rozlany, szerszy niż reszta.", "The bottom flares out wider than the rest."],
      rules: (C) => {
        const out = [];
        if (C.has("elefant_foot_compensation") && C.g("elefant_foot_compensation") < 0.1) out.push(F(2, "elefant_foot_compensation", C.g("elefant_foot_compensation") + " mm", "0.15 mm", ["Kompensacja zwęża pierwsze warstwy.", "Compensation narrows the first layers."], W.q));
        out.push(...common.bed(C, "high"));
        return out;
      } },
    { id: "details", name: ["Topniejące drobne detale", "Melting small details"],
      look: ["Czubki, kolce i małe elementy zaokrąglone, rozmyte.", "Tips, spikes and small features come out rounded and soft."],
      rules: (C) => {
        const out = [], lt = C.mat ? C.mat.layerTime : 8;
        if (C.g("slow_down_layer_time") < lt - 1) out.push(F(2, "slow_down_layer_time", C.g("slow_down_layer_time") + " s", lt + " s", ["Małe warstwy drukują się za szybko i nie zdążą ostygnąć.", "Small layers print too fast to cool."], W.cool));
        if (C.mk === "PLA" && C.g("fan_max_speed") < 100) out.push(F(2, "fan_max_speed", pct(C, "fan_max_speed"), "100%", ["PLA na detalach potrzebuje pełnego nawiewu.", "PLA needs full cooling on details."], W.cool));
        out.push(...common.temp(C, "high"));
        out.push(F(0, null, "—", ["druga kopia małego elementu", "a second copy of the small part"], ["Dysza odchodzi wtedy od detalu i daje mu ostygnąć.", "The nozzle then leaves the detail and lets it cool."], W.plate, ["Kilka kopii na płycie", "Several copies on the plate"]));
        return out;
      } },
  ];

  /** Findings for the selected symptoms, de-duplicated and sorted by severity. */
  function run(C, ids) {
    return PROBLEMS.filter((p) => ids.includes(p.id)).map((p) => {
      const seen = new Set();
      const findings = p.rules(C).filter((f) => {
        const k = (f.key || "") + "|" + tx(f.label || "") + "|" + tx(f.why);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).map((f) => ({ ...f, src: f.key ? C.src(f.key) : null })).sort((a, b) => b.sev - a.sev);
      return { id: p.id, name: p.name, findings };
    });
  }

  return { overhangHist, context, run, PROBLEMS, tx };
})();
