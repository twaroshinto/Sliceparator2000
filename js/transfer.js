/* Transfer selected settings from a source item to a target item and write a modified 3MF.
 * Bambu Studio / Orca rules: per-object and per-part overrides only exist for process settings;
 * filament, printer and preset ids live in project_settings.config (whole project);
 * a few keys (bed type, print sequence…) are plate settings. */
"use strict";
const Transfer = (() => {
  const GLOBAL_ONLY = /^(machine_|printer_|nozzle_diameter|nozzle_type|nozzle_volume|nozzle_height|extruder_|bed_custom|bed_exclude|gcode_flavor|printable_|thumbnails|host_|print_host|filament_settings_id|print_settings_id|printer_settings_id|version$|from$|name$|inherits|compatible_|different_settings_to_system|chamber_temperatures|auxiliary_fan|support_chamber|support_air_filtration)/;
  const PLATE_KEYS = new Set(["curr_bed_type", "print_sequence", "first_layer_print_sequence", "other_layers_print_sequence",
    "other_layers_print_sequence_nums", "spiral_mode", "filament_map", "filament_map_mode"]);
  const DERIVED = { bed_temp_effective: "", bed_temp_initial_layer_effective: "_initial_layer" };

  const canWrite = (item) => !!item?.project?.source;

  /** @returns [{key, srcKey, value, prev, level: g|p|o|objs|c, filIdx, wide}] and skipped keys */
  function plan(src, dst, keys) {
    const out = [], skipped = [];
    for (const srcKey of keys) {
      const value = src.effective[srcKey]?.value;
      if (value === undefined) { skipped.push(srcKey); continue; }
      let key = srcKey;
      if (srcKey in DERIVED) {
        const bed = dst.effective.curr_bed_type?.value;
        const hit = bed && Parse3MF.BED.find(([re]) => re.test(bed));
        if (!hit) { skipped.push(srcKey); continue; }
        key = hit[1] + DERIVED[srcKey];
      }
      const fil = SettingsMeta.isFilamentKey(key);
      let level;
      if (dst.kind === "global" || fil || GLOBAL_ONLY.test(key)) level = "g";
      else if (PLATE_KEYS.has(key)) level = dst.plateId != null ? "p" : "g";
      else if (dst.kind === "plate") level = "objs";
      else if (dst.kind === "object") level = "o";
      else level = "c";
      out.push({ key, srcKey, value, prev: dst.effective[key]?.value, level, filIdx: dst.filIdx || 0,
        fil, wide: level === "g" && dst.kind !== "global" });
    }
    return { entries: out, skipped };
  }

  function setGlobal(g, e, p) {
    const cur = g[e.key];
    if (Array.isArray(cur)) {
      if (e.fil && cur.length > 1) {
        // one entry per filament slot (and extruder variant): change only the target slot's active entry
        const i = p?.filSlot ? p.filSlot(e.filIdx, cur.length) : Math.min(e.filIdx, cur.length - 1);
        if (i >= 0) { cur[i] = e.value; return; }
      }
      const parts = e.value.split(", ");
      g[e.key] = parts.length === cur.length && cur.length > 1 ? parts : cur.map(() => e.value);
      if (!cur.length) g[e.key] = [e.value];
    } else g[e.key] = e.value;
  }

  // different_settings_to_system = [process, filament 1..n, printer]: keep the "modified" marker in the slicer
  function markModified(g, e, nFil) {
    const arr = g.different_settings_to_system;
    if (!Array.isArray(arr) || !arr.length) return;
    let idx = 0;
    if (e.fil) { if (arr.length < nFil + 2) return; idx = 1 + e.filIdx; }
    else if (/^(machine_|printer_|nozzle_|extruder_|bed_|gcode_flavor|printable_)/.test(e.key)) idx = arr.length - 1;
    const set = new Set(String(arr[idx] || "").split(";").filter(Boolean));
    set.add(e.key);
    arr[idx] = [...set].join(";");
  }

  function setMeta(doc, el, key, value) {
    const metas = [...el.children].filter((c) => c.tagName === "metadata");
    const md = metas.find((c) => c.getAttribute("key") === key);
    if (md) { md.setAttribute("value", value); return; }
    const n = doc.createElement("metadata");
    n.setAttribute("key", key); n.setAttribute("value", value);
    const last = metas[metas.length - 1];
    // keep the slicer's layout: same indentation as the existing metadata lines
    const ws = last?.previousSibling?.nodeType === 3 ? last.previousSibling.nodeValue : "\n    ";
    const ref = last ? last.nextSibling : el.firstChild;
    el.insertBefore(doc.createTextNode(ws.replace(/^[^\n]*/, "") || "\n    "), ref);
    el.insertBefore(n, ref);
  }

  /** Builds the modified 3MF for the target's project. @returns {blob, removed[]} */
  async function build(dst, entries) {
    const p = dst.project;
    const g = JSON.parse(p.source.projectSettings);
    const msText = p.source.modelSettings;
    const doc = msText ? new DOMParser().parseFromString(msText, "application/xml") : null;
    const root = doc?.documentElement;
    const kids = (el, tag) => [...el.children].filter((c) => c.tagName === tag);
    const plateEl = (id) => root && kids(root, "plate").find((pl) => kids(pl, "metadata").some((m) => m.getAttribute("key") === "plater_id" && m.getAttribute("value") === String(id)));
    const objEl = (id) => root && kids(root, "object").find((o) => o.getAttribute("id") === String(id));

    for (const e of entries) {
      if (e.level === "g" || !root) { setGlobal(g, e, p); markModified(g, e, p.nFil); continue; }
      if (e.level === "p") { const el = plateEl(dst.plateId); if (el) setMeta(doc, el, e.key, e.value); else setGlobal(g, e, p); continue; }
      if (e.level === "objs") {
        const pl = p.plates.find((x) => x.id === dst.plateId);
        for (const oid of pl?.objectIds || []) { const el = objEl(oid); if (el) setMeta(doc, el, e.key, e.value); }
        continue;
      }
      const o = objEl(dst.objId);
      if (!o) { setGlobal(g, e, p); continue; }
      if (e.level === "o") { setMeta(doc, o, e.key, e.value); continue; }
      const part = kids(o, "part").find((x) => x.getAttribute("id") === String(dst.partId));
      setMeta(doc, part || o, e.key, e.value);
    }

    const changes = new Map();
    changes.set("Metadata/project_settings.config", JSON.stringify(g, null, 4));
    if (doc) {
      const decl = /^<\?xml[^>]*\?>\s*/.exec(msText)?.[0] || '<?xml version="1.0" encoding="UTF-8"?>\n';
      const body = new XMLSerializer().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, "");
      if (new DOMParser().parseFromString(decl + body, "application/xml").querySelector("parsererror")) throw new Error("errXml");
      changes.set("Metadata/model_settings.config", decl + body);
    }
    // A sliced project carries G-code that no longer matches the settings: drop it.
    const removed = p.source.zip.names().filter((n) => /^Metadata\/plate_\d+\.gcode(\.md5)?$/i.test(n));
    for (const n of removed) changes.set(n, null);
    return { blob: await p.source.zip.rewrite(changes), removed };
  }

  return { plan, build, canWrite };
})();
