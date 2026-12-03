/* Parser projektów 3MF: Bambu Studio / OrcaSlicer (Metadata/project_settings.config +
 * model_settings.config + slice_info.config) oraz podstawowo PrusaSlicer (Slic3r_PE*.config).
 *
 * Wynik: Project { id, fileName, slicer, global, nFil, userModified:Set, plates[], items[] }
 * item = { uid, kind: global|plate|object|part, label, plateId, effective: {key: {value, src}}, notes[] }
 * Kolejność nadpisywania: projekt (global) -> płyta -> obiekt -> część/modyfikator. */
"use strict";
const Parse3MF = (() => {
  // Klucze metadanych, które nie są ustawieniami druku.
  const NON_SETTING = new Set([
    "name", "matrix", "source_file", "source_object_id", "source_volume_id", "source_offset_x",
    "source_offset_y", "source_offset_z", "source_in_inches", "source_in_meters", "mesh_stat",
    "plater_id", "plater_name", "locked", "thumbnail_file", "thumbnail_no_light_file", "top_file",
    "pick_file", "pattern_file", "pattern_bbox_file", "index", "object_id", "instance_id",
    "identify_id", "volume_type", "modifier", "id", "label_object_enabled", "skipped",
  ]);
  const SRC = { g: "projekt", p: "płyta", o: "obiekt", c: "część" };

  let projectSeq = 0;
  const xml = (t) => (t ? new DOMParser().parseFromString(t, "application/xml") : null);
  const kids = (el, tag) => (el ? [...el.children].filter((c) => c.tagName === tag) : []);

  function metaMap(el) {
    const m = {};
    for (const md of kids(el, "metadata")) {
      const k = md.getAttribute("key");
      if (k != null) m[k] = md.getAttribute("value") ?? md.textContent;
    }
    return m;
  }
  const settingsOnly = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => !NON_SETTING.has(k)));

  function filamentCount(g) {
    for (const k of ["filament_colour", "filament_type", "filament_settings_id", "nozzle_temperature"]) {
      if (Array.isArray(g[k])) return g[k].length;
    }
    return 1;
  }

  /** Globalne ustawienia -> płaskie wartości dla danego slotu filamentu (0-based). */
  function flatten(global, nFil, filIdx) {
    const out = {};
    for (const [k, v] of Object.entries(global)) {
      let val = v;
      if (Array.isArray(v)) {
        if (v.length === 1) val = v[0];
        else if (SettingsMeta.isFilamentKey(k) && v.length === nFil) val = v[Math.min(filIdx, v.length - 1)];
        else val = v.join(", ");
      }
      out[k] = { value: val == null ? "" : String(val), src: SRC.g };
    }
    return out;
  }

  function apply(base, overrides, src) {
    const out = { ...base };
    for (const [k, v] of Object.entries(overrides)) out[k] = { value: String(v), src };
    return out;
  }

  const filIdxOf = (ov, fallback) => {
    const e = parseInt(ov.extruder, 10);
    return Number.isFinite(e) && e > 0 ? e - 1 : fallback;
  };

  /** Rdzeń: buduje projekt z już wyciągniętych tekstów (używane też przez dane demo). */
  function build({ fileName, global, modelSettings, sliceInfo, layerRanges, variableLayers, thumbs, slicer }) {
    const id = ++projectSeq;
    const nFil = filamentCount(global);
    const userModified = new Set();
    for (const s of [].concat(global.different_settings_to_system || [])) {
      for (const k of String(s).split(";")) if (k.trim()) userModified.add(k.trim());
    }

    const p = { id, fileName, slicer, global, nFil, userModified, plates: [], items: [] };
    const baseEff = (fi) => flatten(global, nFil, fi);
    const uid = (s) => `${id}:${s}`;

    p.items.push({ uid: uid("g"), kind: "global", label: "Ustawienia projektu (globalne)", plateId: null, effective: baseEff(0), notes: [] });

    // --- slice_info: statystyki po pocięciu
    const sliceByPlate = {};
    const si = xml(sliceInfo);
    if (si) {
      for (const pl of si.querySelectorAll("config > plate")) {
        const m = metaMap(pl);
        sliceByPlate[m.index] = {
          prediction: +m.prediction || null,
          weight: +m.weight || null,
          supportUsed: m.support_used,
          filaments: [...pl.querySelectorAll("filament")].map((f) => ({
            id: f.getAttribute("id"), type: f.getAttribute("type"), color: f.getAttribute("color"),
            usedG: f.getAttribute("used_g"),
          })),
          warnings: [...pl.querySelectorAll("warning")].map((w) => w.getAttribute("msg") || w.getAttribute("error_code")),
        };
      }
    }

    // --- model_settings: obiekty, części, płyty
    const ms = xml(modelSettings);
    const objects = [];
    if (ms) {
      for (const [idx, o] of kids(ms.documentElement, "object").entries()) {
        const om = metaMap(o);
        objects.push({
          id: o.getAttribute("id"), index: idx + 1, name: om.name || `Obiekt ${o.getAttribute("id")}`,
          ov: settingsOnly(om),
          parts: [...kids(o, "part"), ...kids(o, "volume")].map((pt) => {
            const pm = metaMap(pt);
            return {
              id: pt.getAttribute("id") ?? pt.getAttribute("firstid"),
              subtype: pt.getAttribute("subtype") || pm.volume_type || (pm.modifier === "1" ? "modifier_part" : "normal_part"),
              name: pm.name || "część", ov: settingsOnly(pm),
            };
          }),
        });
      }
      for (const pl of kids(ms.documentElement, "plate")) {
        const m = metaMap(pl);
        const pid = m.plater_id || String(p.plates.length + 1);
        p.plates.push({
          id: pid, name: m.plater_name || "", ov: settingsOnly(m),
          objectIds: kids(pl, "model_instance").map((mi) => metaMap(mi).object_id),
          thumb: thumbs?.[pid] || null, slice: sliceByPlate[pid] || null,
        });
      }
    }

    // --- zakresy wysokości (modyfikatory warstw) i zmienna wysokość warstwy
    const rangesByIndex = {};
    const lr = xml(layerRanges);
    if (lr) {
      for (const o of lr.querySelectorAll("object")) {
        rangesByIndex[o.getAttribute("id")] = [...o.querySelectorAll("range")].map((r) => {
          const opts = [...r.querySelectorAll("option")].map((op) => `${op.getAttribute("opt_key")}=${op.textContent}`);
          return `Zakres Z ${r.getAttribute("min_z")}–${r.getAttribute("max_z")} mm: ${opts.join(", ")}`;
        });
      }
    }
    const varLayerIdx = new Set();
    for (const line of (variableLayers || "").split(/\r?\n/)) {
      const m = /^object_id=(\d+)\|/.exec(line);
      if (m) varLayerIdx.add(m[1]);
    }

    const plateOf = (oid) => p.plates.find((pl) => pl.objectIds.includes(oid));
    const plateLabel = (pl) => `Płyta ${pl.id}${pl.name ? ` „${pl.name}”` : ""}`;

    for (const pl of p.plates) {
      p.items.push({
        uid: uid(`p${pl.id}`), kind: "plate", label: plateLabel(pl), plateId: pl.id,
        effective: apply(baseEff(0), pl.ov, SRC.p), notes: plateNotes(pl),
      });
      for (const o of objects.filter((ob) => pl.objectIds.includes(ob.id))) addObject(o, pl);
    }
    for (const o of objects.filter((ob) => !plateOf(ob.id))) addObject(o, null);

    function addObject(o, pl) {
      if (p.items.some((it) => it.objId === o.id)) return; // obiekt na kilku płytach – raz
      const fi = filIdxOf(o.ov, filIdxOf(pl?.ov || {}, 0));
      let eff = apply(baseEff(fi), pl?.ov || {}, SRC.p);
      eff = apply(eff, o.ov, SRC.o);
      const notes = [...(rangesByIndex[o.index] || [])];
      if (varLayerIdx.has(String(o.index))) notes.push("Zmienna wysokość warstwy (layer height profile) — włączona");
      p.items.push({
        uid: uid(`o${o.id}`), kind: "object", objId: o.id, label: o.name, plateId: pl?.id ?? null,
        effective: eff, notes,
      });
      for (const pt of o.parts) {
        const isMod = pt.subtype && pt.subtype !== "normal_part";
        if (!isMod && !Object.keys(pt.ov).length) continue;
        const pfi = filIdxOf(pt.ov, fi);
        let peff = pfi !== fi ? apply(apply(baseEff(pfi), pl?.ov || {}, SRC.p), o.ov, SRC.o) : eff;
        peff = apply(peff, pt.ov, SRC.c);
        const kindLabel = { modifier_part: "Modyfikator", negative_part: "Część ujemna", support_blocker: "Bloker podpór", support_enforcer: "Wymuszenie podpór" }[pt.subtype] || "Część";
        p.items.push({
          uid: uid(`o${o.id}c${pt.id}`), kind: "part", label: `${kindLabel}: ${pt.name}`, parentLabel: o.name,
          plateId: pl?.id ?? null, effective: peff, notes: [],
        });
      }
    }

    // Wyliczona temperatura stołu dla faktycznie wybranej płyty.
    const BED = [[/textured cool/i, "textured_cool_plate_temp"], [/supertack/i, "supertack_plate_temp"],
      [/textured/i, "textured_plate_temp"], [/cool/i, "cool_plate_temp"], [/eng/i, "eng_plate_temp"],
      [/high temp|smooth|pei/i, "hot_plate_temp"]];
    for (const it of p.items) {
      const bed = it.effective.curr_bed_type?.value;
      const hit = bed && BED.find(([re]) => re.test(bed));
      if (!hit) continue;
      for (const [suffix, dst] of [["", "bed_temp_effective"], ["_initial_layer", "bed_temp_initial_layer_effective"]]) {
        const v = it.effective[hit[1] + suffix];
        if (v) it.effective[dst] = { value: v.value, src: v.src };
      }
    }

    function plateNotes(pl) {
      const n = [];
      const s = pl.slice;
      if (s) {
        if (s.prediction) n.push(`Czas druku (z pocięcia): ${fmtTime(s.prediction)}`);
        if (s.weight) n.push(`Masa: ${s.weight} g`);
        for (const w of s.warnings) n.push(`⚠ Ostrzeżenie slicera: ${w}`);
      }
      return n;
    }
    return p;
  }

  function fmtTime(sec) {
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? `${h} h ${m} min` : `${m} min`;
  }

  function parsePrusaIni(t) {
    const g = {};
    for (const line of t.split(/\r?\n/)) {
      const m = /^;\s*([\w]+)\s*=\s?(.*)$/.exec(line);
      if (!m) continue;
      const v = m[2];
      g[m[1]] = SettingsMeta.isFilamentKey(m[1]) && v.includes(";") ? v.split(";") : v;
    }
    return g;
  }

  /** Prusa model config -> struktura zgodna z model_settings Bambu (bez płyt). */
  function prusaModelToBambu(t) {
    const d = xml(t);
    if (!d) return null;
    const out = document.implementation.createDocument(null, "config");
    for (const o of d.querySelectorAll("object")) {
      const no = out.createElement("object");
      no.setAttribute("id", o.getAttribute("id"));
      for (const md of kids(o, "metadata")) no.appendChild(md.cloneNode());
      for (const v of kids(o, "volume")) {
        const nv = out.createElement("part");
        nv.setAttribute("id", v.getAttribute("firstid"));
        for (const md of kids(v, "metadata")) nv.appendChild(md.cloneNode());
        no.appendChild(nv);
      }
      out.documentElement.appendChild(no);
    }
    return new XMLSerializer().serializeToString(out);
  }

  async function fromFile(file) {
    const zip = await Zip.open(await file.arrayBuffer());
    const text = (n) => zip.text(n);
    let global, modelSettings, slicer;

    const ps = await text("Metadata/project_settings.config");
    if (ps) {
      global = JSON.parse(ps);
      modelSettings = await text("Metadata/model_settings.config");
      slicer = global.version ? `${/orca/i.test(global.from || "") ? "OrcaSlicer" : "Bambu Studio"} ${global.version}` : "Bambu Studio / Orca";
    } else {
      const pr = await text("Metadata/Slic3r_PE.config");
      if (!pr) throw new Error("Brak ustawień slicera w pliku (to tylko geometria 3MF? Zapisz projekt w slicerze jako „Projekt”, nie „Eksport 3MF”).");
      global = parsePrusaIni(pr);
      const pm = await text("Metadata/Slic3r_PE_model.config");
      modelSettings = pm ? prusaModelToBambu(pm) : null;
      const gen = /generated by (.*)$/m.exec(pr);
      slicer = gen ? gen[1].trim() : "PrusaSlicer";
    }

    const sliceInfo = await text("Metadata/slice_info.config");
    if (!slicer.includes("Bambu") && sliceInfo && /BBL|Bambu/i.test(sliceInfo)) slicer += " (Bambu)";
    const thumbs = {};
    for (const n of zip.names()) {
      const m = /^Metadata\/plate_(\d+)\.png$/i.exec(n);
      if (m) thumbs[m[1]] = URL.createObjectURL(new Blob([await zip.read(n)], { type: "image/png" }));
    }
    return build({
      fileName: file.name, global, modelSettings, sliceInfo, slicer, thumbs,
      layerRanges: (await text("Metadata/layer_config_ranges.xml")) || (await text("Metadata/Prusa_Slicer_layer_config_ranges.xml")),
      variableLayers: (await text("Metadata/layer_heights_profile.txt")) || (await text("Metadata/Slic3r_PE_layer_heights_profile.txt")),
    });
  }

  return { fromFile, build, fmtTime };
})();
