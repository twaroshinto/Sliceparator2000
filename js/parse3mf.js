/* 3MF project parser: Bambu Studio / OrcaSlicer (Metadata/project_settings.config +
 * model_settings.config + slice_info.config) and basic PrusaSlicer (Slic3r_PE*.config).
 *
 * Result: Project { id, fileName, slicer, global, nFil, userModified:Set, plates[], objects[], items[], loadGeometry() }
 * item = { uid, kind: global|plate|object|part, label, plateId, objId?, partId?, partKind?, effective: {key: {value, src}}, notes[] }
 * Override order: project (g) -> plate (p) -> object (o) -> part/modifier (c).
 * Language-neutral: notes are {k, ...} records and sources are codes; the UI translates them. */
"use strict";
const Parse3MF = (() => {
  // Metadata keys that are not print settings.
  const NON_SETTING = new Set([
    "name", "matrix", "source_file", "source_object_id", "source_volume_id", "source_offset_x",
    "source_offset_y", "source_offset_z", "source_in_inches", "source_in_meters", "mesh_stat",
    "plater_id", "plater_name", "locked", "thumbnail_file", "thumbnail_no_light_file", "top_file",
    "pick_file", "pattern_file", "pattern_bbox_file", "index", "object_id", "instance_id",
    "identify_id", "volume_type", "modifier", "id", "label_object_enabled", "skipped",
  ]);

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

  /** Index of a filament slot's value in a per-filament array of length `len`, or -1.
   *  Newer Bambu Studio files keep several values per filament, one per extruder variant
   *  (e.g. "Direct Drive Standard" / "Direct Drive High Flow"): filament_self_index and
   *  filament_extruder_variant say which entry belongs to which filament and variant. */
  function filSlotIndexer(global, nFil) {
    const list = (k) => [].concat(global[k] ?? []);
    const self = list("filament_self_index"), variant = list("filament_extruder_variant");
    const fmap = list("filament_map"), etype = list("extruder_type"), vol = list("nozzle_volume_type");
    return (fi, len) => {
      if (len === nFil) return Math.min(fi, len - 1);
      if (len > nFil && len === self.length && len === variant.length) {
        const ext = parseInt(fmap[fi], 10) || 1;
        const want = etype[ext - 1] && vol[ext - 1] ? `${etype[ext - 1]} ${vol[ext - 1]}` : null;
        const own = self.map((x, i) => (parseInt(x, 10) === fi + 1 ? i : -1)).filter((i) => i >= 0);
        const hit = own.find((i) => variant[i] === want);
        if (hit !== undefined) return hit;
        if (own.length) return own[0];
      }
      if (len > nFil && len % nFil === 0) return fi * (len / nFil);
      return -1;
    };
  }

  /** Global settings -> flat values for a given filament slot (0-based). */
  function flatten(global, nFil, filIdx, slotOf = filSlotIndexer(global, nFil)) {
    const out = {};
    for (const [k, v] of Object.entries(global)) {
      let val = v;
      if (Array.isArray(v)) {
        const si = v.length > 1 && SettingsMeta.isFilamentKey(k) ? slotOf(filIdx, v.length) : -1;
        if (v.length === 1) val = v[0];
        else if (si >= 0) val = v[si];
        else val = v.join(", ");
      }
      out[k] = { value: val == null ? "" : String(val), src: "g" };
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

  // Effective bed temperature for the selected plate type.
  const BED = [[/textured cool/i, "textured_cool_plate_temp"], [/supertack/i, "supertack_plate_temp"],
    [/textured/i, "textured_plate_temp"], [/cool/i, "cool_plate_temp"], [/eng/i, "eng_plate_temp"],
    [/high temp|smooth|pei/i, "hot_plate_temp"]];
  function addDerived(eff) {
    Deps.addCalculated(eff);
    const bed = eff.curr_bed_type?.value;
    const hit = bed && BED.find(([re]) => re.test(bed));
    if (!hit) return eff;
    for (const [suffix, dst] of [["", "bed_temp_effective"], ["_initial_layer", "bed_temp_initial_layer_effective"]]) {
      const v = eff[hit[1] + suffix];
      if (v) eff[dst] = { value: v.value, src: v.src };
    }
    return eff;
  }

  /** Core: builds a project from already-extracted texts (also used by the demo). */
  function build({ fileName, global, modelSettings, sliceInfo, layerRanges, variableLayers, thumbs, slicer, geometry, source, buildOrder }) {
    const id = ++projectSeq;
    const nFil = filamentCount(global);
    const userModified = new Set();
    for (const s of [].concat(global.different_settings_to_system || [])) {
      for (const k of String(s).split(";")) if (k.trim()) userModified.add(k.trim());
    }

    // source: {zip, projectSettings, modelSettings} — only for Bambu/Orca files, enables writing a modified 3MF
    const filSlot = filSlotIndexer(global, nFil);
    const p = { id, fileName, slicer, global, nFil, filSlot, userModified, plates: [], objects: [], items: [], source: source || null };
    const baseEff = (fi) => flatten(global, nFil, fi, filSlot);
    const uid = (s) => `${id}:${s}`;

    p.items.push({ uid: uid("g"), kind: "global", label: "", plateId: null, filIdx: 0, effective: addDerived(baseEff(0)), notes: [] });

    // --- slice_info: stats after slicing
    const sliceByPlate = {};
    const si = xml(sliceInfo);
    if (si) {
      for (const pl of si.querySelectorAll("config > plate")) {
        const m = metaMap(pl);
        sliceByPlate[m.index] = {
          prediction: +m.prediction || null,
          weight: +m.weight || null,
          warnings: [...pl.querySelectorAll("warning")].map((w) => w.getAttribute("msg") || w.getAttribute("error_code")),
        };
      }
    }

    // --- model_settings: objects, parts, plates
    const ms = xml(modelSettings);
    if (ms) {
      for (const [idx, o] of kids(ms.documentElement, "object").entries()) {
        const om = metaMap(o);
        p.objects.push({
          id: o.getAttribute("id"), index: idx + 1, name: om.name || `#${o.getAttribute("id")}`,
          ov: settingsOnly(om),
          parts: [...kids(o, "part"), ...kids(o, "volume")].map((pt, i) => {
            const pm = metaMap(pt);
            return {
              id: pt.getAttribute("id") ?? pt.getAttribute("firstid") ?? String(i + 1), index: i,
              subtype: pt.getAttribute("subtype") || pm.volume_type || (pm.modifier === "1" ? "modifier_part" : "normal_part"),
              name: pm.name || "", ov: settingsOnly(pm),
            };
          }),
        });
      }
      for (const pl of kids(ms.documentElement, "plate")) {
        const m = metaMap(pl);
        const pid = m.plater_id || String(p.plates.length + 1);
        const instances = kids(pl, "model_instance").map((mi) => {
          const mm = metaMap(mi);
          return { objId: mm.object_id, inst: +mm.instance_id || 0 };
        });
        p.plates.push({
          id: pid, name: m.plater_name || "", ov: settingsOnly(m), instances,
          objectIds: [...new Set(instances.map((i) => i.objId))],
          thumb: thumbs?.[pid] || null, slice: sliceByPlate[pid] || null,
        });
      }
    }

    // --- height range modifiers and variable layer height (indexed by object order, 1-based)
    const rangesByIndex = {};
    const lr = xml(layerRanges);
    if (lr) {
      for (const o of lr.querySelectorAll("object")) {
        rangesByIndex[o.getAttribute("id")] = [...o.querySelectorAll("range")].map((r) => ({
          k: "range", min: r.getAttribute("min_z"), max: r.getAttribute("max_z"),
          v: [...r.querySelectorAll("option")].map((op) => `${op.getAttribute("opt_key")}=${op.textContent}`).join(", "),
        }));
      }
    }
    // object_id=N|z;h;z;h… — keep the range of layer heights for each object
    const varLayers = new Map();
    for (const line of (variableLayers || "").split(/\r?\n/)) {
      const m = /^object_id=(\d+)\|(.*)$/.exec(line);
      if (!m) continue;
      const h = m[2].split(";").filter((x, i) => i % 2 && x !== "").map(Number).filter((x) => x > 0);
      varLayers.set(m[1], h.length ? { min: Math.min(...h), max: Math.max(...h) } : null);
    }

    const plateOf = (oid) => p.plates.find((pl) => pl.objectIds.includes(oid));

    for (const pl of p.plates) {
      const notes = [];
      if (pl.slice?.prediction) notes.push({ k: "time", v: pl.slice.prediction });
      if (pl.slice?.weight) notes.push({ k: "weight", v: pl.slice.weight });
      for (const w of pl.slice?.warnings || []) notes.push({ k: "warn", v: w });
      p.items.push({
        uid: uid(`p${pl.id}`), kind: "plate", label: pl.name, plateId: pl.id, filIdx: 0,
        effective: addDerived(apply(baseEff(0), pl.ov, "p")), notes,
      });
      for (const o of p.objects.filter((ob) => pl.objectIds.includes(ob.id))) addObject(o, pl);
    }
    for (const o of p.objects.filter((ob) => !plateOf(ob.id))) addObject(o, null);

    function addObject(o, pl) {
      if (p.items.some((it) => it.objId === o.id)) return; // object on several plates – once
      const fi = filIdxOf(o.ov, filIdxOf(pl?.ov || {}, 0));
      o.filIdx = fi;
      let eff = apply(baseEff(fi), pl?.ov || {}, "p");
      eff = apply(eff, o.ov, "o");
      // Height ranges and layer profiles are numbered in the slicer's object order = order of <build> items
      // in 3D/3dmodel.model, which can differ from the order in model_settings.config.
      const bi = buildOrder?.indexOf(o.id) ?? -1;
      const ix = String(bi >= 0 ? bi + 1 : o.index);
      const notes = [...(rangesByIndex[ix] || [])];
      if (varLayers.has(ix)) { notes.push({ k: "varlayer" }); o.vlh = varLayers.get(ix); }
      p.items.push({
        uid: uid(`o${o.id}`), kind: "object", objId: o.id, label: o.name, plateId: pl?.id ?? null, filIdx: fi,
        effective: addDerived(eff), notes,
      });
      for (const pt of o.parts) {
        const pfi = filIdxOf(pt.ov, fi);
        pt.filIdx = pfi;
        const isMod = pt.subtype && pt.subtype !== "normal_part";
        if (!isMod && !Object.keys(pt.ov).length) continue;
        let peff = pfi !== fi ? apply(apply(baseEff(pfi), pl?.ov || {}, "p"), o.ov, "o") : eff;
        peff = apply(peff, pt.ov, "c");
        p.items.push({
          uid: uid(`o${o.id}c${pt.id}`), kind: "part", partKind: pt.subtype || "normal_part", label: pt.name,
          parentLabel: o.name, objId: o.id, partId: pt.id, plateId: pl?.id ?? null, filIdx: pfi,
          effective: addDerived(peff), notes: [],
        });
      }
    }

    // Geometry is loaded lazily (big meshes) and cached.
    let geomPromise = null;
    p.loadGeometry = () => (geomPromise ||= Promise.resolve().then(() => (typeof geometry === "function" ? geometry(p) : geometry || null)));
    return p;
  }

  // ---------------------------------------------------------------- geometry
  const ATTR = /([\w:]+)="([^"]*)"/g;
  const attrs = (s) => { const o = {}; for (const m of s.matchAll(ATTR)) o[m[1]] = m[2]; return o; };
  const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  function parseTransform(s) {
    if (!s) return IDENT;
    const n = s.trim().split(/\s+/).map(Number);
    return n.length === 12 && n.every(Number.isFinite) ? n : IDENT;
  }
  /** Row-vector 3MF matrices: p' = p · A · B. */
  function compose(A, B) {
    const C = new Array(12);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        let s = r === 3 ? B[9 + c] : 0;
        for (let k = 0; k < 3; k++) s += A[r * 3 + k] * B[k * 3 + c];
        C[r * 3 + c] = s;
      }
    }
    return C;
  }

  const VERT_FAST = /<vertex\s+x="([^"]*)"\s+y="([^"]*)"\s+z="([^"]*)"/g;
  const TRI_FAST = /<triangle\s+v1="(\d+)"\s+v2="(\d+)"\s+v3="(\d+)"/g;
  function parseMesh(body) {
    const pos = [];
    for (const m of body.matchAll(VERT_FAST)) pos.push(+m[1], +m[2], +m[3]);
    if (!pos.length) for (const m of body.matchAll(/<vertex\b([^>]*)>/g)) { const a = attrs(m[1]); pos.push(+a.x, +a.y, +a.z); }
    const idx = [];
    for (const m of body.matchAll(TRI_FAST)) idx.push(+m[1], +m[2], +m[3]);
    if (!idx.length) for (const m of body.matchAll(/<triangle\b([^>]*)>/g)) { const a = attrs(m[1]); idx.push(+a.v1, +a.v2, +a.v3); }
    return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
  }

  /** Parses a .model file into {objs: Map(id -> {mesh?, comps[]}), items[]}. */
  function parseModel(text) {
    const objs = new Map();
    for (const m of text.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) {
      const a = attrs(m[1]);
      const body = m[2];
      const comps = [...body.matchAll(/<component\b([^>]*?)\/?>/g)].map((c) => {
        const ca = attrs(c[1]);
        return { objectid: ca.objectid, path: ca["p:path"] || ca.path || null, transform: parseTransform(ca.transform) };
      });
      objs.set(a.id, { mesh: body.includes("<mesh") ? parseMesh(body) : null, comps });
    }
    const build = /<build\b[^>]*>([\s\S]*?)<\/build>/.exec(text);
    const items = build ? [...build[1].matchAll(/<item\b([^>]*?)\/?>/g)].map((it) => {
      const a = attrs(it[1]);
      return { objectid: a.objectid, transform: parseTransform(a.transform) };
    }) : [];
    return { objs, items };
  }

  const MAX_TRIS = 350000;

  async function geometryFromZip(zip, p) {
    const rels = (await zip.text("_rels/.rels")) || "";
    const rootPath = (/Target="\/?([^"]+\.model)"/i.exec(rels)?.[1]) || "3D/3dmodel.model";
    const rootText = await zip.text(rootPath);
    if (!rootText) return null;
    const root = parseModel(rootText);
    const files = new Map([[rootPath.toLowerCase(), root.objs]]);
    async function objsOf(path) {
      if (!path) return root.objs;
      const k = path.replace(/^\//, "").toLowerCase();
      if (!files.has(k)) { const t = await zip.text(k); files.set(k, t ? parseModel(t).objs : new Map()); }
      return files.get(k);
    }

    // Per root object: list of {partId, mesh, M}
    const partsByObj = new Map();
    async function partsOf(objectid) {
      if (partsByObj.has(objectid)) return partsByObj.get(objectid);
      const o = root.objs.get(objectid);
      const out = [];
      if (o?.mesh) out.push({ partId: null, mesh: o.mesh, M: IDENT });
      for (const [ci, c] of (o?.comps || []).entries()) {
        const sub = (await objsOf(c.path)).get(c.objectid);
        if (sub?.mesh) out.push({ partId: c.objectid, partIndex: ci, mesh: sub.mesh, M: c.transform });
      }
      partsByObj.set(objectid, out);
      return out;
    }

    // Instance numbering per object (order of build items).
    const instCount = {};
    const instances = [];
    for (const it of root.items) {
      const n = instCount[it.objectid] = (instCount[it.objectid] ?? -1) + 1;
      instances.push({ ...it, inst: n, parts: await partsOf(it.objectid) });
    }
    // Object settings may be keyed by id (Bambu/Orca) or only by order (others).
    const objById = new Map(p.objects.map((o) => [o.id, o]));
    const rootIds = [...new Set(root.items.map((i) => i.objectid))];
    const objFor = (rid) => objById.get(rid) || p.objects[rootIds.indexOf(rid)] || null;

    let total = 0;
    for (const ins of instances) for (const pt of ins.parts) total += pt.mesh.idx.length / 3;
    const stride = Math.max(1, Math.ceil(total / MAX_TRIS));

    const colors = [].concat(p.global.filament_colour || p.global.extruder_colour || []);
    const plates = new Map();
    const plateKeyOf = (objId, inst) => {
      if (!p.plates.length) return "all";
      const pl = p.plates.find((x) => x.instances.some((i) => i.objId === objId && i.inst === inst))
        || p.plates.find((x) => x.objectIds.includes(objId));
      return pl ? pl.id : null;
    };

    for (const ins of instances) {
      const obj = objFor(ins.objectid);
      const objId = obj?.id ?? ins.objectid;
      const key = plateKeyOf(objId, ins.inst);
      if (key == null) continue;
      if (!plates.has(key)) plates.set(key, []);
      for (const pt of ins.parts) {
        const part = obj?.parts.find((x) => x.id === pt.partId) || (pt.partIndex != null ? obj?.parts[pt.partIndex] : null);
        const M = compose(pt.M, ins.transform);
        const { pos, idx } = pt.mesh;
        const ntri = Math.floor(idx.length / 3 / stride);
        const tris = new Float32Array(ntri * 9);
        let o = 0;
        for (let t = 0; t < ntri; t++) {
          const base = t * stride * 3;
          for (let v = 0; v < 3; v++) {
            const i = idx[base + v] * 3;
            const x = pos[i], y = pos[i + 1], z = pos[i + 2];
            tris[o++] = x * M[0] + y * M[3] + z * M[6] + M[9];
            tris[o++] = x * M[1] + y * M[4] + z * M[7] + M[10];
            tris[o++] = x * M[2] + y * M[5] + z * M[8] + M[11];
          }
        }
        const fi = part?.filIdx ?? obj?.filIdx ?? 0;
        plates.get(key).push({
          objId, partId: part?.id ?? null, subtype: part?.subtype || "normal_part",
          name: part?.name || obj?.name || objId, objName: obj?.name || objId,
          color: colors[fi] || "#9aa3b2", tris,
        });
      }
    }
    return { plates, stride };
  }

  // ---------------------------------------------------------------- files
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

  /** Prusa model config -> structure compatible with Bambu model_settings (no plates). */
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
    let global, modelSettings, slicer, source = null;

    const ps = await text("Metadata/project_settings.config");
    if (ps) {
      global = JSON.parse(ps);
      modelSettings = await text("Metadata/model_settings.config");
      slicer = global.version ? `${/orca/i.test(global.from || "") ? "OrcaSlicer" : "Bambu Studio"} ${global.version}` : "Bambu Studio / Orca";
      source = { zip, projectSettings: ps, modelSettings };
    } else {
      const pr = await text("Metadata/Slic3r_PE.config");
      if (!pr) throw new Error("errNoSettings");
      global = parsePrusaIni(pr);
      const pm = await text("Metadata/Slic3r_PE_model.config");
      modelSettings = pm ? prusaModelToBambu(pm) : null;
      const gen = /generated by (.*)$/m.exec(pr);
      slicer = gen ? gen[1].trim() : "PrusaSlicer";
    }

    const thumbs = {};
    for (const n of zip.names()) {
      const m = /^Metadata\/plate_(\d+)\.png$/i.exec(n);
      if (m) thumbs[m[1]] = URL.createObjectURL(new Blob([await zip.read(n)], { type: "image/png" }));
    }
    // Object order of the <build> section (the build block sits at the end of the root model)
    let buildOrder = null;
    const rels = (await text("_rels/.rels")) || "";
    const root = await text((/Target="\/?([^"]+\.model)"/i.exec(rels)?.[1]) || "3D/3dmodel.model");
    const b = root ? /<build\b[^>]*>([\s\S]*?)<\/build>/.exec(root.slice(root.lastIndexOf("<build"))) : null;
    if (b) buildOrder = [...new Set([...b[1].matchAll(/<item\b[^>]*?\bobjectid="([^"]+)"/g)].map((m) => m[1]))];
    return build({
      fileName: file.name, global, modelSettings, slicer, thumbs, buildOrder,
      sliceInfo: await text("Metadata/slice_info.config"),
      layerRanges: (await text("Metadata/layer_config_ranges.xml")) || (await text("Metadata/Prusa_Slicer_layer_config_ranges.xml")),
      variableLayers: (await text("Metadata/layer_heights_profile.txt")) || (await text("Metadata/Slic3r_PE_layer_heights_profile.txt")),
      geometry: (p) => geometryFromZip(zip, p),
      source,
    });
  }

  return { fromFile, build, BED };
})();
