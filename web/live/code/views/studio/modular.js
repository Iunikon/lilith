/* ---------------------------------------------------------------- modular --- */
/* ESTUDIO > Modular: the sound's matrix as a patch bay, after Stallion's editor (editor.html PATCH BAY, EberonLtd).
   The outputs (sources) in three rows on top, the inputs (destinations) below in modules, both in the FM-1 MATRIX
   page's order; a cable is a slot (MX: the 12 slots' SRC ids, DST +1, AMT +2). Drag from a jack to a jack of the other
   kind: the first free slot takes it at +32. Tap a cable: its amount and a button to take it out. A cable's end
   dragged away from every jack takes it out too. Colours mean the signal: pitch blue, gate yellow, envelope green,
   modulation orange, performance purple, +V white (the knob colours of LILITH). */
const MOD_COL = { pitch: "var(--k1)", gate: "var(--k3)", env: "var(--k2)", mod: "var(--k4)", perf: "#c46bff", dc: "var(--tx)" };
const MOD_PERF = new Set([5, 7, 8, 16, 17, 18, 19, 20, 21, 22, 23, 29, 30]);   /* VEL MW AT MAC1-4 BEND POLAT CHNAT RIBBN CC A/B */
const modType = (c) => (c === 6 ? "pitch" : c === 27 || c === 28 ? "gate" : c === 3 || c === 4 ? "env" : c === 26 ? "dc" : MOD_PERF.has(c) ? "perf" : "mod");
const modInCol = (c) => ([1, 18, 19].includes(c) ? MOD_COL.pitch : c >= 23 && c <= 26 ? MOD_COL.gate : "var(--line-2)");
const MOD_OUT = [1, 24, 25, 2, 26, 3, 4, 28, 6, 5, 27, 8, 21, 22, 7, 20, 23, 29, 30, 15, 9, 10, 11, 12, 13, 14, 16, 17, 18, 19];
const MOD_IN = [
  [["CONTROL", [27]], ["LFOs", [[31, "RATE"], 25, [6, "RATE"], 26]], ["OSCILLATORS", [1, 18, 3, 20, 19, 34, 35, 36]]],
  [["FILTERS", [2, 33, 16, 22, 21, 17]], ["ENVELOPES", [23, 32, 24, 15]]],
  [["SENDS", [28, 29, 30]], ["AMP", [4, 5]], ["EDIT", [7, 8, 9, 10, 11, 12, 13, 14]]],
];
const MB = { W: 1248, OY: [80, 158, 236], OM: 62, IY: 374, IRH: 134, IM: 10, GAP: 0.5, JR: 16, CH: 12, HIT: 40, AWAY: 70 };
const MOD = { drag: null, sel: null, arm: "", pick: { k: "" }, fx: null, fy: null, barFor: undefined };   /* arm: a jack tapped, waiting for its other end; fx, fy: where the knobs' window was moved to */   /* fx, fy: where the knobs' window was moved to */
/* what a tap on a module or an output opens beside the bay: the FM-1 pages that set it (LAYOUT titles) */
const MOD_PG_MOD = { CONTROL: ["MOD"], LFOs: ["LFO", "LFO 2", "LFO 3"], OSCILLATORS: ["EDIT 2", "VOICE", "VOICE 2"], FILTERS: ["EDIT 1", "FILTER"],
  ENVELOPES: ["ENV", "ENV 2"], SENDS: ["FX", "DLY", "REVERB", "CHORUS"], AMP: ["VOICE 2", "EQ+COMP"], EDIT: ["EDIT 1", "EDIT 2"] };
const MOD_PG_OUT = { LFO1: ["LFO", "LFO DEST"], LFO2: ["LFO 2"], LFO3: ["LFO 3"], ENV1: ["ENV", "ENV DEST"], ENV2: ["ENV 2", "ENV 2 LOOP"],
  SEQ1: ["MOD SEQ 2"], SEQ2: ["MOD SEQ 2"], SEQ3: ["MOD SEQ 2"], SEQ4: ["MOD SEQ 2"], MAC1: ["MACROS"], MAC2: ["MACROS"], MAC3: ["MACROS"], MAC4: ["MACROS"],
  VEL: ["MOD"], MW: ["MOD"], AT: ["MOD"], KEY: ["VOICE"], SLIDE: ["VOICE"] };
