"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NUM = /^\s*-?\d+(\.\d+)?\s*%?\s*$/;
  const num = (v) => (v != null && NUM.test(v) ? parseFloat(v) : null);

  const state = { projects: [], tags: {}, sel: { A: null, B: null }, tab: "compare" };

  // ---------- wczytywanie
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
      catch (err) { console.error(err); $("#errors").insertAdjacentHTML("beforeend", `<div class="err">${esc(f.name)}: ${esc(err.message)}</div>`); }
    }
    addProjects(ok);
  }

  function addProjects(list) {
    if (!list.length) return;
    state.projects.push(...list);
    const all = allItems();
    // Domyślny wybór: pierwszy obiekt z dwóch różnych (najnowszych) plików albo dwa kolejne elementy.
    const pickDefault = (proj) => proj.items.find((i) => i.kind === "object") || proj.items[0];
    if (!state.sel.A || !findItem(state.sel.A)) state.sel.A = pickDefault(state.projects[0]).uid;
    if (!state.sel.B || !findItem(state.sel.B) || state.sel.B === state.sel.A) {
      const other = state.projects.length > 1 ? pickDefault(state.projects[state.projects.length - 1]) : all.find((i) => i.uid !== state.sel.A && i.kind !== "global");
      state.sel.B = (other || all[0]).uid;
    }
    render();
  }

  const allItems = () => state.projects.flatMap((p) => p.items.map((i) => Object.assign(i, { project: p })));
  const findItem = (uid) => allItems().find((i) => i.uid === uid);
  function itemName(it, withFile = true) {
    const pl = it.plateId != null && it.kind !== "plate" ? ` · płyta ${it.plateId}` : "";
    const parent = it.kind === "part" ? `${it.parentLabel} → ` : "";
    return `${parent}${it.label}${pl}${withFile ? ` — ${it.project.fileName}` : ""}`;
  }

  // ---------- render główny
  function render() {
    const has = state.projects.length > 0;
    $("#tabs").hidden = !has;
    $("#tab-compare").hidden = !has || state.tab !== "compare";
    $("#tab-group").hidden = !has || state.tab !== "group";
    renderProjects();
    if (!has) return;
    if (state.tab === "compare") { renderPickers(); renderCompare(); } else renderGroup();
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
        <div class="proj-head"><b>${esc(p.fileName)}</b><button class="ghost" data-rm="${p.id}" title="Usuń">✕</button></div>
        <dl>
          <dt>Slicer</dt><dd>${esc(p.slicer)}</dd>
          <dt>Drukarka</dt><dd>${esc(first("printer_settings_id") !== "—" ? first("printer_settings_id") : first("printer_model"))}</dd>
          <dt>Proces</dt><dd>${esc(first("print_settings_id"))}</dd>
          <dt>Filamenty</dt><dd>${fils.map((f, i) => `<span class="swatch" style="background:${esc(cols[i] || "#ccc")}"></span>${esc(f)}`).join("<br>") || "—"}</dd>
          <dt>Zmienione vs preset</dt><dd>${p.userModified.size} ustawień</dd>
        </dl>
        <div class="plates">${p.plates.map((pl) => `<div class="plate">${pl.thumb ? `<img src="${pl.thumb}" alt="">` : `<div class="noimg">brak podglądu</div>`}
          Płyta ${esc(pl.id)}${pl.name ? `<br>${esc(pl.name)}` : ""}<br><span class="muted">${pl.objectIds.length} obiekt(y)${pl.slice?.prediction ? ` · ${Parse3MF.fmtTime(pl.slice.prediction)}` : ""}</span></div>`).join("")}</div>
      </div>`;
    }).join("");
    $("#projects").querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => {
      state.projects = state.projects.filter((p) => p.id !== +b.dataset.rm);
      if (!findItem(state.sel.A)) state.sel.A = allItems()[0]?.uid ?? null;
      if (!findItem(state.sel.B)) state.sel.B = allItems()[1]?.uid ?? state.sel.A;
      render();
    }));
  }

  // ---------- wybór A/B
  function optionsHtml(selected) {
    return state.projects.map((p) => `<optgroup label="📄 ${esc(p.fileName)}">${p.items.map((it) => {
      const ind = { global: "", plate: "", object: "   ", part: "      ↳ " }[it.kind];
      const icon = { global: "⚙ ", plate: "▦ ", object: "🧊 ", part: "" }[it.kind];
      const tag = state.tags[it.uid] === "good" ? " 👍" : state.tags[it.uid] === "bad" ? " 👎" : "";
      return `<option value="${it.uid}" ${it.uid === selected ? "selected" : ""}>${ind}${icon}${esc(it.label)}${tag}</option>`;
    }).join("")}</optgroup>`).join("");
  }

  function taggerHtml(uid) {
    const t = state.tags[uid];
    return `<span class="muted">Ten wydruk:</span>
      <button type="button" data-tag="good" class="${t === "good" ? "on-good" : ""}">👍 dobry</button>
      <button type="button" data-tag="bad" class="${t === "bad" ? "on-bad" : ""}">👎 zły</button>
      <button type="button" data-tag="" title="bez oceny">?</button>`;
  }

  function renderPickers() {
    for (const side of ["A", "B"]) {
      const box = $(`.picker[data-side=${side}]`);
      const sel = box.querySelector("select");
      sel.innerHTML = optionsHtml(state.sel[side]);
      sel.onchange = () => { state.sel[side] = sel.value; render(); };
      const tg = box.querySelector(".tagger");
      tg.innerHTML = taggerHtml(state.sel[side]);
      tg.querySelectorAll("button").forEach((b) => (b.onclick = () => { setTag(state.sel[side], b.dataset.tag); render(); }));
      const it = findItem(state.sel[side]);
      const notes = [`Plik: ${it.project.fileName}`, ...it.notes];
      box.querySelector(".notes").innerHTML = notes.map((n) => `<li>${esc(n)}</li>`).join("");
    }
  }
  function setTag(uid, t) { if (t) state.tags[uid] = t; else delete state.tags[uid]; }

  // ---------- porównanie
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
      const info = SettingsMeta.info(k);
      const same = sameVal(va, vb);
      let delta = null, score = 0;
      if (!same) {
        const na = num(va), nb = num(vb);
        if (na !== null && nb !== null) {
          const pct = na !== 0 ? ((nb - na) / Math.abs(na)) * 100 : null;
          delta = { abs: nb - na, pct };
          score = info.weight * (1 + Math.min(Math.abs(pct ?? 100) / 50, 2));
        } else score = info.weight * (va === undefined || vb === undefined ? 1 : 1.5);
      }
      return {
        key: k, info, va, vb, sa: ea?.src, sb: eb?.src, same, delta, score,
        modA: A.project.userModified.has(k), modB: B.project.userModified.has(k),
      };
    });
  }

  const CATS = SettingsMeta.CATEGORIES;
  $("#cat").insertAdjacentHTML("beforeend", CATS.map((c) => `<option>${esc(c)}</option>`).join(""));
  ["#onlyDiff", "#hideMeta", "#onlyImportant", "#cat", "#search"].forEach((s) => $(s).addEventListener("input", () => renderCompare()));

  function visibleRows(rows) {
    const onlyDiff = $("#onlyDiff").checked, hideMeta = $("#hideMeta").checked, imp = $("#onlyImportant").checked;
    const cat = $("#cat").value, q = $("#search").value.trim().toLowerCase();
    return rows.filter((r) => (!onlyDiff || !r.same) && (!hideMeta || r.info.weight > 0) && (!imp || r.info.weight >= 2)
      && (!cat || r.info.cat === cat)
      && (!q || r.key.toLowerCase().includes(q) || r.info.label.toLowerCase().includes(q)));
  }

  const weightDots = (w) => `<span class="w">${"●".repeat(w)}</span><span class="w dim">${"●".repeat(3 - w)}</span>`;
  function fmtDelta(d) {
    if (!d) return "";
    const s = (x) => (x > 0 ? "+" : "") + (Math.round(x * 1000) / 1000);
    return `${s(d.abs)}${d.pct != null && isFinite(d.pct) ? ` (${s(Math.round(d.pct))}%)` : ""}`;
  }
  function valHtml(v, src, mod) {
    if (v === undefined) return `<span class="missing">brak</span>`;
    const body = v.length > 120 || v.includes("\n")
      ? `<details><summary>${esc(v.slice(0, 60).replace(/\n/g, " ⏎ "))}…</summary><pre>${esc(v)}</pre></details>`
      : esc(v === "" ? "(puste)" : v);
    return `${body}${src && src !== "projekt" ? `<span class="src s-${src}">${src}</span>` : ""}${mod ? `<span class="mod" title="zmienione względem presetu systemowego">✎</span>` : ""}`;
  }

  let lastRows = [];
  function renderCompare() {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    if (!A || !B) return;
    const rows = compareRows(A, B);
    const diffs = rows.filter((r) => !r.same && r.info.weight > 0);
    const vis = visibleRows(rows).sort((x, y) => CATS.indexOf(x.info.cat) - CATS.indexOf(y.info.cat) || y.info.weight - x.info.weight || x.info.label.localeCompare(y.info.label, "pl"));
    lastRows = vis;

    $("#summary").textContent = A === B
      ? "A i B to ten sam element."
      : `${diffs.length} różnic w ustawieniach (w tym ${diffs.filter((r) => r.info.weight >= 3).length} o dużym wpływie) · pokazano ${vis.length} z ${rows.length} ustawień`;

    // podejrzani
    const tA = state.tags[A.uid], tB = state.tags[B.uid];
    const sus = diffs.filter((r) => r.info.weight >= 2).sort((x, y) => y.score - x.score).slice(0, 9);
    const goodBad = tA && tB && tA !== tB;
    $("#suspects").innerHTML = sus.length ? `<div class="card"><h2>Najbardziej podejrzane różnice</h2>
      <p class="muted small">${goodBad ? `A jest oznaczony jako ${tA === "good" ? "👍 dobry" : "👎 zły"}, B jako ${tB === "good" ? "👍 dobry" : "👎 zły"}. Kierunek opisano z perspektywy złego wydruku.` : "Oznacz A i B jako 👍/👎, a opisy pokażą kierunek zmiany w złym wydruku."}</p>
      <div class="suspects">${sus.map((r) => {
        let dir = "";
        if (goodBad && r.delta) {
          const badHigher = (tB === "bad") === (r.delta.abs > 0);
          dir = `<div><b>W złym wydruku: ${badHigher ? "wyższa" : "niższa"} wartość</b></div>`;
        } else if (goodBad) {
          dir = `<div><b>Zły wydruk: ${esc(tB === "bad" ? r.vb ?? "brak" : r.va ?? "brak")}</b></div>`;
        }
        return `<div class="sus"><div class="lbl">${esc(r.info.label)} ${weightDots(r.info.weight)}</div>
          <div class="vals"><span style="color:var(--a)">A</span> ${esc(r.va ?? "brak")} → <span style="color:var(--b)">B</span> ${esc(r.vb ?? "brak")} <span class="muted">${fmtDelta(r.delta)}</span></div>
          ${dir}<div class="hint">${esc(r.info.hint)}</div></div>`;
      }).join("")}</div></div>` : "";

    let lastCat = null;
    const body = vis.map((r) => {
      let catRow = "";
      if (r.info.cat !== lastCat) { lastCat = r.info.cat; catRow = `<tr class="cat"><td colspan="5">${esc(lastCat)}</td></tr>`; }
      return `${catRow}<tr class="${r.same ? "" : "diff"}">
        <td>${esc(r.info.label)}<div class="key">${esc(r.key)}</div>${r.info.hint && !r.same ? `<div class="hint-row">${esc(r.info.hint)}</div>` : ""}</td>
        <td class="va">${valHtml(r.va, r.sa, r.modA)}</td>
        <td class="vb">${valHtml(r.vb, r.sb, r.modB)}</td>
        <td class="delta">${fmtDelta(r.delta)}</td>
        <td>${weightDots(r.info.weight)}</td></tr>`;
    }).join("");
    $("#table").innerHTML = `<thead><tr><th>Ustawienie</th><th>A: ${esc(itemName(A))}</th><th>B: ${esc(itemName(B))}</th><th>Δ (B−A)</th><th>Wpływ</th></tr></thead>
      <tbody>${body || `<tr><td colspan="5" class="muted">Brak różnic przy obecnych filtrach 🎉</td></tr>`}</tbody>`;
  }

  // ---------- eksport
  $("#csv").onclick = () => {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    const lines = [["kategoria", "ustawienie", "klucz", `A: ${itemName(A)}`, `B: ${itemName(B)}`, "zrodlo A", "zrodlo B", "roznica", "wplyw"].map(q).join(";")];
    for (const r of lastRows) lines.push([r.info.cat, r.info.label, r.key, r.va, r.vb, r.sa, r.sb, r.same ? "" : "TAK", r.info.weight].map(q).join(";"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" }));
    a.download = "slicer-diff.csv";
    a.click();
  };
  $("#md").onclick = async () => {
    const A = findItem(state.sel.A), B = findItem(state.sel.B);
    const c = (s) => String(s ?? "brak").replace(/\|/g, "\\|").replace(/\n/g, " ").slice(0, 80);
    const md = [`| Ustawienie | A: ${c(itemName(A))} | B: ${c(itemName(B))} |`, "|---|---|---|",
      ...lastRows.filter((r) => !r.same).map((r) => `| ${c(r.info.label)} (\`${r.key}\`) | ${c(r.va)} | ${c(r.vb)} |`)].join("\n");
    try { await navigator.clipboard.writeText(md); $("#md").textContent = "skopiowano ✓"; }
    catch { prompt("Skopiuj:", md); }
    setTimeout(() => ($("#md").textContent = "kopiuj Markdown"), 1500);
  };

  // ---------- analiza grupowa
  function renderGroup() {
    const items = allItems().filter((i) => i.kind !== "global");
    $("#itemsTable").innerHTML = `<thead><tr><th>Element</th><th>Plik</th><th>Ocena</th></tr></thead><tbody>${items.map((it) => {
      const t = state.tags[it.uid];
      return `<tr><td>${{ plate: "▦ ", object: "🧊 ", part: "↳ " }[it.kind] || ""}${esc(itemName(it, false))}</td><td class="muted">${esc(it.project.fileName)}</td>
        <td class="tagbtns" data-uid="${it.uid}"><button type="button" data-tag="good" class="${t === "good" ? "on-good" : ""}">👍</button>
        <button type="button" data-tag="bad" class="${t === "bad" ? "on-bad" : ""}">👎</button>
        <button type="button" data-tag="">?</button></td></tr>`;
    }).join("")}</tbody>`;
    $("#itemsTable").querySelectorAll(".tagbtns button").forEach((b) => (b.onclick = () => { setTag(b.parentElement.dataset.uid, b.dataset.tag); render(); }));

    const good = allItems().filter((i) => state.tags[i.uid] === "good");
    const bad = allItems().filter((i) => state.tags[i.uid] === "bad");
    if (!good.length || !bad.length) {
      $("#groupResult").innerHTML = `<p class="muted">Oznacz co najmniej jeden element jako 👍 i jeden jako 👎 (masz ${good.length} 👍 i ${bad.length} 👎).</p>`;
      return;
    }
    const keys = new Set([...good, ...bad].flatMap((i) => Object.keys(i.effective)));
    const res = [];
    for (const k of keys) {
      const info = SettingsMeta.info(k);
      if (info.weight === 0) continue;
      const gv = good.map((i) => i.effective[k]?.value ?? "—"), bv = bad.map((i) => i.effective[k]?.value ?? "—");
      const all = [...gv, ...bv];
      if (all.every((v) => sameVal(v, all[0]))) continue;
      const gn = gv.map(num), bn = bv.map(num);
      const numeric = [...gn, ...bn].every((x) => x !== null);
      let kind = null, suggestion = "";
      if (numeric) {
        const gmin = Math.min(...gn), gmax = Math.max(...gn), bmin = Math.min(...bn), bmax = Math.max(...bn);
        const unit = gv[0].includes("%") ? "%" : "";
        const rng = (a, b) => (a === b ? `${a}${unit}` : `${a}–${b}${unit}`);
        if (gmax < bmin) { kind = "full"; suggestion = `Dobre: ${rng(gmin, gmax)}, złe: ${rng(bmin, bmax)} → trzymaj ≤ ${gmax}${unit}`; }
        else if (bmax < gmin) { kind = "full"; suggestion = `Dobre: ${rng(gmin, gmax)}, złe: ${rng(bmin, bmax)} → trzymaj ≥ ${gmin}${unit}`; }
        else if (gmin === gmax && bn.some((x) => x !== gmin)) { kind = "part"; suggestion = `Wszystkie dobre mają ${gmin}${unit}; część złych inne wartości`; }
      } else {
        const gs = new Set(gv), bs = new Set(bv);
        if ([...gs].every((v) => !bs.has(v))) { kind = "full"; suggestion = `Dobre używają: ${[...gs].join(", ")}`; }
        else if (gs.size === 1 && bv.some((v) => v !== gv[0])) { kind = "part"; suggestion = `Wszystkie dobre: ${gv[0]}; część złych inne`; }
      }
      if (kind) res.push({ k, info, gv, bv, kind, suggestion, score: (kind === "full" ? 10 : 0) + info.weight });
    }
    res.sort((a, b) => b.score - a.score || a.info.label.localeCompare(b.info.label, "pl"));
    const uniq = (arr) => [...new Set(arr)].map((v) => `<span>${esc(v.length > 40 ? v.slice(0, 40) + "…" : v)}</span>`).join("");
    $("#groupResult").innerHTML = `<p class="muted small">${good.length} 👍 vs ${bad.length} 👎. <span class="sep-full">Rozdziela</span> = żadna wartość z dobrych nie występuje w złych (lub zakresy liczbowe się nie nakładają).
      <span class="sep-part">Częściowo</span> = dobre są zgodne, a złe nie. To korelacja, nie dowód — przy 1–2 przykładach wiele różnic jest przypadkowych; ustawienia o dużym wpływie (●●●) sprawdzaj najpierw.</p>
      ${res.length ? `<div class="tablewrap"><table><thead><tr><th>Ustawienie</th><th>Wpływ</th><th class="good-col">👍 dobre</th><th class="bad-col">👎 złe</th><th>Ocena</th><th>Sugestia</th></tr></thead><tbody>
      ${res.map((r) => `<tr><td>${esc(r.info.label)}<div class="key">${esc(r.k)}</div></td><td>${weightDots(r.info.weight)}</td>
        <td class="good-col vals-list">${uniq(r.gv)}</td><td class="bad-col vals-list">${uniq(r.bv)}</td>
        <td>${r.kind === "full" ? `<span class="sep-full">Rozdziela</span>` : `<span class="sep-part">Częściowo</span>`}</td>
        <td>${esc(r.suggestion)}${r.info.hint ? `<div class="hint-row">${esc(r.info.hint)}</div>` : ""}</td></tr>`).join("")}
      </tbody></table></div>` : `<p>Nie znaleziono ustawień, które spójnie różnią dobre od złych. Przyczyna może leżeć w geometrii modelu, orientacji, filamencie (wilgoć) albo stanie drukarki.</p>`}`;
  }

  render();
})();
