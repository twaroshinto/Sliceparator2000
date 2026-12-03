"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const t = (k, p) => I18n.t(k, p);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NUM = /^\s*-?\d+(\.\d+)?\s*%?\s*$/;
  const num = (v) => (v != null && NUM.test(v) ? parseFloat(v) : null);
  const meta = (k) => SettingsMeta.info(k, I18n.lang);

  const state = { projects: [], tags: {}, sel: { A: null, B: null }, tab: "compare", active: "A",
    tr: { keys: new Set(), dir: null, pair: "", msg: "" } };

  // ---------- language
  const langSel = $("#lang");
  langSel.innerHTML = Object.entries(I18n.LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  langSel.value = I18n.lang;
  langSel.onchange = () => I18n.set(langSel.value);
  I18n.onChange(() => { langSel.value = I18n.lang; fillCategories(); render(); });
  I18n.apply();

  function fillCategories() {
    const cur = $("#cat").value;
    $("#cat").innerHTML = `<option value="">${esc(t("allCats"))}</option>` +
      SettingsMeta.CATEGORIES.map((c) => `<option value="${c}">${esc(t("cat_" + c))}</option>`).join("");
    $("#cat").value = cur;
  }
  fillCategories();

  // ---------- loading
  const drop = $("#drop"), fileInput = $("#file");
  $("#pick").onclick = () => fileInput.click();
  fileInput.onchange = () => { load([...fileInput.files]); fileInput.value = ""; };
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); load([...e.dataTransfer.files]); });
  $("#demo").onclick = () => { const d = Demo.projects(); Object.assign(state.tags, d.tags); addProjects(d.list); };

  async function load(files) {
    $("#errors").innerHTML = "";
    const ok = [];
    for (const f of files) {
      try { ok.push(await Parse3MF.fromFile(f)); }
      catch (err) { console.error(err); $("#errors").insertAdjacentHTML("beforeend", `<div class="err">${esc(f.name)}: ${esc(t(err.message))}</div>`); }
    }
    addProjects(ok);
  }

  function addProjects(list) {
    if (!list.length) return;
    state.projects.push(...list);
    const all = allItems();
    const pickDefault = (proj) => proj.items.find((i) => i.kind === "object") || proj.items[0];
    if (!state.sel.A || !findItem(state.sel.A)) state.sel.A = pickDefault(state.projects[0]).uid;
    if (!state.sel.B || !findItem(state.sel.B) || state.sel.B === state.sel.A) {
      const other = state.projects.length > 1 ? pickDefault(state.projects[state.projects.length - 1]) : all.find((i) => i.uid !== state.sel.A && i.kind !== "global");
      state.sel.B = (other || all[0]).uid;
    }
    viewersDirty = true;
    render();
  }

  const allItems = () => state.projects.flatMap((p) => p.items.map((i) => Object.assign(i, { project: p })));
  const findItem = (uid) => allItems().find((i) => i.uid === uid);

  // ---------- labels
  function itemLabel(it) {
    if (it.kind === "global") return t("itemGlobal");
    if (it.kind === "plate") return t("plate", { id: it.plateId }) + (it.label ? ` „${it.label}”` : "");
    if (it.kind === "part") return `${t("part_" + it.partKind)}: ${it.label}`;
    return it.label;
  }
  function itemName(it, withFile = true) {
    const pl = it.plateId != null && it.kind !== "plate" ? t("onPlate", { id: it.plateId }) : "";
    const parent = it.kind === "part" ? `${it.parentLabel} → ` : "";
    return `${parent}${itemLabel(it)}${pl}${withFile ? ` — ${it.project.fileName}` : ""}`;
  }
  function fmtTime(sec) {
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h ? t("time", { h, m }) : t("timeMin", { m });
  }
  function noteText(n) {
    if (n.k === "time") return t("note_time", { v: fmtTime(n.v) });
    if (n.k === "range") return t("note_range", { min: n.min, max: n.max, v: n.v });
    return t("note_" + n.k, { v: n.v });
  }
  const srcName = (s) => t("src_" + s);

  // ---------- main render
  function render() {
    const has = state.projects.length > 0;
    $("#tabs").hidden = !has;
    $("#tab-compare").hidden = !has || state.tab !== "compare";
    $("#tab-group").hidden = !has || state.tab !== "group";
    $("#tab-map").hidden = !has || state.tab !== "map";
    $("#tab-diag").hidden = !has || state.tab !== "diag";
    renderProjects();
    if (!has) return;
    if (state.tab === "compare") { renderViewers(); renderPickers(); renderCompare(); }
    else if (state.tab === "map") renderMap();
    else if (state.tab === "diag") renderDiag();
    else renderGroup();
  }

  document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => {
    state.tab = b.dataset.tab;
    document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("active", x === b));
    render();
  }));

  function renderProjects() {
    $("#projects").innerHTML = state.projects.map((p) => {
      const g = p.global;
      const first = (k) => [].concat(g[k] ?? [])[0] ?? "—";
      const fils = [].concat(g.filament_settings_id || g.filament_type || []);
      const cols = [].concat(g.filament_colour || []);
      return `<div class="card proj">
        <div class="proj-head"><b>${esc(p.fileName)}</b><button class="ghost" data-rm="${p.id}" title="${esc(t("remove"))}">✕</button></div>
        <dl>
          <dt>${esc(t("slicer"))}</dt><dd>${esc(p.slicer)}</dd>
          <dt>${esc(t("printer"))}</dt><dd>${esc(first("printer_settings_id") !== "—" ? first("printer_settings_id") : first("printer_model"))}</dd>
          <dt>${esc(t("process"))}</dt><dd>${esc(first("print_settings_id"))}</dd>
          <dt>${esc(t("filaments"))}</dt><dd>${fils.map((f, i) => `<span class="swatch" style="background:${esc(cols[i] || "#ccc")}"></span>${esc(f)}`).join("<br>") || "—"}</dd>
          <dt>${esc(t("modified"))}</dt><dd>${esc(t("nSettings", { n: p.userModified.size }))}</dd>
        </dl>
        <div class="plates">${p.plates.map((pl) => `<button type="button" class="plate${selClass(`${p.id}:p${pl.id}`)}" data-uid="${p.id}:p${pl.id}" title="${esc(t("viewerPlate"))}">
          ${pl.thumb ? `<img src="${pl.thumb}" alt="">` : `<span class="noimg">${esc(t("noPreview"))}</span>`}
          ${esc(t("plate", { id: pl.id }))}${pl.name ? `<br>${esc(pl.name)}` : ""}<br><span class="muted">${esc(t("nObjects", { n: pl.objectIds.length }))}${pl.slice?.prediction ? ` · ${esc(fmtTime(pl.slice.prediction))}` : ""}</span></button>`).join("")}</div>
      </div>`;
    }).join("");
    $("#projects").querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => {
      state.projects = state.projects.filter((p) => p.id !== +b.dataset.rm);
      if (!findItem(state.sel.A)) state.sel.A = allItems()[0]?.uid ?? null;
      if (!findItem(state.sel.B)) state.sel.B = allItems()[1]?.uid ?? state.sel.A;
      viewersDirty = true;
      render();
    }));
    $("#projects").querySelectorAll(".plate[data-uid]").forEach((b) => (b.onclick = () => pickUid(b.dataset.uid)));
  }

  function selClass(uid) {
    const a = state.sel.A === uid, b = state.sel.B === uid;
    return a && b ? " sel-AB" : a ? " sel-A" : b ? " sel-B" : "";
  }

  /** Select uid for the active side (preview click / plate thumbnail). */
  function pickUid(uid) {
    if (!findItem(uid)) return;
    state.sel[state.active] = uid;
    if (state.active === "A" && $("#autoSwitch").checked) state.active = "B";
    render();
  }

  // ---------- preview viewers
  let viewersDirty = true;
  const views = []; // {project, plateKey, view, tile}
  document.querySelectorAll("#activeSide button").forEach((b) => (b.onclick = () => { state.active = b.dataset.side; renderActiveSide(); }));
  function renderActiveSide() {
    document.querySelectorAll("#activeSide button").forEach((b) => b.classList.toggle("on", b.dataset.side === state.active));
  }

  function drawableUid(p, d) {
    if (d.partId != null && d.subtype !== "normal_part") {
      const u = `${p.id}:o${d.objId}c${d.partId}`;
      if (findItem(u)) return u;
    }
    return `${p.id}:o${d.objId}`;
  }

  function renderViewers() {
    renderActiveSide();
    const box = $("#viewers");
    if (viewersDirty) {
      viewersDirty = false;
      views.length = 0;
      box.innerHTML = "";
      for (const p of state.projects) {
        const plateKeys = p.plates.length ? p.plates.map((pl) => pl.id) : ["all"];
        for (const key of plateKeys) {
          const tile = document.createElement("div");
          tile.className = "vtile";
          const plateUid = key === "all" ? null : `${p.id}:p${key}`;
          tile.innerHTML = `<div class="vhead"><span class="vfile">${esc(p.fileName)}</span>
            ${plateUid ? `<button type="button" class="ghost vplate" data-uid="${plateUid}"></button>` : ""}
            <button type="button" class="ghost vrot" data-i18n-title="viewerRotate">⟳</button></div>
            <div class="vbody"><canvas></canvas><div class="vmsg muted small">${esc(t("viewerLoading"))}</div></div>`;
          box.appendChild(tile);
          const entry = { project: p, plateKey: key, plateUid, tile, view: null };
          views.push(entry);
          tile.querySelector(".vplate")?.addEventListener("click", () => pickUid(plateUid));
          p.loadGeometry().then((geo) => {
            const ds = geo?.plates.get(key) || [];
            const msg = tile.querySelector(".vmsg");
            if (!ds.length) { msg.dataset.k = "viewerNone"; msg.textContent = t("viewerNone"); return; }
            if (geo.stride > 1) { msg.dataset.k = "viewerMany"; msg.dataset.n = geo.stride; msg.textContent = t("viewerMany", { n: geo.stride }); msg.classList.add("corner"); }
            else msg.remove();
            entry.view = new Viewer.PlateView(tile.querySelector("canvas"), ds, {
              onHover: (d, pos) => showTip(d && p, d, pos, tile),
              onClick: (d) => pickUid(drawableUid(p, d)),
            });
            tile.querySelector(".vrot").onclick = () => { entry.view.rotate(90); refreshViewerState(); };
            refreshViewerState();
          }).catch((err) => {
            console.error(err);
            const msg = tile.querySelector(".vmsg");
            msg.dataset.k = "viewerError"; msg.textContent = t("viewerError");
          });
        }
      }
    }
    // texts that depend on language
    for (const v of views) {
      const b = v.tile.querySelector(".vplate");
      if (b) { const pl = v.project.plates.find((x) => x.id === v.plateKey); b.textContent = t("plate", { id: v.plateKey }) + (pl?.name ? ` „${pl.name}”` : ""); b.title = t("viewerPlate"); }
      const msg = v.tile.querySelector(".vmsg");
      if (msg?.dataset.k) msg.textContent = t(msg.dataset.k, { n: msg.dataset.n });
      I18n.apply(v.tile);
    }
    refreshViewerState();
  }

  function refreshViewerState() {
    const sel = { A: findItem(state.sel.A), B: findItem(state.sel.B) };
    const hits = (it, p, d) => {
      if (!it || it.project !== p) return false;
      if (it.kind === "object") return it.objId === d.objId;
      if (it.kind === "part") return it.objId === d.objId && it.partId === d.partId;
      return false;
    };
    for (const v of views) {
      v.tile.className = "vtile" + (v.plateUid ? selClass(v.plateUid) : "");
      v.view?.setState((d) => (hits(sel.A, v.project, d) ? 1 : 0) | (hits(sel.B, v.project, d) ? 2 : 0));
    }
  }

  const tip = $("#tip");
  function showTip(p, d, pos, tile) {
    if (!d || !pos) { tip.hidden = true; return; }
    const it = findItem(drawableUid(p, d));
    const r = tile.querySelector("canvas").getBoundingClientRect();
    tip.innerHTML = `<b>${esc(it ? itemName(it, false) : d.name)}</b><br><span class="muted">${esc(t("viewerClickAs", { side: state.active }))}</span>`;
    tip.hidden = false;
    tip.style.left = `${r.left + pos.x + 14}px`;
    tip.style.top = `${r.top + pos.y + 14}px`;
  }

  // ---------- A/B pickers
  function optionsHtml(selected) {
    return state.projects.map((p) => `<optgroup label="📄 ${esc(p.fileName)}">${p.items.map((it) => {
      const ind = { global: "", plate: "", object: "   ", part: "      ↳ " }[it.kind];
      const icon = { global: "⚙ ", plate: "▦ ", object: "🧊 ", part: "" }[it.kind];
      const tag = state.tags[it.uid] === "good" ? " 👍" : state.tags[it.uid] === "bad" ? " 👎" : "";
      return `<option value="${it.uid}" ${it.uid === selected ? "selected" : ""}>${ind}${icon}${esc(itemLabel(it))}${tag}</option>`;
    }).join("")}</optgroup>`).join("");
  }

  function taggerHtml(uid) {
    const tg = state.tags[uid];
    return `<span class="muted">${esc(t("thisPrint"))}</span>
      <button type="button" data-tag="good" class="${tg === "good" ? "on-good" : ""}">${esc(t("good"))}</button>
      <button type="button" data-tag="bad" class="${tg === "bad" ? "on-bad" : ""}">${esc(t("bad"))}</button>
      <button type="button" data-tag="" title="${esc(t("noRating"))}">?</button>`;
  }

  function renderPickers() {
    for (const side of ["A", "B"]) {
      const box = $(`.picker[data-side=${side}]`);
      box.classList.toggle("active", state.active === side);
      const sel = box.querySelector("select");
      sel.innerHTML = optionsHtml(state.sel[side]);
      sel.onchange = () => { state.sel[side] = sel.value; render(); };
      box.querySelector(".side").onclick = () => { state.active = side; render(); };
      const tg = box.querySelector(".tagger");
      tg.innerHTML = taggerHtml(state.sel[side]);
      tg.querySelectorAll("button").forEach((b) => (b.onclick = () => { setTag(state.sel[side], b.dataset.tag); render(); }));
      const it = findItem(state.sel[side]);
      const notes = [`${t("file")}: ${it.project.fileName}`, ...it.notes.map(noteText)];
      box.querySelector(".notes").innerHTML = notes.map((n) => `<li>${esc(n)}</li>`).join("");
    }
  }
  function setTag(uid, tg) { if (tg) state.tags[uid] = tg; else delete state.tags[uid]; }

  // ---------- comparison
  function sameVal(a, b) {
    if (a === undefined && b === undefined) return true;
    if (a === undefined || b === undefined) return false;
    const na = num(a), nb = num(b);
    if (na !== null && nb !== null) return Math.abs(na - nb) < 1e-9 && a.includes("%") === b.includes("%");
    return a.trim() === b.trim();
  }

  function compareRows(A, B) {
    const keys = new Set([...Object.keys(A.effective), ...Object.keys(B.effective)]);
    return [...keys].map((k) => {
      const ea = A.effective[k], eb = B.effective[k];
      const va = ea?.value, vb = eb?.value;
      const info = meta(k);
      const same = sameVal(va, vb);
      let delta = null;
      if (!same) {
        const na = num(va), nb = num(vb);
        if (na !== null && nb !== null) delta = { abs: nb - na, pct: na !== 0 ? ((nb - na) / Math.abs(na)) * 100 : null };
      }
      let rating = same ? 0 : SettingsMeta.rating(k, info.weight, delta, va === undefined || vb === undefined);
      // dependencies: a difference in a setting that is switched off (or capped to the same effective value) doesn't reach the print
      const ia = Deps.inactive(k, A.effective), ib = Deps.inactive(k, B.effective);
      const neutral = same ? null : Deps.neutralized(k, A.effective, B.effective);
      let moot = false;
      if (!same) {
        if ((ia.length && ib.length) || neutral) { moot = true; rating = 0; }
        else if (ia.length || ib.length) rating = Math.round(rating * 0.5);
      }
      return { key: k, info, va, vb, sa: ea?.src, sb: eb?.src, same, delta, rating, ia, ib, neutral, moot,
        modA: A.project.userModified.has(k), modB: B.project.userModified.has(k) };
    });
  }

  ["#onlyDiff", "#hideMeta", "#onlyImportant", "#hideMoot", "#cat", "#search", "#sort"].forEach((s) => $(s)?.addEventListener("input", () => renderCompare()));

  function visibleRows(rows) {
    const onlyDiff = $("#onlyDiff").checked, hideMeta = $("#hideMeta").checked, imp = $("#onlyImportant").checked;
    const hideMoot = $("#hideMoot")?.checked;
    const cat = $("#cat").value, q = $("#search").value.trim().toLowerCase();
    return rows.filter((r) => (!onlyDiff || !r.same) && (!hideMeta || r.info.weight > 0) && (!imp || r.info.weight >= 2) && (!hideMoot || !r.moot)
      && (!cat || r.info.cat === cat)
      && (!q || r.key.toLowerCase().includes(q) || r.info.label.toLowerCase().includes(q)));
  }

  const weightDots = (w) => `<span class="w" title="${w}/3">${"●".repeat(w)}</span><span class="w dim">${"●".repeat(3 - w)}</span>`;
  const level = (r) => (r >= 67 ? "high" : r >= 34 ? "mid" : "low");
  const ratingHtml = (r, big) => r ? `<span class="rating r-${level(r)}${big ? " big" : ""}" title="${esc(t("rating"))}: ${r}/100">
      <span class="rbar"><span style="width:${r}%"></span></span><span class="rnum">${r}</span><span class="rlbl">${esc(t({ high: "rHigh", mid: "rMid", low: "rLow" }[level(r)]))}</span></span>` : "";

  function fmtDelta(d) {
    if (!d) return "";
    const s = (x) => (x > 0 ? "+" : "") + (Math.round(x * 1000) / 1000);
    return `${s(d.abs)}${d.pct != null && isFinite(d.pct) ? ` (${s(Math.round(d.pct))}%)` : ""}`;
  }
  function valHtml(v, src, mod) {
    if (v === undefined) return `<span class="missing">${esc(t("missing"))}</span>`;
    const body = v.length > 120 || v.includes("\n")
      ? `<details><summary>${esc(v.slice(0, 60).replace(/\n/g, " ⏎ "))}…</summary><pre>${esc(v)}</pre></details>`
      : esc(v === "" ? t("empty") : v);
    return `${body}${src && src !== "g" ? `<span class="src s-${src}">${esc(srcName(src))}</span>` : ""}${mod ? `<span class="mod" title="${esc(t("modTitle"))}">✎</span>` : ""}`;
  }

  /** Short dependency note for a row (gates, caps, couplings). */
  function depNote(r, rows) {
    if (r.same) return "";
    const L = I18n.lang;
    const why = (rs) => esc(rs.map((x) => Deps.tx(x, L)).join("; "));
    const parts = [];
    if (r.ia.length && r.ib.length) parts.push(`<span class="dep dep-off">⛔ ${esc(t("depBothOff"))} ${why(r.ia)}</span>`);
    else if (r.ia.length) parts.push(`<span class="dep dep-half">⛔ ${esc(t("depOffA"))} ${why(r.ia)}</span>`);
    else if (r.ib.length) parts.push(`<span class="dep dep-half">⛔ ${esc(t("depOffB"))} ${why(r.ib)}</span>`);
    if (r.neutral) parts.push(`<span class="dep dep-off">⚖ ${esc(t("depNeutral", { v: r.neutral.value }))} ${esc(Deps.tx(r.neutral.cap, L))}</span>`);
    if (!r.moot) {
      const changed = new Set(rows.filter((x) => !x.same && !x.moot && x.key !== r.key).map((x) => x.key));
      for (const c of Deps.couplingsFor(r.key)) {
        const others = c.keys.filter((k) => changed.has(k));
        if (others.length) parts.push(`<span class="dep dep-link" title="${esc(Deps.tx(c, L))}">🔗 ${esc(t("depCoupled"))} ${esc(others.map((k) => meta(k).label).join(", "))}</span>`);
      }
    }
    return parts.length ? `<div class="deps">${parts.join("")}</div>` : "";
  }

  let lastRows = [];
  function renderCompare() {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    if (!A || !B) return;
    const CATS = SettingsMeta.CATEGORIES;
    const rows = compareRows(A, B);
    const diffs = rows.filter((r) => !r.same && r.info.weight > 0);
    const byRating = $("#sort")?.value === "rating";
    const vis = visibleRows(rows).sort((x, y) => byRating
      ? y.rating - x.rating || x.info.label.localeCompare(y.info.label, I18n.lang)
      : CATS.indexOf(x.info.cat) - CATS.indexOf(y.info.cat) || y.rating - x.rating || y.info.weight - x.info.weight || x.info.label.localeCompare(y.info.label, I18n.lang));
    lastRows = vis;

    $("#summary").textContent = A === B ? t("same")
      : t("summary", { d: diffs.length, h: diffs.filter((r) => r.rating >= 67).length, v: vis.length, n: rows.length })
        + (diffs.some((r) => r.moot) ? t("summaryMoot", { m: diffs.filter((r) => r.moot).length }) : "");

    // suspects, ranked by importance rating
    const tA = state.tags[A.uid], tB = state.tags[B.uid];
    const sus = diffs.filter((r) => r.rating > 0).sort((x, y) => y.rating - x.rating).slice(0, 9);
    const goodBad = tA && tB && tA !== tB;
    const tagName = (x) => (x === "good" ? t("good") : t("bad"));
    $("#suspects").innerHTML = sus.length && A !== B ? `<div class="card"><h2>${esc(t("suspectsTitle"))}</h2>
      <p class="muted small">${esc(t("suspectsSort"))} ${esc(goodBad ? t("suspectsTagged", { a: tagName(tA), b: tagName(tB) }) : t("suspectsUntagged"))}</p>
      <div class="suspects">${sus.map((r, i) => {
        let dir = "";
        if (goodBad && r.delta) dir = `<div><b>${esc(t((tB === "bad") === (r.delta.abs > 0) ? "badHigher" : "badLower"))}</b></div>`;
        else if (goodBad) dir = `<div><b>${esc(t("badValue", { v: tB === "bad" ? r.vb ?? t("missing") : r.va ?? t("missing") }))}</b></div>`;
        return `<div class="sus r-${level(r.rating)}"><div class="sus-top"><span class="rank">#${i + 1}</span><span class="lbl">${esc(r.info.label)}</span>${weightDots(r.info.weight)}</div>
          ${ratingHtml(r.rating, true)}
          <div class="vals"><span class="ca">A</span> ${esc(r.va ?? t("missing"))} → <span class="cb">B</span> ${esc(r.vb ?? t("missing"))} <span class="muted">${fmtDelta(r.delta)}</span></div>
          ${dir}<div class="hint">${esc(r.info.hint)}</div>${depNote(r, rows)}</div>`;
      }).join("")}</div></div>` : "";

    // transfer state (reset when the compared pair changes)
    const pair = A.uid + "|" + B.uid;
    if (state.tr.pair !== pair) { state.tr = { keys: new Set(), dir: null, pair, msg: state.tr.pair ? "" : state.tr.msg }; }
    const { src, dst } = trEnds(A, B);
    const transferable = (r) => !r.same && r.info.weight > 0 && !r.key.startsWith("calc_") && src.effective[r.key] !== undefined;
    lastTransferable = vis.filter(transferable);
    renderTransfer(rows, A, B);

    let lastCat = null;
    const body = vis.map((r) => {
      let catRow = "";
      if (!byRating && r.info.cat !== lastCat) { lastCat = r.info.cat; catRow = `<tr class="cat"><td colspan="7">${esc(t("cat_" + lastCat))}</td></tr>`; }
      const cb = transferable(r) ? `<input type="checkbox" class="trk" data-key="${esc(r.key)}" title="${esc(t("trCheck"))}" ${state.tr.keys.has(r.key) ? "checked" : ""}>` : "";
      return `${catRow}<tr class="${r.same ? "" : "diff"}${r.moot ? " moot" : ""}${state.tr.keys.has(r.key) ? " picked" : ""}">
        <td class="tr-col">${cb}</td>
        <td>${esc(r.info.label)}<div class="key">${esc(r.key)}</div>${r.info.hint && !r.same ? `<div class="hint-row">${esc(r.info.hint)}</div>` : ""}${depNote(r, rows)}</td>
        <td class="va">${valHtml(r.va, r.sa, r.modA)}</td>
        <td class="vb">${valHtml(r.vb, r.sb, r.modB)}</td>
        <td class="delta">${fmtDelta(r.delta)}</td>
        <td>${weightDots(r.info.weight)}</td>
        <td>${ratingHtml(r.rating)}</td></tr>`;
    }).join("");
    const allOn = lastTransferable.length && lastTransferable.every((r) => state.tr.keys.has(r.key));
    $("#table").innerHTML = `<thead><tr><th class="tr-col"><input type="checkbox" id="trAll" title="${esc(t("trCheck"))}" ${allOn ? "checked" : ""}></th><th>${esc(t("thSetting"))}</th><th>A: ${esc(itemName(A))}</th><th>B: ${esc(itemName(B))}</th><th>${esc(t("thDelta"))}</th><th>${esc(t("thImpact"))}</th><th>${esc(t("thRating"))}</th></tr></thead>
      <tbody>${body || `<tr><td colspan="7" class="muted">${esc(t("noDiff"))}</td></tr>`}</tbody>`;
    $("#table").querySelectorAll(".trk").forEach((c) => (c.onchange = () => {
      if (c.checked) state.tr.keys.add(c.dataset.key); else state.tr.keys.delete(c.dataset.key);
      renderCompare();
    }));
    $("#trAll").onchange = (e) => {
      for (const r of lastTransferable) if (e.target.checked) state.tr.keys.add(r.key); else state.tr.keys.delete(r.key);
      renderCompare();
    };
  }

  // ---------- transfer settings → modified 3MF
  let lastTransferable = [];
  function trDir(A, B) {
    if (state.tr.dir) return state.tr.dir;
    const tA = state.tags[A.uid], tB = state.tags[B.uid];
    return tB === "good" && tA !== "good" ? "BA" : "AB";
  }
  function trEnds(A, B) { return trDir(A, B) === "AB" ? { src: A, dst: B, from: "A", to: "B" } : { src: B, dst: A, from: "B", to: "A" }; }

  function renderTransfer(rows, A, B) {
    const box = $("#transfer");
    if (A === B) { box.hidden = true; return; }
    box.hidden = false;
    const { src, dst, from, to } = trEnds(A, B);
    const keys = [...state.tr.keys].filter((k) => rows.some((r) => r.key === k && !r.same));
    const { entries, skipped } = Transfer.plan(src, dst, keys);
    const writable = Transfer.canWrite(dst);
    // Will the transferred setting actually work in the target (after all planned changes)?
    const sim = { ...dst.effective };
    for (const e of entries) sim[e.key] = { value: e.value, src: "x" };
    const offInTarget = (e) => Deps.inactive(e.key, sim);
    const lvl = (e) => `<span class="lvl lvl-${e.level}">${esc(t("trLevel_" + e.level))}</span>${e.wide ? ` <span class="warnmark" title="${esc(t("trWide"))}">⚠</span>` : ""}`;
    box.innerHTML = `<div class="tr-head"><h2>${esc(t("trTitle"))}</h2>
        <span class="seg" id="trDir"><button type="button" data-dir="AB" class="${from === "A" ? "on" : ""}">A → B</button><button type="button" data-dir="BA" class="${from === "B" ? "on" : ""}">B → A</button></span>
        <button type="button" class="ghost" id="trTop">${esc(t("trSelectTop"))}</button>
        <button type="button" class="ghost" id="trClear">${esc(t("trClear"))}</button></div>
      <p class="muted small">${esc(t("trHint"))} <b>${esc(t("trFrom"))} <span class="c${from.toLowerCase()}">${from}</span>: ${esc(itemName(src))}</b> ${esc(t("trTo"))} <b><span class="c${to.toLowerCase()}">${to}</span>: ${esc(itemName(dst))}</b></p>
      ${!writable ? `<p class="warn">${esc(t("trNotWritable", { f: dst.project.fileName }))}</p>` : ""}
      ${entries.length ? `<div class="tablewrap"><table class="trtable"><thead><tr><th>${esc(t("thSetting"))}</th><th>${to}: ${esc(t("trNow"))}</th><th>→</th><th>${esc(t("trWhere"))}</th></tr></thead><tbody>
        ${entries.map((e) => `<tr><td>${esc(meta(e.key).label)}<div class="key">${esc(e.key)}</div>${offInTarget(e).length ? `<div class="deps"><span class="dep dep-half">⛔ ${esc(t("trInactive"))} ${esc(offInTarget(e).map((x) => Deps.tx(x, I18n.lang)).join("; "))}</span></div>` : ""}</td><td class="mono">${esc(e.prev ?? t("missing"))}</td><td class="mono new">${esc(e.value)}</td><td>${lvl(e)}</td></tr>`).join("")}
        </tbody></table></div>
        ${entries.some((e) => e.wide) ? `<p class="small warn">⚠ ${esc(t("trWide"))}</p>` : ""}`
      : `<p class="muted">${esc(t("trNone"))}</p>`}
      ${skipped.length ? `<p class="small muted">${esc(t("trSkipped", { v: skipped.join(", ") }))}</p>` : ""}
      <div class="tr-actions"><button type="button" id="trGo" ${entries.length && writable ? "" : "disabled"}>${esc(t("trDownload", { n: entries.length }))}</button>
      <span class="small" id="trMsg">${state.tr.msg}</span></div>`;

    box.querySelectorAll("#trDir button").forEach((b) => (b.onclick = () => { state.tr.dir = b.dataset.dir; state.tr.keys.clear(); renderCompare(); }));
    $("#trClear").onclick = () => { state.tr.keys.clear(); renderCompare(); };
    $("#trTop").onclick = () => {
      rows.filter((r) => !r.same && r.rating >= 50 && src.effective[r.key] !== undefined).forEach((r) => state.tr.keys.add(r.key));
      renderCompare();
    };
    $("#trGo").onclick = async () => {
      const btn = $("#trGo");
      btn.disabled = true; btn.textContent = t("trWorking");
      try {
        const { blob, removed } = await Transfer.build(dst, entries);
        const name = dst.project.fileName.replace(/(_mod\d*)?\.3mf$/i, "") + "_mod.3mf";
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = name; a.click();
        // Load the result back so the change is visible (and verified) right away.
        const np = await Parse3MF.fromFile(new File([blob], name));
        const twin = np.items.find((i) => i.kind === dst.kind && i.objId === dst.objId && i.partId === dst.partId && i.plateId === dst.plateId) || np.items[0];
        addProjects([np]);
        state.sel[to] = twin.uid;
        state.tr = { keys: new Set(), dir: state.tr.dir, pair: "", msg: esc(t("trDone", { f: name, side: to })) + (removed.length ? " " + esc(t("trGcode")) : "") };
        render();
      } catch (err) {
        console.error(err);
        state.tr.msg = `<span class="warn">${esc(t(err.message))}</span>`;
        renderCompare();
      }
    };
  }

  // ---------- export
  $("#csv").onclick = () => {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const lines = [[t("csvCat"), t("csvSetting"), t("csvKey"), `A: ${itemName(A)}`, `B: ${itemName(B)}`, t("csvSrcA"), t("csvSrcB"), t("csvDiff"), t("csvImpact"), t("csvRating")].map(q).join(";")];
    for (const r of lastRows) lines.push([t("cat_" + r.info.cat), r.info.label, r.key, r.va, r.vb, r.sa && srcName(r.sa), r.sb && srcName(r.sb), r.same ? "" : t("yes"), r.info.weight, r.rating || ""].map(q).join(";"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" }));
    a.download = "slicer-diff.csv";
    a.click();
  };
  $("#md").onclick = async () => {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    const c = (s) => String(s ?? t("missing")).replace(/\|/g, "\\|").replace(/\n/g, " ").slice(0, 80);
    const md = [`| ${t("thSetting")} | A: ${c(itemName(A))} | B: ${c(itemName(B))} | ${t("thRating")} |`, "|---|---|---|---|",
      ...lastRows.filter((r) => !r.same).map((r) => `| ${c(r.info.label)} (\`${r.key}\`) | ${c(r.va)} | ${c(r.vb)} | ${r.rating || ""} |`)].join("\n");
    try { await navigator.clipboard.writeText(md); $("#md").textContent = t("copied"); }
    catch { /* clipboard blocked */ }
    setTimeout(() => ($("#md").textContent = t("copyMd")), 1500);
  };

  // ---------- group analysis
  function renderGroup() {
    const items = allItems().filter((i) => i.kind !== "global");
    $("#itemsTable").innerHTML = `<thead><tr><th>${esc(t("thElement"))}</th><th>${esc(t("thFile"))}</th><th>${esc(t("thRatingTag"))}</th></tr></thead><tbody>${items.map((it) => {
      const tg = state.tags[it.uid];
      return `<tr><td>${{ plate: "▦ ", object: "🧊 ", part: "↳ " }[it.kind] || ""}${esc(itemName(it, false))}</td><td class="muted">${esc(it.project.fileName)}</td>
        <td class="tagbtns" data-uid="${it.uid}"><button type="button" data-tag="good" class="${tg === "good" ? "on-good" : ""}">👍</button>
        <button type="button" data-tag="bad" class="${tg === "bad" ? "on-bad" : ""}">👎</button>
        <button type="button" data-tag="" title="${esc(t("noRating"))}">?</button></td></tr>`;
    }).join("")}</tbody>`;
    $("#itemsTable").querySelectorAll(".tagbtns button").forEach((b) => (b.onclick = () => { setTag(b.parentElement.dataset.uid, b.dataset.tag); render(); }));

    const good = allItems().filter((i) => state.tags[i.uid] === "good");
    const bad = allItems().filter((i) => state.tags[i.uid] === "bad");
    if (!good.length || !bad.length) {
      $("#groupResult").innerHTML = `<p class="muted">${esc(t("needBoth", { g: good.length, b: bad.length }))}</p>`;
      return;
    }
    const keys = new Set([...good, ...bad].flatMap((i) => Object.keys(i.effective)));
    const res = [];
    for (const k of keys) {
      const info = meta(k);
      if (info.weight === 0) continue;
      // values of prints where this setting is switched off by another one don't count
      const act = (arr) => arr.filter((i) => !Deps.inactive(k, i.effective).length);
      const ga = act(good), ba = act(bad);
      if (!ga.length || !ba.length) continue;
      const gv = ga.map((i) => i.effective[k]?.value ?? "—"), bv = ba.map((i) => i.effective[k]?.value ?? "—");
      const all = [...gv, ...bv];
      if (all.every((v) => sameVal(v, all[0]))) continue;
      const gn = gv.map(num), bn = bv.map(num);
      const numeric = [...gn, ...bn].every((x) => x !== null);
      let kind = null, suggestion = "", delta = null;
      if (numeric) {
        const gmin = Math.min(...gn), gmax = Math.max(...gn), bmin = Math.min(...bn), bmax = Math.max(...bn);
        const unit = gv[0].includes("%") ? "%" : "";
        const rng = (a, b) => (a === b ? `${a}${unit}` : `${a}–${b}${unit}`);
        const gm = gn.reduce((a, b) => a + b, 0) / gn.length, bm = bn.reduce((a, b) => a + b, 0) / bn.length;
        delta = { abs: bm - gm, pct: gm !== 0 ? ((bm - gm) / Math.abs(gm)) * 100 : null };
        if (gmax < bmin) { kind = "full"; suggestion = t("keepLE", { g: rng(gmin, gmax), b: rng(bmin, bmax), v: gmax + unit }); }
        else if (bmax < gmin) { kind = "full"; suggestion = t("keepGE", { g: rng(gmin, gmax), b: rng(bmin, bmax), v: gmin + unit }); }
        else if (gmin === gmax && bn.some((x) => x !== gmin)) { kind = "part"; suggestion = t("allGoodNum", { v: gmin + unit }); }
      } else {
        const gs = new Set(gv), bs = new Set(bv);
        if ([...gs].every((v) => !bs.has(v))) { kind = "full"; suggestion = t("goodUse", { v: [...gs].join(", ") }); }
        else if (gs.size === 1 && bv.some((v) => v !== gv[0])) { kind = "part"; suggestion = t("allGoodCat", { v: gv[0] }); }
      }
      if (!kind) continue;
      const rating = Math.round(SettingsMeta.rating(k, info.weight, delta, false) * (kind === "full" ? 1 : 0.6));
      res.push({ k, info, gv, bv, kind, suggestion, rating });
    }
    res.sort((a, b) => (b.kind === "full") - (a.kind === "full") || b.rating - a.rating || a.info.label.localeCompare(b.info.label, I18n.lang));
    const uniq = (arr) => [...new Set(arr)].map((v) => `<span>${esc(v.length > 40 ? v.slice(0, 40) + "…" : v)}</span>`).join("");
    $("#groupResult").innerHTML = `<p class="muted small">${t("groupExplain", { g: good.length, b: bad.length })}</p>
      ${res.length ? `<div class="tablewrap"><table><thead><tr><th>${esc(t("thSetting"))}</th><th>${esc(t("thRating"))}</th><th class="good-col">${esc(t("thGood"))}</th><th class="bad-col">${esc(t("thBad"))}</th><th>${esc(t("thVerdict"))}</th><th>${esc(t("thSuggestion"))}</th></tr></thead><tbody>
      ${res.map((r) => `<tr><td>${esc(r.info.label)}<div class="key">${esc(r.k)}</div>${weightDots(r.info.weight)}</td><td>${ratingHtml(r.rating)}</td>
        <td class="good-col vals-list">${uniq(r.gv)}</td><td class="bad-col vals-list">${uniq(r.bv)}</td>
        <td>${r.kind === "full" ? `<span class="sep-full">${esc(t("separates"))}</span>` : `<span class="sep-part">${esc(t("partial"))}</span>`}</td>
        <td>${esc(r.suggestion)}${r.info.hint ? `<div class="hint-row">${esc(r.info.hint)}</div>` : ""}</td></tr>`).join("")}
      </tbody></table></div>` : `<p>${esc(t("noSep"))}</p>`}`;
  }

  // ---------- dependency map
  function renderMap() {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    if (!A || !B) return;
    const L = I18n.lang, ea = A.effective, eb = B.effective;
    const va = (k) => ea[k]?.value, vb = (k) => eb[k]?.value;
    const short = (v) => { const s = v === undefined ? "—" : String(v); return s.length > 24 ? s.slice(0, 24) + "…" : s; };
    const diff = (k) => va(k) !== vb(k);
    const keys = [...new Set([...Object.keys(ea), ...Object.keys(eb)])];
    $("#mapPair").innerHTML = `<span class="tagA">A</span> ${esc(itemName(A))} &nbsp; <span class="tagB">B</span> ${esc(itemName(B))}`;
    const chip = (k, cls = "") => `<button type="button" class="mchip ${cls} ${diff(k) ? "mdiff" : ""}" data-key="${esc(k)}" title="${esc(k)}">
      <span class="mlab">${diff(k) ? "● " : ""}${esc(meta(k).label)}</span>
      <span class="mvals"><span class="va">${esc(short(va(k)))}</span>${diff(k) ? ` <span class="vb">${esc(short(vb(k)))}</span>` : ""}</span></button>`;

    // Gates
    const gates = Deps.GATES.map((g) => {
      const offA = g.off((k) => va(k)), offB = g.off((k) => vb(k));
      const kids = [...new Set([...Deps.targetsIn(g, keys, ea), ...Deps.targetsIn(g, keys, eb)])];
      const kidState = (k) => {
        const ia = Deps.inactive(k, ea).includes(g), ib = Deps.inactive(k, eb).includes(g);
        return ia && ib ? "k-off" : ia || ib ? "k-half" : "k-on";
      };
      const order = { "k-off": 0, "k-half": 1, "k-on": 2 };
      kids.sort((x, y) => diff(y) - diff(x) || order[kidState(x)] - order[kidState(y)]);
      const nDiffMoot = kids.filter((k) => diff(k) && kidState(k) === "k-off").length;
      const rank = offA !== offB ? 0 : offA ? 1 : 2;
      return { g, offA, offB, kids, kidState, rank, nDiffMoot };
    }).filter((x) => x.kids.length && x.g.parents.some((k) => va(k) !== undefined || vb(k) !== undefined));
    gates.sort((x, y) => x.rank - y.rank || y.nDiffMoot - x.nDiffMoot);
    const st = (off) => `<span class="gst ${off ? "gst-off" : "gst-on"}">${esc(off ? t("mapOff") : t("mapOn"))}</span>`;
    const MAXK = 10;
    $("#mapGates").innerHTML = gates.length ? gates.map(({ g, offA, offB, kids, kidState, rank }) => `
      <div class="gate r${rank}">
        <div class="gparent">
          ${g.parents.filter((k) => va(k) !== undefined || vb(k) !== undefined).slice(0, 3).map((k) => chip(k)).join("")}
          <div class="gstate"><span class="tagA">A</span> ${st(offA)} <span class="tagB">B</span> ${st(offB)}</div>
          <div class="small muted">${esc(Deps.tx(g, L))}${Deps.nx(g, L) ? ` <i>${esc(Deps.nx(g, L))}</i>` : ""}</div>
        </div>
        <div class="garrow" aria-hidden="true">⟶</div>
        <div class="gkids">${kids.slice(0, MAXK).map((k) => chip(k, kidState(k))).join("")}
          ${kids.length > MAXK ? `<span class="muted small">${esc(t("mapMore", { n: kids.length - MAXK }))}</span>` : ""}</div>
      </div>`).join("") : `<p class="muted">${esc(t("mapNone"))}</p>`;

    // Caps
    const cv = (eff, cap) => {
      const raw = cap.raw.map((k) => eff[k]?.value).filter((v) => v !== undefined).join(" / ");
      const c = eff[cap.calc]?.value;
      if (c === undefined) return `<span class="muted">${esc(raw || "—")}</span>`;
      const r0 = parseFloat(eff[cap.raw[0]]?.value);
      const limited = cap.calc.endsWith("speed") || cap.calc.endsWith("acceleration") ? Number.isFinite(r0) && parseFloat(c) < r0 - 1e-9 : false;
      return `${esc(raw)} → <b>${esc(c)}</b>${limited ? ` <span class="badge-lim">${esc(t("mapLimited"))}</span>` : ""}`;
    };
    const caps = Deps.CAPS.filter((c) => ea[c.calc] || eb[c.calc]);
    $("#mapCaps").innerHTML = `<thead><tr><th>${esc(t("thSetting"))}</th><th>${esc(t("thLimiters"))}</th>
      <th>${esc(t("thEffective", { s: "A" }))}</th><th>${esc(t("thEffective", { s: "B" }))}</th></tr></thead><tbody>
      ${caps.map((c) => `<tr class="${va(c.calc) !== vb(c.calc) ? "cap-diff" : ""}"><td>${chip(c.calc)}<div class="small muted">${esc(Deps.tx(c, L))}</div></td>
        <td>${c.limiters.filter((k) => va(k) !== undefined || vb(k) !== undefined).map((k) => chip(k)).join("")}</td>
        <td>${cv(ea, c)}</td><td>${cv(eb, c)}</td></tr>`).join("")}</tbody>`;

    // Couplings
    const cps = Deps.COUPLINGS.map((c) => {
      const ks = c.keys.filter((k) => va(k) !== undefined || vb(k) !== undefined);
      return { c, ks, n: ks.filter(diff).length };
    }).filter((x) => x.ks.length > 1).sort((x, y) => y.n - x.n);
    $("#mapCouplings").innerHTML = cps.map(({ c, ks, n }) => `<div class="coupling ${n > 1 ? "hot" : ""}">
      <div class="small">${esc(Deps.tx(c, L))}</div>
      <div class="cchips">${ks.map((k) => chip(k)).join("")}</div>
      <div class="small muted">${esc(t("mapChanged", { n, m: ks.length }))}</div></div>`).join("");

    $("#tab-map").querySelectorAll(".mchip").forEach((b) => (b.onclick = () => {
      state.tab = "compare";
      document.querySelectorAll("#tabs button").forEach((x) => x.classList.toggle("active", x.dataset.tab === "compare"));
      $("#onlyDiff").checked = false;
      $("#hideMoot").checked = false;
      $("#search").value = b.dataset.key;
      render();
      $("#table")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  // ---------- print diagnosis
  const DIAG_KEY = "slicerdiff.diag";
  const DIAG_FIELDS = { brand: "#dfBrand", type: "#dfType", temp: "#dfTemp", maxvol: "#dfMaxvol", flow: "#dfFlow", k: "#dfK", dry: "#dfDry" };
  state.diag = { uid: null, sel: ["skin"], last: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(DIAG_KEY) || "{}");
    for (const [k, sel] of Object.entries(DIAG_FIELDS)) if (saved.fil?.[k] != null) $(sel).value = saved.fil[k];
    if (Array.isArray(saved.sel)) state.diag.sel = saved.sel.filter((id) => Diagnose.PROBLEMS.some((p) => p.id === id));
  } catch { /* storage blocked */ }
  const diagFil = () => Object.fromEntries(Object.entries(DIAG_FIELDS).map(([k, sel]) => [k, $(sel).value]));
  const diagSave = () => { try { localStorage.setItem(DIAG_KEY, JSON.stringify({ fil: diagFil(), sel: state.diag.sel })); } catch { /* ignore */ } };
  for (const sel of Object.values(DIAG_FIELDS)) $(sel).addEventListener("input", () => { diagSave(); renderDiag(); });
  $("#diagItem").onchange = () => { state.diag.uid = $("#diagItem").value; renderDiag(); };

  const diagGeo = new Map(); // uid -> overhangHist result | null
  function diagDrawables(it, geo) {
    if (it.kind === "plate") return geo.plates.get(it.plateId) || [];
    const all = [...geo.plates.values()].flat();
    return it.objId != null ? all.filter((d) => d.objId === it.objId) : all;
  }

  function renderDiag() {
    const it = findItem(state.diag.uid) || findItem(state.sel.A);
    if (!it) return;
    state.diag.uid = it.uid;
    $("#diagItem").innerHTML = optionsHtml(it.uid);
    if (!diagGeo.has(it.uid)) {
      diagGeo.set(it.uid, undefined); // loading
      it.project.loadGeometry().then((geo) => {
        diagGeo.set(it.uid, geo ? Diagnose.overhangHist(diagDrawables(it, geo), geo.stride || 1) : null);
      }).catch((err) => { console.error(err); diagGeo.set(it.uid, null); })
        .then(() => { if (state.tab === "diag" && state.diag.uid === it.uid) renderDiag(); });
    }
    const geo = diagGeo.get(it.uid);
    const C = Diagnose.context(it, geo && geo.objects ? geo : null, diagFil());
    renderDiagReport(it, C, geo);
    $("#diagProbs").innerHTML = Diagnose.PROBLEMS.map((p) => `<button type="button" class="dprob" data-id="${p.id}" aria-pressed="${state.diag.sel.includes(p.id)}">
      <b>${esc(Diagnose.tx(p.name))}</b><span>${esc(Diagnose.tx(p.look))}</span></button>`).join("");
    $("#diagProbs").querySelectorAll(".dprob").forEach((b) => (b.onclick = () => {
      const id = b.dataset.id, sel = state.diag.sel;
      state.diag.sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
      diagSave();
      renderDiag();
    }));
    renderDiagResults(C);
  }

  function renderDiagReport(it, C, geo) {
    const f2 = (x) => String(+(+x).toFixed(2));
    const specs = [[t("printer"), C.s("printer_settings_id")], [t("process"), C.s("print_settings_id")],
      [t("filaments"), C.filName], [t("fType"), C.ftype || "—"],
      [t("dLayer"), C.vlh ? t("dVar", { a: f2(C.vlh.min), b: f2(C.vlh.max) }) : `${C.lh} mm`],
      [t("dWalls"), `${C.g("wall_loops")} / ${C.s("sparse_infill_density")}`], [t("dOuter"), `${C.owSpeed} mm/s`],
      [t("dTemps"), `${C.temp} / ${C.g(C.bedKey)} °C`],
      [t("dSupport"), C.supportOn ? `${C.s("support_type")}, ${t("dThr", { v: C.thr })}` : t("dOff")]];
    const dl = `<dl class="dspecs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v || "—")}</dd></div>`).join("")}</dl>`;

    let zones;
    if (geo === undefined) zones = `<p class="muted small">${esc(t("viewerLoading"))}</p>`;
    else if (!C.hasGeo) zones = `<p class="muted small">${esc(t("diagNoGeo"))}</p>`;
    else {
      const rows = C.zones.map((z) => ({ name: Diagnose.tx(z.name), sub: t("zDeg", { a: Math.round(z.a), b: Math.round(Math.min(z.b, 90)) }), area: z.area, sp: `${z.speed} mm/s`, hot: z.full && z.area > 50 }));
      if (C.supportOn) rows.push({ name: t("zOnSupports"), sub: t("zAbove", { a: 90 - C.thr }), area: C.supArea, sp: t("zSupports"), dim: true });
      const mx = Math.max(1, ...rows.map((r) => r.area));
      const what = t(it.kind === "plate" ? "whatPlate" : it.objId != null ? "whatObj" : "whatAll");
      zones = `<p class="muted small">${esc(t("diagZonesNote", { what, lh: C.lh, lw: f2(C.owLw) }))}</p>
        <div class="dchart">${rows.map((r) => `<div class="drow"><div class="dnm"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small>${r.hot ? `<small class="dhot">${esc(t("zFull"))}</small>` : ""}</div>
          <div class="dtrack"><div class="dbar${r.hot ? " hot" : r.dim ? " dim" : ""}" style="width:${((r.area / mx) * 100).toFixed(1)}%"></div></div>
          <div class="dval">${(r.area / 100).toFixed(1)} cm²<small>${esc(r.sp)}</small></div></div>`).join("")}</div>`;
    }

    const lim = C.limit > 0 && Number.isFinite(C.limit) ? C.limit : 0, top = Math.max(lim * 1.2, ...C.flows.map((f) => f.flow), 1);
    const flows = `<p class="muted small">${esc(t("diagFlowsNote", { v: lim ? lim.toFixed(1) : "—", src: t(C.limitUser > 0 ? "limUser" : "limFile"), h: f2(C.lhMax) }))}</p>
      <div class="dchart">${C.flows.map((f) => `<div class="drow"><div class="dnm"><b>${esc(Diagnose.tx(f.name))}</b><small>${f.speed} mm/s · ${f2(f.h)} × ${f2(f.w)} mm</small></div>
        <div class="dtrack"><div class="dbar${lim && f.flow > lim ? " hot" : ""}" style="width:${((Math.min(f.flow, top) / top) * 100).toFixed(1)}%"></div>${lim ? `<div class="dlim" style="left:${((lim / top) * 100).toFixed(1)}%"></div>` : ""}</div>
        <div class="dval">${f.flow.toFixed(1)}<small>mm³/s</small></div></div>`).join("")}</div>`;

    $("#diagReport").innerHTML = `${dl}<h3>${esc(t("diagZones"))}</h3>${zones}<h3>${esc(t("diagFlows"))}</h3>${flows}`;
  }

  function renderDiagResults(C) {
    const res = state.diag.last = Diagnose.run(C, state.diag.sel);
    const tx = Diagnose.tx;
    const label = (f) => (f.label ? tx(f.label) : meta(f.key).label);
    $("#diagRes").innerHTML = !res.length ? `<p class="muted">${esc(t("diagPick"))}</p>` : res.map((r) => `<h3 class="dproblem">${esc(tx(r.name))}</h3>
      ${r.findings.length ? `<div class="tablewrap"><table class="dtable"><thead><tr><th>${esc(t("rating"))}</th><th>${esc(t("thSetting"))}</th><th>${esc(t("thNowSug"))}</th><th>${esc(t("thWhy"))}</th></tr></thead><tbody>
        ${r.findings.map((f) => `<tr class="dsev${f.sev}"><td class="dsev">${esc(t("sev" + f.sev))}</td>
          <td><b>${esc(label(f))}</b>${f.key ? `<br><code>${esc(f.key)}</code>` : ""}${f.src && f.src !== "g" && f.src !== "calc" ? ` <span class="src s-${esc(f.src)}">${esc(srcName(f.src))}</span>` : ""}</td>
          <td class="dchg"><s>${esc(tx(f.cur))}</s><br><b>→ ${esc(tx(f.sug))}</b></td>
          <td>${esc(tx(f.why))}<div class="muted small">${esc(t("diagWhere"))} ${esc(tx(f.where))}</div></td></tr>`).join("")}
      </tbody></table></div>` : `<p class="muted">${esc(t("diagNothing"))}</p>`}`).join("");
  }

  $("#diagCopy").onclick = async () => {
    const tx = Diagnose.tx;
    const md = state.diag.last.map((r) => `### ${tx(r.name)}\n` + r.findings.filter((f) => f.sev > 0).map((f) =>
      `- **${f.label ? tx(f.label) : meta(f.key).label}**${f.key ? ` (\`${f.key}\`)` : ""}: ${tx(f.cur)} → ${tx(f.sug)} — ${tx(f.where)}`).join("\n")).join("\n\n");
    try { await navigator.clipboard.writeText(md); $("#diagCopy").textContent = t("copied"); }
    catch { /* clipboard blocked */ }
    setTimeout(() => ($("#diagCopy").textContent = t("copyMd")), 1500);
  };

  render();
})();