const modOn = () => !!M.link && !!desc(0, MX[0]) && !!desc(0, MX[0] + 1);
const modNames = () => ({ src: (desc(0, MX[0]) || {}).names || [], dst: (desc(0, MX[0] + 1) || {}).names || [] });
const modEng = () => (M.info && M.info.engines && M.info.engines[M.engine]) || "";
const modName = (names, out, c) => { const l = names[c] || String(c); return !out && c >= 7 && c <= 14 && l !== `E${c - 6}` ? `E${c - 6} ${l}` : l; };
const modAmt = (a) => (a > 0 ? "+" : "") + a;
const MOD_K = { pitch: 0, env: 1, gate: 2, mod: 3, perf: 3, dc: 0 };   /* a cable's AMT tile takes the knob colour of its signal */
const modFull = () => modFree() < 0;
function modCables() {
  const a = [];
  MX.forEach((id, i) => { const s = val(0, id) | 0, d = val(0, id + 1) | 0; if (s && d) a.push({ n: i, id, s, d, a: val(0, id + 2) | 0 }); });
  return a;
}
const modFree = () => MX.findIndex((id) => !val(0, id) || !val(0, id + 1));
function modLay() {
  const { src, dst } = modNames(), jacks = new Map(), mods = [], W = MB.W;
  const jack = (out, c, x, y, hw, cap, mod) => {
    const names = out ? src : dst, k = (out ? "o:" : "i:") + c;
    if (!c || c >= names.length || jacks.has(k)) return;
    jacks.set(k, { k, out, c, x: Math.round(x), y: Math.round(y), hw: Math.floor(hw), label: names[c] || String(c), cap: cap || "",
      name: modName(names, out, c), col: out ? MOD_COL[modType(c)] : modInCol(c), mod: mod || "" });
  };
  const placedO = new Set(MOD_OUT), outs = MOD_OUT.filter((c) => c < src.length);
  src.forEach((_, c) => { if (c && !placedO.has(c)) outs.push(c); });
  const grp = (c) => { const l = src[c] || ""; return /^LFO/.test(l) ? 0 : /^ENV/.test(l) ? 1 : /^SEQ/.test(l) ? 2 : /^MAC/.test(l) ? 3 : modType(c) === "perf" ? 4 : 5; };
  outs.sort((a, b) => grp(a) - grp(b));   /* (by kind, as the inputs are in modules: LFO, ENV, SEQ, MAC, performance, the rest) */
  const per = Math.max(1, Math.ceil(outs.length / 3)), ostep = (W - 2 * MB.OM) / Math.max(1, per - 1);
  outs.forEach((c, i) => jack(true, c, MB.OM + (i % per) * ostep, MB.OY[Math.floor(i / per)] ?? MB.OY[2], ostep / 2));
  const placedI = new Set(MOD_IN.flatMap((r) => r.flatMap(([, js]) => js.map((j) => (Array.isArray(j) ? j[0] : j)))));
  const rows = MOD_IN.map((row) => row.map(([t, js]) => [t === "EDIT" ? `EDIT ${modEng()}` : t,
    js.map((j) => (Array.isArray(j) ? j : [j, ""])).filter(([c]) => c < dst.length), t]).filter(([, js]) => js.length));
  const more = []; dst.forEach((_, c) => { if (c && !placedI.has(c)) more.push([c, ""]); });
  if (more.length) rows[rows.length - 1].push(["MORE", more, "MORE"]);
  let y = MB.IY;
  for (const row of rows) {
    const room = W - 2 * MB.IM, gaps = (row.length - 1) * MB.GAP;
    let step = room / (row.reduce((n, [, js]) => n + js.length, 0) + gaps);
    const wt = row.map(([t, js]) => Math.max(js.length, (t.length * MB.CH + 24) / step));
    step = room / (wt.reduce((a, b) => a + b, 0) + gaps);
    let x = MB.IM;
    row.forEach(([t, js, key], gi) => {
      const w = wt[gi] * step, x0 = x + (w - js.length * step) / 2;
      mods.push({ t, key, x: Math.round(x + 3), y: y - 52, w: Math.round(w - 6), h: 130 });
      js.forEach(([c, cap], i) => {
        const e = c >= 7 && c <= 14 && M.info && desc(0, M.info.pe0 + c - 7), el = e && e.label;   /* E1..E8: the engine's EDIT values, by name */
        jack(false, c, x0 + i * step + step / 2, y, step / 2, cap || (el && el !== (dst[c] || "") ? el : ""), key);
      });
      x += w + MB.GAP * step;
    });
    y += MB.IRH;
  }
  return { w: W, h: y - MB.IRH + 84, jacks, mods };
}
const modCurve = (x1, y1, x2, y2) => { const s = y2 >= y1 ? 1 : -1, k = Math.max(60, Math.abs(y2 - y1) * 0.5); return `M${x1} ${y1}C${x1} ${y1 + s * k} ${x2} ${y2 - s * k} ${x2} ${y2}`; };
function modSvg() {
  const L = modLay(), cab = modCables(), dr = MOD.drag || (MOD.arm ? { from: MOD.arm, x: null } : null), from = dr && L.jacks.get(dr.from);
  if (MOD.sel != null && !cab.some((c) => c.n === MOD.sel)) MOD.sel = null;
  const o = [`<svg class="mdb" id="mdb" viewBox="0 0 ${L.w} ${L.h}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Conexiones del modular">`,
    `<text class="mdsec" x="8" y="26">SALIDAS</text><text class="mdsec" x="8" y="${MB.IY - 66}">ENTRADAS</text><text class="mdcap mdleg" x="150" y="${MB.IY - 66}">salida: relleno · entrada: hueco · anillo azul pide afinación, amarillo pide disparo, gris cualquier señal</text>`];
  let lx = L.w - 8;
  for (const [ty, tx] of [["dc", "+V"], ["perf", "PERF"], ["mod", "MOD"], ["env", "ENV"], ["gate", "GATE"], ["pitch", "PITCH"]]) {
    lx -= 36 + tx.length * MB.CH; o.push(`<rect x="${lx}" y="13" width="28" height="10" rx="5" style="fill:${MOD_COL[ty]}"/><text class="mdleg" x="${lx + 36}" y="26">${tx}</text>`); lx -= 18;
  }
  for (const m of L.mods) o.push(`<rect class="mdmod${MOD.pick.k === "m:" + m.key ? " mdpk" : ""}" data-mod="${m.key}" x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}" rx="8"/>`);
  const near = dr && dr.x != null && (() => { const n = modAt(dr.x, dr.y, L); return n && from && n.out !== from.out ? n.k : ""; })();
  const st = (j) => (dr ? (j.k === dr.from ? " from" : from && j.out !== from.out ? (j.k === near ? " ok near" : " ok") : " bad") : "");
  const focus = MOD.arm || (L.jacks.has(MOD.pick.k) ? MOD.pick.k : "");   /* a jack tapped: only its cables stay bright */
  const ring = (j) => `<circle class="mdring" cx="${j.x}" cy="${j.y}" r="${MB.JR}" style="stroke:${j.col};fill:${j.out ? j.col : "var(--page)"}"/><circle class="mdhole" cx="${j.x}" cy="${j.y}" r="${j.out ? 6 : 9}"/>`;
  for (const j of L.jacks.values())
    o.push(`<g class="mdj${st(j)}${MOD.arm === j.k ? " arm" : ""}" data-jack="${j.k}"><title>${esc(j.name)}</title><circle class="mdhalo" cx="${j.x}" cy="${j.y}" r="${MB.JR + 10}"/>${ring(j)}</g>`);
  const plugged = new Set();
  for (const c of cab) {
    const a = L.jacks.get("o:" + c.s), b = L.jacks.get("i:" + c.d);
    if (!a || !b || (dr && dr.slot === c.n)) continue;
    plugged.add(a.k); plugged.add(b.k);
    const d = modCurve(a.x, a.y, b.x, b.y), col = MOD_COL[modType(c.s)], w = Math.round(4 + Math.abs(c.a) / 64 * 8);   /* (the stroke says how much; dashed: negative) */
    o.push(`<g class="mdc${c.n === MOD.sel ? " sel" : ""}${focus && focus !== a.k && focus !== b.k && c.n !== MOD.sel ? " dim" : ""}" data-slot="${c.n}"><title>${esc(`${a.name} → ${b.name} ${modAmt(c.a)}`)}</title>`,
      `<path class="mdcs" d="${d}" style="stroke-width:${w + 6}"/><path class="mdcc${c.a < 0 ? " neg" : ""}" d="${d}" style="stroke:${col};stroke-width:${w}"/>`,
      `<circle class="mdplug" data-end="${c.n}:s" cx="${a.x}" cy="${a.y}" r="11" style="fill:${col}"/><circle class="mdplug" data-end="${c.n}:d" cx="${b.x}" cy="${b.y}" r="11" style="fill:${col}"/></g>`);
  }
  for (const j of L.jacks.values()) if (!plugged.has(j.k)) o.push(`<g class="mdtop${st(j)}" aria-hidden="true">${ring(j)}</g>`);
  for (const m of L.mods) o.push(`<g class="mdmh" data-mod="${m.key}"><rect class="mdbg" x="${m.x + 4}" y="${m.y + 4}" width="${m.t.length * MB.CH + 12}" height="24" rx="3"/><text class="mdmt" x="${m.x + 10}" y="${m.y + 22}">${esc(m.t)}</text></g>`);
  for (const j of L.jacks.values()) {
    const tw = Math.max(3, j.label.length) * MB.CH + 12;
    o.push(`<g class="mdl${st(j)}${MOD.pick.k === j.k ? " mdpk" : ""}" data-jack="${j.k}"><rect class="mdgrip" x="${j.x - j.hw + 2}" y="${j.y + 18}" width="${2 * j.hw - 4}" height="${j.cap ? 60 : 32}"/>`,
      `<rect class="${j.out ? "mdlbox" : "mdbg"}" x="${j.x - tw / 2}" y="${j.y + 20}" width="${tw}" height="28" rx="3"${j.out ? ` style="stroke:${j.col}"` : ""}/>`,
      `<text class="mdlt" x="${j.x}" y="${j.y + 41}">${esc(j.label)}</text>`,
      j.cap ? `<text class="mdcap" x="${j.x}" y="${j.y + 70}">${esc(j.cap)}</text>` : "", `</g>`);
  }
  if (from && dr.x != null) {
    const d = modCurve(from.x, from.y, dr.x, dr.y);
    o.push(`<path class="mdcs" d="${d}"/><path class="mdcc" d="${d}" style="stroke:${from.out ? from.col : "var(--tx)"}"/>`);
  }
  o.push("</svg>");
  return o.join("");
}
/* the strip over the bay: the selected cable (its route, its AMT as the device's own tile: dragged like every value,
   fine with the finger held still, a double tap back to as loaded), or what to do next */
function modSelBar() {
  const c = modCables().find((x) => x.n === MOD.sel), { src, dst } = modNames();
  if (!c && MOD.undo) return `<div class="mdsel"><p class="mdhint">${MOD.undo.length} cables quitados.</p><button class="btn" data-md="undo"><svg class="i"><use href="#i-undo"/></svg>Deshacer</button></div>`;
  if (!c) {
    const L = MOD.arm && modLay(), j = L && L.jacks.get(MOD.arm);
    const t = j ? `${j.name}: ahora toca ${j.out ? "una entrada" : "una salida"} para unirlas, o la misma para soltar.`
      : modFull() ? `Matriz llena: las ${MX.length} ranuras tienen cable. Toca un cable y quítalo para poner otro.`
      : "Toca una salida y luego una entrada (o arrastra de una a otra) para poner un cable. Toca un módulo para ver sus perillas.";
    return `<p class="mdhint${modFull() && !j ? " full" : ""}" id="mdhint">${esc(t)}</p>`;
  }
  return `<div class="mdsel" style="--c:${MOD_COL[modType(c.s)]}"><span class="mdw"><b class="mdws">${esc(modName(src, true, c.s))}</b><span aria-hidden="true">→</span><b>${esc(modName(dst, false, c.d))}</b></span>
    <div class="mdamt">${tileP(0, MX[c.n] + 2, MOD_K[modType(c.s)], "MATRIX", false)}</div>
    <button class="btn" data-md="del">Quitar</button></div>`;
}
/* the knobs of what is picked: the FM-1's pages for that module or output, as the folders draw them (pageRow) */
function modKnobs() {
  const L = modLay(), k = MOD.pick.k, j = L.jacks.get(k);
  const key = k.startsWith("m:") ? k.slice(2) : j && !j.out ? j.mod : "";
  const name = k.startsWith("m:") ? (key === "EDIT" ? `EDIT ${modEng()}` : key) : j ? j.name : "";
  const titles = key ? MOD_PG_MOD[key] || [] : j ? MOD_PG_OUT[j.label] || [] : [];
  const pages = titles.map((t) => LAYOUT.find((p) => p.title === t && pageOn(p))).filter(Boolean)
    .map((p) => ({ title: p.title, folder: p.folder, s: p.scope, ids: p.ids }));
  const body = pages.map((p) => pageRow(p, null)).join("");
  return `<header class="mdkh" data-mdmove="1"><svg class="i"><use href="#i-knob"/></svg><b>${esc(name)}</b>${j && !k.startsWith("m:") ? `<span>${j.out ? "salida" : "entrada"}</span>` : ""}
    <button class="mdx" data-md="close" aria-label="Cerrar las perillas"><svg class="i"><use href="#i-x"/></svg></button></header>
    ${body || `<p class="pce">Esto no tiene perillas propias en el FM-1: se mueve solo con cables.</p>`}`;
}
function modularView() {
  if (!modOn()) return `<p class="pce">${M.link ? "Este FM-1 no publica su matriz." : "Conecta el FM-1 para ver y poner cables en su matriz."}</p>`;
  const n = modCables().length;
  return `<div class="md"><div class="mdtop2"><h2 class="mdt">Modular</h2><span class="num mdn${n >= MX.length ? " full" : ""}"><b>${n}</b> de ${MX.length} cables${n >= MX.length ? " · llena" : ""}</span>
      <button class="btn" data-md="clear"${n ? "" : " disabled"}>Quitar todos</button></div>
    <div class="mdmain"><div class="mdbar" id="mdfoot">${modSelBar()}</div><div class="mdbox"><div id="mdbox">${modSvg()}</div>
      <aside class="mdk" id="mdk" role="dialog" aria-label="Perillas"${MOD.pick.k ? "" : " hidden"} style="${modPos()}">${MOD.pick.k ? modKnobs() : ""}</aside></div></div></div>`;
}
function modRender(knobs) {
  if (S.folder !== "MODULAR") return;
  const box = $("mdbox"); if (!box) { renderWork(); return; }
  box.innerHTML = modSvg();
  const subj = `${MOD.sel}|${MOD.arm}|${modFull()}|${!!MOD.undo}|${MOD.sel != null ? JSON.stringify(modCables().find((x) => x.n === MOD.sel) || 0).replace(/"a":-?\d+/, "") : ""}`;
  if (subj !== MOD.barFor) { MOD.barFor = subj; $("mdfoot").innerHTML = modSelBar(); }
  if (knobs) { const k = $("mdk"); k.hidden = !MOD.pick.k; k.innerHTML = MOD.pick.k ? modKnobs() : ""; k.style.cssText = modPos(); }
  const nc = modCables().length, n = document.querySelector(".mdn");
  if (n) { n.classList.toggle("full", nc >= MX.length); n.innerHTML = `<b>${nc}</b> de ${MX.length} cables${nc >= MX.length ? " · llena" : ""}`; }
  const cl = document.querySelector('[data-md="clear"]'); if (cl && !cl.dataset.arm) cl.disabled = !nc;
}
function modPick(k) {
  if (k && MOD.fx == null && !isPhone()) {                     /* not moved yet: open on the side away from what was tapped */
    const L = modLay(), j = L.jacks.get(k), m = k.startsWith("m:") && L.mods.find((x) => x.key === k.slice(2));
    const x = j ? j.x : m ? m.x + m.w / 2 : L.w; MOD.side = x > L.w / 2 ? "l" : "r";
  }
  MOD.pick = { k }; modRender(true);
}
/* the knobs float over the bay, top right until moved by their title bar (a phone: a sheet over the bottom) */
const modPos = () => (MOD.fx != null ? `left:${MOD.fx}px;top:${MOD.fy}px;right:auto` : MOD.side === "l" ? "left:12px;right:auto" : "");
document.addEventListener("pointerdown", (e) => {
  const h = e.target.closest("[data-mdmove]"); if (!h || e.target.closest("button") || isPhone()) return;
  const w = $("mdk"), box = w.offsetParent.getBoundingClientRect(), r0 = w.getBoundingClientRect(), dx = e.clientX - r0.left, dy = e.clientY - r0.top;
  const mv = (ev) => {
    MOD.fx = Math.max(0, Math.min(box.width - r0.width, ev.clientX - box.left - dx)); MOD.fy = Math.max(0, Math.min(box.height - Math.min(r0.height, box.height), ev.clientY - box.top - dy));   /* (all of it inside the bay) */
    w.style.cssText = modPos();
  };
  const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); };
  addEventListener("pointermove", mv); addEventListener("pointerup", up); e.preventDefault();
});
/* a slot's three values: through setVal, as the MATRIX knobs (the device echoes, the MATRIX block follows) */
const modSet = (n, s, d, a) => { const id = MX[n]; setVal(0, id, s); setVal(0, id + 1, d); setVal(0, id + 2, a); };
function modPt(e) {
  const svg = $("mdb"); if (!svg) return null;
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y];
}
function modAt(x, y, L) {
  let best = null, bd = MB.HIT;
  for (const j of L.jacks.values()) { const d = Math.hypot(j.x - x, j.y - y); if (d < bd) { bd = d; best = j; } }
  return best;
}
function modDrop(fromK, toK) {
  const L = modLay(), a = L.jacks.get(fromK), b = L.jacks.get(toK);
  if (!a || !b || a.out === b.out) return;
  const s = a.out ? a.c : b.c, d = a.out ? b.c : a.c, cab = modCables(), have = cab.find((c) => c.s === s && c.d === d);
  if (have) { MOD.sel = have.n; toast(-1, "Ese cable ya está"); return; }
  const n = modFree(); if (n < 0) { toast(-1, `Las ${MX.length} ranuras de la matriz están ocupadas`); return; }
  modSet(n, s, d, 32); MOD.sel = n;
}
document.addEventListener("pointerdown", (e) => {
  const svg = e.target.closest("#mdb"); if (!svg) return;
  const pt = modPt(e), L = modLay(), plug = e.target.closest("[data-end]"), cab = e.target.closest(".mdc");
  if (plug) {                                        /* a cable's end: lift it, the other end stays */
    const [n, end] = plug.dataset.end.split(":"), c = modCables().find((x) => x.n === +n); if (!c) return;
    MOD.drag = { from: end === "s" ? "i:" + c.d : "o:" + c.s, slot: c.n, x: pt[0], y: pt[1], moved: false, sx: e.clientX, sy: e.clientY };
  } else if (cab) { MOD.sel = +cab.dataset.slot; MOD.arm = ""; modRender(); return; }
  else if (e.target.closest("[data-mod]") && !e.target.closest("[data-jack]") && !modAt(pt[0], pt[1], L)) { MOD.arm = ""; modPick("m:" + e.target.closest("[data-mod]").dataset.mod); return; }
  else {
    const jk = e.target.closest("[data-jack]"), j = jk ? L.jacks.get(jk.dataset.jack) : modAt(pt[0], pt[1], L);
    if (!j) { MOD.arm = ""; MOD.sel = null; if (MOD.pick.k) modPick(""); else modRender(); return; }   /* empty bay: everything let go at once */
    MOD.drag = { from: j.k, slot: null, x: null, y: null, moved: false, sx: e.clientX, sy: e.clientY, full: modFull() };
  }
  e.preventDefault(); svg.setPointerCapture(e.pointerId); modRender();
});
document.addEventListener("pointermove", (e) => {
  if (!MOD.drag || !$("mdb")) return;
  const dr = MOD.drag; if (!dr.moved && Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) < 8) return;   /* (a tap: picks, never drags) */
  if (dr.full && dr.slot == null) { MOD.drag = null; toast(-1, `Matriz llena: quita un cable para poner otro`); modRender(); return; }
  const pt = modPt(e); dr.x = pt[0]; dr.y = pt[1]; dr.moved = true; MOD.arm = ""; MOD.cy = e.clientY; modScroll(); modRender();
});
/* a cable dragged near the top or bottom of the work area scrolls it (the bay is taller than a phone's screen) */
function modScroll() {
  if (MOD.sr) return;
  const step = () => {
    const ed = $("edit"), dr = MOD.drag; MOD.sr = 0; if (!dr || !dr.moved || !ed) return;
    const r = ed.getBoundingClientRect(), e = 56, v = MOD.cy < r.top + e ? -(r.top + e - MOD.cy) / 3 : MOD.cy > r.bottom - e ? (MOD.cy - r.bottom + e) / 3 : 0;
    if (!v) return;
    const before = ed.scrollTop; ed.scrollTop += Math.max(-18, Math.min(18, v));
    if (ed.scrollTop !== before) { dr.y += (ed.scrollTop - before) / ($("mdb").getScreenCTM().a || 1); modRender(); }
    MOD.sr = requestAnimationFrame(step);
  };
  MOD.sr = requestAnimationFrame(step);
}
function modEnd(e) {
  const dr = MOD.drag; if (!dr) return; MOD.drag = null;
  const pt = modPt(e), L = modLay(), to = pt && modAt(pt[0], pt[1], L);
  if (dr.slot != null) {                             /* a lifted end: onto a jack moves it, far from all takes it out */
    const c = modCables().find((x) => x.n === dr.slot);
    if (c && to && to.k !== dr.from && to.out !== L.jacks.get(dr.from).out) {
      const s = to.out ? to.c : c.s, d = to.out ? c.d : to.c; setVal(0, MX[c.n], s); setVal(0, MX[c.n] + 1, d);
    } else if (c && dr.moved && !to) { modSet(c.n, 0, 0, 0); toast(-1, "Cable quitado"); }
  } else if (to && to.k !== dr.from) modDrop(dr.from, to.k);
  else if (!dr.moved) {                              /* a tap: arm it, or join it to the armed one, or let it go */
    const a = MOD.arm && L.jacks.get(MOD.arm), j = L.jacks.get(dr.from);
    if (a && a.k === j.k) MOD.arm = "";
    else if (a && a.out !== j.out) { MOD.arm = ""; if (modFull()) toast(-1, "Matriz llena: quita un cable para poner otro"); else modDrop(a.k, j.k); }
    else { MOD.arm = j.k; MOD.sel = null; if (!isPhone()) { modPick(j.k); return; } }
  }
  modRender();
}
document.addEventListener("pointerup", modEnd);
document.addEventListener("pointercancel", () => { if (MOD.drag) { MOD.drag = null; modRender(); } });
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-md]"); if (!b) return;
  if (b.dataset.md === "close") { modPick(""); return; }
  if (b.dataset.md === "undo" && MOD.undo) { MOD.undo.forEach((c) => modSet(c.n, c.s, c.d, c.a)); MOD.undo = null; clearTimeout(MOD.ut); modRender(); return; }
  if (b.dataset.md === "del" && MOD.sel != null) { modSet(MOD.sel, 0, 0, 0); MOD.sel = null; modRender(); }
  if (b.dataset.md === "clear") {
    if (b.dataset.arm !== "1") { b.dataset.arm = "1"; b.dataset.at = performance.now(); b.textContent = "⚠ ¿Seguro?"; setTimeout(() => { b.dataset.arm = ""; b.textContent = "Quitar todos"; }, 3000); return; }
    if (performance.now() - +b.dataset.at < 400) return;   /* (the second tap at least 0.4 s after the first, as every erase) */
    b.dataset.arm = ""; b.textContent = "Quitar todos";
    MOD.undo = modCables(); clearTimeout(MOD.ut); MOD.ut = setTimeout(() => { MOD.undo = null; modRender(); }, 12000);
    MOD.undo.forEach((c) => modSet(c.n, 0, 0, 0)); MOD.sel = null; modRender();
  }
});
