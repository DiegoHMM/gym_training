/* Ficha de Treino — app estático (GitHub Pages).
 * Dados: localStorage (sempre) + arquivo JSON no repositório (opcional, via API do GitHub).
 * Formato do histórico: { updated_at, sessions: [Session], deleted: [id] }
 * Session = { id, date: "YYYY-MM-DD", ts, workout: "A"|"B"|"C",
 *             entries: [{ slot, ex, name, sets, reps, weight, biset }] }
 */
(() => {
  "use strict";

  const PLAN = window.PLAN;
  const ORDER = Object.keys(PLAN);
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- armazenamento ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const K = { db: "ft-db", draft: "ft-draft", custom: "ft-custom", gh: "ft-gh" };

  let db = normalizeDb(store.get(K.db, null));
  let custom = store.get(K.custom, {}); // { slotId: [{ex, name, seed:null}] }
  let draft = store.get(K.draft, null);

  function normalizeDb(d) {
    d = d && typeof d === "object" ? d : {};
    return { updated_at: d.updated_at || null, sessions: Array.isArray(d.sessions) ? d.sessions : [], deleted: Array.isArray(d.deleted) ? d.deleted : [] };
  }
  function saveDb() { db.updated_at = new Date().toISOString(); store.set(K.db, db); }
  function mergeDb(a, b) {
    const deleted = [...new Set([...(a.deleted || []), ...(b.deleted || [])])];
    const dset = new Set(deleted);
    const map = new Map();
    for (const s of [...(a.sessions || []), ...(b.sessions || [])]) {
      if (dset.has(s.id)) continue;
      const cur = map.get(s.id);
      if (!cur || (s.ts || 0) >= (cur.ts || 0)) map.set(s.id, s);
    }
    const sessions = [...map.values()].sort(bySessionDesc);
    return { updated_at: a.updated_at > b.updated_at ? a.updated_at : b.updated_at, sessions, deleted };
  }
  const bySessionDesc = (x, y) => (y.date || "").localeCompare(x.date || "") || (y.ts || 0) - (x.ts || 0);

  // ---------- utilidades ----------
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const fmtDate = (iso, long) => {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("pt-BR", long ? { weekday: "short", day: "2-digit", month: "short", year: "numeric" } : { day: "2-digit", month: "2-digit" });
  };
  const fmtKg = (w) => (w === "" || w == null || isNaN(w)) ? "—" : `${String(+(+w).toFixed(2)).replace(".", ",")} kg`;
  const fmtRest = (s) => s >= 120 && s % 60 === 0 ? `${s / 60} min` : s > 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} min` : `${s} s`;
  const range = (r) => `${r[0]}–${r[1]}`;
  const num = (v) => { if (v === "" || v == null) return null; const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? null : n; };
  const step = (w) => (w >= 20 ? 2.5 : 1);
  const roundLoad = (w) => { const r = w >= 40 ? 2.5 : w >= 10 ? 1 : 0.5; return Math.round(w / r) * r; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  function allSlots(wk) {
    const out = [];
    for (const it of PLAN[wk].items) {
      if (it.type === "slot") out.push({ slot: it, rest: it.rest, biset: false });
      if (it.type === "biset") it.slots.forEach((s) => out.push({ slot: s, rest: it.rest, biset: true }));
    }
    return out;
  }
  const variantsOf = (slot) => [...slot.variants, ...(custom[slot.id] || [])];

  // Último registro de um exercício (ex), em qualquer treino.
  function lastLog(ex) {
    for (const s of db.sessions) { // já ordenado desc
      const e = s.entries.find((e) => e.ex === ex);
      if (e) return { ...e, date: s.date, workout: s.workout };
    }
    return null;
  }
  function lastVariant(slot) {
    const ids = new Set(variantsOf(slot).map((v) => v.ex));
    for (const s of db.sessions) {
      const e = s.entries.find((e) => e.slot === slot.id && ids.has(e.ex));
      if (e) return e.ex;
    }
    return slot.variants[0].ex;
  }
  function suggestion(slot, ex) {
    const v = variantsOf(slot).find((v) => v.ex === ex);
    const last = lastLog(ex);
    const base = last ? last.weight : v?.seed ?? null;
    let up = null;
    if (last && last.weight != null && last.reps >= slot.reps[1] && last.sets >= slot.sets) up = +(last.weight + step(last.weight)).toFixed(2);
    return { last, base, up };
  }
  function defaults(slot, ex) {
    ex = ex || lastVariant(slot);
    const { last, base } = suggestion(slot, ex);
    return { ex, sets: slot.sets, reps: last ? last.reps : slot.reps[1], weight: base ?? "", done: false };
  }
  function nextWorkout() {
    const last = db.sessions[0];
    if (!last) return ORDER[0];
    return ORDER[(ORDER.indexOf(last.workout) + 1) % ORDER.length];
  }

  // ---------- rascunho ----------
  function ensureDraft(wk) {
    if (!draft || !PLAN[draft.workout]) draft = { workout: wk || nextWorkout(), date: today(), slots: {} };
    if (wk && wk !== draft.workout) {
      const hasProgress = Object.values(draft.slots).some((s) => s.done);
      if (hasProgress && !confirm("Trocar de treino descarta o que você marcou neste. Continuar?")) return false;
      draft = { workout: wk, date: draft.date || today(), slots: {} };
    }
    for (const { slot } of allSlots(draft.workout)) if (!draft.slots[slot.id]) draft.slots[slot.id] = defaults(slot);
    store.set(K.draft, draft);
    return true;
  }
  const saveDraft = () => store.set(K.draft, draft);

  // ---------- render: treino ----------
  function renderWorkout() {
    ensureDraft();
    const wk = draft.workout;
    const next = nextWorkout();
    $("#workout-seg").innerHTML = ORDER.map((k) =>
      `<button class="${k === wk ? "on" : ""}" data-wk="${k}">${k}${k === next ? '<i class="dot" title="Próximo sugerido"></i>' : ""}</button>`).join("");
    $("#session-date").value = draft.date;

    const totalMin = PLAN[wk].items.reduce((a, it) => a + (it.min || 0), 0);
    const lastSame = db.sessions.find((s) => s.workout === wk);
    const doneCount = Object.values(draft.slots).filter((s) => s.done).length;
    const total = allSlots(wk).length;
    $("#workout-summary").innerHTML = `
      <div class="pill">⏱ ~${totalMin} min</div>
      <div class="pill">${doneCount}/${total} feitos</div>
      <div class="pill ${wk === next ? "accent" : ""}">Próximo sugerido: Treino ${next}</div>
      <div class="pill">${lastSame ? `Último ${wk}: ${fmtDate(lastSame.date, true)}` : `Nenhum ${PLAN[wk].name} registrado`}</div>`;

    const html = PLAN[wk].items.map((it) => {
      if (it.type === "warmup") return `<div class="card warmup"><div class="warm-title">🔥 Aquecimento geral</div><div class="muted">${it.min} min — bike, esteira ou mobilidade</div></div>`;
      if (it.type === "slot") return slotCard(it, it.rest, it.min, false);
      return `<div class="biset">
        <div class="biset-head">
          <span class="tag">Bi-set</span>
          <span>Faça um após o outro, sem pausa. Descanse <b>${fmtRest(it.rest)}</b> depois do par · ~${it.min} min</span>
          <button class="btn small" data-rest="${it.rest}" data-label="Bi-set">▶ Descanso ${fmtRest(it.rest)}</button>
        </div>
        ${it.slots.map((s, i) => slotCard(s, it.rest, null, true, i + 1)).join("")}
      </div>`;
    }).join("");
    $("#workout-items").innerHTML = html;
  }

  function slotCard(slot, rest, min, inBiset, idx) {
    const st = draft.slots[slot.id];
    const vs = variantsOf(slot);
    const { last, base, up } = suggestion(slot, st.ex);
    const w = num(st.weight);
    const warm = slot.warm && w ? warmupText(slot.warm, w) : slot.warm ? warmupText(slot.warm, null) : null;

    const variantUi = `<div class="variants">
      ${vs.map((v) => `<button class="chip ${v.ex === st.ex ? "on" : ""}" data-slot="${slot.id}" data-ex="${esc(v.ex)}">${esc(v.name)}</button>`).join("")}
      <button class="chip add" data-add="${slot.id}" title="Adicionar exercício equivalente">+ outro</button>
    </div>`;

    const lastTxt = last
      ? `${fmtKg(last.weight)} · ${last.sets}×${last.reps} <span class="muted">(${fmtDate(last.date)}${last.workout ? ` · ${last.workout}` : ""})</span>`
      : base != null ? `${fmtKg(base)} <span class="muted">(planilha)</span>` : `<span class="muted">sem registro</span>`;

    return `<div class="card ex ${st.done ? "done" : ""}" data-card="${slot.id}">
      <div class="ex-head">
        ${inBiset ? `<span class="idx">${idx}</span>` : ""}
        ${variantUi}
        <button class="check ${st.done ? "on" : ""}" data-done="${slot.id}" aria-label="Marcar como feito">✓</button>
      </div>
      <div class="meta">
        <div><span class="k">Sugestão</span><span class="v">${slot.sets} × ${range(slot.reps)}</span></div>
        <div><span class="k">Último peso</span><span class="v">${lastTxt}</span></div>
        <div><span class="k">Descanso</span><span class="v">${fmtRest(rest)}${min ? ` · ~${min} min` : ""}</span></div>
        ${warm ? `<div class="wide"><span class="k">Aquecimento</span><span class="v">${warm}</span></div>` : ""}
        ${up ? `<div class="wide"><span class="k">Progressão</span><span class="v up">Bateu ${slot.reps[1]} reps → tente <button class="link" data-apply="${slot.id}" data-w="${up}">${fmtKg(up)}</button></span></div>` : ""}
        ${slot.note ? `<div class="wide"><span class="k">Obs.</span><span class="v muted">${esc(slot.note)}</span></div>` : ""}
      </div>
      <div class="inputs">
        ${stepper(slot.id, "sets", "Séries", st.sets, 1)}
        ${stepper(slot.id, "reps", "Reps", st.reps, 1)}
        ${stepper(slot.id, "weight", "Peso (kg)", st.weight, w != null ? step(w) : 1)}
        ${inBiset ? "" : `<button class="btn small rest-btn" data-rest="${rest}" data-label="${esc(vs.find((v) => v.ex === st.ex)?.name || "")}">▶ ${fmtRest(rest)}</button>`}
      </div>
    </div>`;
  }

  function warmupText(kind, w) {
    const sets = kind === "2" ? [[0.5, "10–12"], [0.7, "5–6"]] : [[0.5, "8–10"]];
    return sets.map(([p, r]) => w ? `<b>${fmtKg(roundLoad(w * p))}</b> × ${r}` : `~${p * 100}% × ${r}`).join(" · ") + (kind === "1" ? ` <span class="muted">(1 série leve)</span>` : ` <span class="muted">(2 séries)</span>`);
  }

  function stepper(id, field, label, val, inc) {
    return `<label class="stepper"><span>${label}</span>
      <div class="st">
        <button type="button" data-step="${id}" data-field="${field}" data-d="-${inc}">−</button>
        <input inputmode="decimal" data-in="${id}" data-field="${field}" value="${esc(val)}">
        <button type="button" data-step="${id}" data-field="${field}" data-d="${inc}">+</button>
      </div></label>`;
  }

  // ---------- eventos: treino ----------
  $("#workout-seg").addEventListener("click", (e) => {
    const b = e.target.closest("[data-wk]"); if (!b) return;
    if (ensureDraft(b.dataset.wk)) renderWorkout();
  });
  $("#session-date").addEventListener("change", (e) => { draft.date = e.target.value || today(); saveDraft(); });

  $("#workout-items").addEventListener("click", (e) => {
    const t = e.target;
    let b;
    if ((b = t.closest("[data-ex]"))) {
      const slot = findSlot(b.dataset.slot);
      const st = draft.slots[slot.id];
      if (st.ex !== b.dataset.ex) { draft.slots[slot.id] = { ...defaults(slot, b.dataset.ex), done: st.done }; saveDraft(); rerenderCard(slot.id); }
    } else if ((b = t.closest("[data-add]"))) {
      const slot = findSlot(b.dataset.add);
      const name = (prompt("Nome do exercício equivalente:") || "").trim();
      if (!name) return;
      const ex = slug(name) || uid();
      if (variantsOf(slot).some((v) => v.ex === ex)) { toast("Esse exercício já está nesta posição"); return; }
      (custom[slot.id] = custom[slot.id] || []).push({ ex, name, seed: null });
      store.set(K.custom, custom);
      draft.slots[slot.id] = { ...defaults(slot, ex), done: draft.slots[slot.id].done };
      saveDraft(); rerenderCard(slot.id); renderCustom();
    } else if ((b = t.closest("[data-done]"))) {
      const st = draft.slots[b.dataset.done]; st.done = !st.done; saveDraft();
      rerenderCard(b.dataset.done); renderSummaryOnly();
      if (st.done) {
        // inicia o descanso automaticamente (no bi-set, só ao terminar o 2º exercício)
        const info = allSlots(draft.workout).find((x) => x.slot.id === b.dataset.done);
        const biset = PLAN[draft.workout].items.find((it) => it.type === "biset" && it.slots.some((s) => s.id === b.dataset.done));
        if (!biset || biset.slots.every((s) => draft.slots[s.id].done)) startTimer(info.rest, biset ? "Bi-set" : "Descanso");
      }
    } else if ((b = t.closest("[data-step]"))) {
      const st = draft.slots[b.dataset.step];
      const f = b.dataset.field;
      const cur = num(st[f]) ?? 0;
      let v = +(cur + parseFloat(b.dataset.d)).toFixed(2);
      if (v < 0) v = 0;
      st[f] = v; saveDraft();
      rerenderCard(b.dataset.step);
    } else if ((b = t.closest("[data-apply]"))) {
      draft.slots[b.dataset.apply].weight = parseFloat(b.dataset.w); saveDraft(); rerenderCard(b.dataset.apply);
    } else if ((b = t.closest("[data-rest]"))) {
      startTimer(+b.dataset.rest, b.dataset.label || "Descanso");
    }
  });
  $("#workout-items").addEventListener("change", (e) => {
    const i = e.target.closest("[data-in]"); if (!i) return;
    const v = num(i.value);
    draft.slots[i.dataset.in][i.dataset.field] = v == null ? "" : v;
    saveDraft(); rerenderCard(i.dataset.in);
  });
  $("#workout-items").addEventListener("focusin", (e) => { if (e.target.matches("input[data-in]")) e.target.select(); });

  function findSlot(id) { return allSlots(draft.workout).find((x) => x.slot.id === id).slot; }
  function rerenderCard(id) {
    const info = allSlots(draft.workout).find((x) => x.slot.id === id);
    const el = document.querySelector(`[data-card="${id}"]`);
    const biset = PLAN[draft.workout].items.find((it) => it.type === "biset" && it.slots.some((s) => s.id === id));
    const idx = biset ? biset.slots.findIndex((s) => s.id === id) + 1 : 0;
    const tmp = document.createElement("div");
    tmp.innerHTML = slotCard(info.slot, info.rest, biset ? null : info.slot.min, !!biset, idx);
    el.replaceWith(tmp.firstElementChild);
  }
  function renderSummaryOnly() {
    const doneCount = Object.values(draft.slots).filter((s) => s.done).length;
    const pills = $("#workout-summary").children;
    if (pills[1]) pills[1].textContent = `${doneCount}/${allSlots(draft.workout).length} feitos`;
  }

  $("#btn-reset").addEventListener("click", () => {
    if (!confirm("Limpar o treino em andamento e voltar aos valores sugeridos?")) return;
    draft = { workout: draft.workout, date: today(), slots: {} };
    renderWorkout();
  });

  $("#btn-save").addEventListener("click", async () => {
    const slots = allSlots(draft.workout);
    let chosen = slots.filter(({ slot }) => draft.slots[slot.id].done);
    if (!chosen.length) {
      if (!confirm("Nenhum exercício marcado como feito (✓). Salvar todos com os valores preenchidos?")) return;
      chosen = slots;
    }
    const entries = chosen.map(({ slot, biset }) => {
      const st = draft.slots[slot.id];
      const v = variantsOf(slot).find((v) => v.ex === st.ex);
      return { slot: slot.id, ex: st.ex, name: v ? v.name : st.ex, sets: num(st.sets) ?? slot.sets, reps: num(st.reps) ?? slot.reps[0], weight: num(st.weight), biset };
    });
    const session = { id: uid(), date: draft.date || today(), ts: Date.now(), workout: draft.workout, entries };
    db.sessions.push(session);
    db.sessions.sort(bySessionDesc);
    saveDb();
    const wk = draft.workout;
    draft = null; store.del(K.draft);
    ensureDraft(nextWorkout());
    renderWorkout(); renderHistory();
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast(`Treino ${wk} salvo · ${entries.length} exercícios`);
    await sync();
  });

  // ---------- timer de descanso ----------
  let timer = null;
  function startTimer(sec, label) {
    stopTimer(true);
    timer = { end: Date.now() + sec * 1000, label, id: null };
    $("#timer-label").textContent = label ? `Descanso · ${label}` : "Descanso";
    $("#timer").hidden = false; $("#timer").classList.remove("over");
    tick(); timer.id = setInterval(tick, 250);
    unlockAudio();
  }
  function tick() {
    if (!timer) return;
    const left = Math.round((timer.end - Date.now()) / 1000);
    const a = Math.abs(left);
    $("#timer-time").textContent = `${left < 0 ? "+" : ""}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`;
    if (left <= 0 && !timer.fired) {
      timer.fired = true; $("#timer").classList.add("over");
      try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch {}
      beep();
    }
  }
  function stopTimer(silent) { if (timer) clearInterval(timer.id); timer = null; if (!silent) $("#timer").hidden = true; }
  $("#timer-stop").addEventListener("click", () => stopTimer());
  $("#timer-plus").addEventListener("click", () => { if (timer) { timer.end += 15000; timer.fired = false; $("#timer").classList.remove("over"); tick(); } });
  let actx = null;
  function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch {} }
  function beep() {
    if (!actx) return;
    [0, 0.25, 0.5].forEach((t) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.2, actx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t + 0.2);
      o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 0.2);
    });
  }

  // ---------- histórico ----------
  let chart = null;
  function exerciseIndex() {
    const m = new Map();
    for (const s of db.sessions) for (const e of s.entries) if (!m.has(e.ex)) m.set(e.ex, e.name);
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }
  function renderHistory() {
    const sel = $("#prog-ex");
    const idx = exerciseIndex();
    const prev = sel.value;
    sel.innerHTML = idx.length ? idx.map(([ex, name]) => `<option value="${esc(ex)}">${esc(name)}</option>`).join("") : `<option>Sem registros</option>`;
    if (idx.some(([ex]) => ex === prev)) sel.value = prev;
    renderProgress();

    $("#hist-count").textContent = `${db.sessions.length} ${db.sessions.length === 1 ? "sessão" : "sessões"}`;
    $("#hist-list").innerHTML = db.sessions.length ? db.sessions.map((s) => `
      <div class="hist">
        <div class="hist-head">
          <span class="tag w${s.workout}">${s.workout}</span>
          <b>${fmtDate(s.date, true)}</b>
          <button class="link danger" data-del="${s.id}">Excluir</button>
        </div>
        <ul>${s.entries.map((e) => `<li><span>${esc(e.name)}${e.biset ? ' <span class="mini">bi-set</span>' : ""}</span><span class="num">${e.sets}×${e.reps} · ${fmtKg(e.weight)}</span></li>`).join("")}</ul>
      </div>`).join("") : `<p class="muted">Nenhum treino salvo ainda. Registre o primeiro na aba Treino.</p>`;
  }
  function renderProgress() {
    const ex = $("#prog-ex").value;
    const pts = [];
    for (const s of [...db.sessions].reverse()) for (const e of s.entries) if (e.ex === ex && e.weight != null) pts.push({ date: s.date, w: e.weight, reps: e.reps, sets: e.sets });
    if (!pts.length) { if (chart) { chart.destroy(); chart = null; } return; }
    if (!window.Chart) return;
    const data = {
      labels: pts.map((p) => fmtDate(p.date)),
      datasets: [
        { label: "Carga (kg)", data: pts.map((p) => p.w), borderColor: "#ff6b2c", backgroundColor: "rgba(255,107,44,.15)", fill: true, tension: 0.3, pointRadius: 4 },
      ],
    };
    if (chart) chart.destroy();
    chart = new Chart($("#prog-chart"), {
      type: "line", data,
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false },
          tooltip: { callbacks: { label: (c) => `${fmtKg(c.parsed.y)} · ${pts[c.dataIndex].sets}×${pts[c.dataIndex].reps}` } } },
        scales: { x: { ticks: { color: "#98989f" }, grid: { color: "#2c2c2e" } }, y: { ticks: { color: "#98989f" }, grid: { color: "#2c2c2e" } } },
      },
    });
  }
  $("#prog-ex").addEventListener("change", renderProgress);
  $("#hist-list").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    if (!confirm("Excluir esta sessão do histórico?")) return;
    db.sessions = db.sessions.filter((s) => s.id !== b.dataset.del);
    db.deleted.push(b.dataset.del);
    saveDb(); renderHistory(); renderWorkout();
    await sync();
  });

  // ---------- ajustes ----------
  function renderCustom() {
    const rows = [];
    for (const wk of ORDER) for (const { slot } of allSlots(wk)) for (const v of custom[slot.id] || [])
      rows.push(`<li><span>${esc(v.name)} <span class="muted">— alternativa a ${esc(slot.variants[0].name)} (${wk})</span></span><button class="link danger" data-rmc="${slot.id}|${esc(v.ex)}">Remover</button></li>`);
    $("#custom-list").innerHTML = rows.length ? `<ul class="plain">${rows.join("")}</ul>` : `<p class="muted">Nenhuma.</p>`;
  }
  $("#custom-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rmc]"); if (!b) return;
    const [sid, ex] = b.dataset.rmc.split("|");
    if (!confirm("Remover esta variação da ficha? O histórico dela é mantido.")) return;
    custom[sid] = (custom[sid] || []).filter((v) => v.ex !== ex);
    store.set(K.custom, custom);
    if (draft && draft.slots[sid]?.ex === ex) { const sl = allSlots(draft.workout).find((x) => x.slot.id === sid); if (sl) draft.slots[sid] = defaults(sl.slot, sl.slot.variants[0].ex); saveDraft(); }
    renderCustom(); renderWorkout();
  });

  $("#btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ ...db, custom }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `historico-treino-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $("#file-import").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      db = mergeDb(db, normalizeDb(data));
      if (data.custom) mergeCustom(data.custom);
      saveDb(); renderAll(); toast("Histórico importado"); await sync();
    } catch { toast("Arquivo inválido"); }
    e.target.value = "";
  });
  function mergeCustom(c) {
    for (const [sid, list] of Object.entries(c || {})) {
      const cur = custom[sid] = custom[sid] || [];
      for (const v of list) if (!cur.some((x) => x.ex === v.ex)) cur.push(v);
    }
    store.set(K.custom, custom);
  }

  // ---------- sincronização com GitHub ----------
  let gh = store.get(K.gh, {});
  const ghOn = () => gh.repo && gh.token;
  function fillGhForm() {
    $("#gh-repo").value = gh.repo || ""; $("#gh-branch").value = gh.branch || "";
    $("#gh-path").value = gh.path || ""; $("#gh-token").value = gh.token ? "••••••••" : "";
  }
  const b64enc = (s) => { const b = new TextEncoder().encode(s); let r = ""; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };
  const b64dec = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const ghUrl = () => `https://api.github.com/repos/${gh.repo}/contents/${(gh.path || "docs/data/historico.json").split("/").map(encodeURIComponent).join("/")}`;
  const ghHeaders = () => ({ Authorization: `Bearer ${gh.token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" });

  async function ghGet() {
    const r = await fetch(`${ghUrl()}?ref=${encodeURIComponent(gh.branch || "main")}&t=${Date.now()}`, { headers: ghHeaders(), cache: "no-store" });
    if (r.status === 404) return { sha: null, data: normalizeDb(null) };
    if (!r.ok) throw new Error(`GitHub ${r.status}`);
    const j = await r.json();
    const parsed = JSON.parse(b64dec(j.content) || "{}");
    return { sha: j.sha, data: normalizeDb(parsed), custom: parsed.custom };
  }
  async function ghPut(data, sha) {
    const body = { message: `treino: atualiza histórico (${today()})`, content: b64enc(JSON.stringify(data, null, 2) + "\n"), branch: gh.branch || "main" };
    if (sha) body.sha = sha;
    const r = await fetch(ghUrl(), { method: "PUT", headers: { ...ghHeaders(), "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) { const err = new Error(`GitHub ${r.status}`); err.status = r.status; throw err; }
  }
  const sameData = (a, b) => JSON.stringify(a.sessions.map((s) => s.id).sort()) === JSON.stringify(b.sessions.map((s) => s.id).sort()) && a.deleted.length === b.deleted.length;

  let syncing = false;
  async function sync() {
    if (syncing) return;
    syncing = true;
    try {
      if (ghOn()) {
        setStatus("Sincronizando…");
        for (let attempt = 0; attempt < 3; attempt++) {
          const remote = await ghGet();
          if (remote.custom) mergeCustom(remote.custom);
          const merged = mergeDb(db, remote.data);
          db = merged; store.set(K.db, db);
          if (remote.sha && sameData(merged, remote.data) && JSON.stringify(remote.custom || {}) === JSON.stringify(custom)) break;
          try { await ghPut({ ...merged, updated_at: new Date().toISOString(), custom }, remote.sha); break; }
          catch (e) { if (e.status !== 409 && e.status !== 422) throw e; } // conflito: relê e tenta de novo
        }
        setStatus(`Sincronizado com ${gh.repo} · ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`);
      } else {
        // Sem token: lê (somente leitura) o arquivo publicado junto com o site, se existir.
        const r = await fetch(`data/historico.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null);
        if (r && r.ok) { const j = await r.json(); db = mergeDb(db, normalizeDb(j)); if (j.custom) mergeCustom(j.custom); store.set(K.db, db); }
        setStatus("Dados salvos neste aparelho");
      }
    } catch (e) {
      setStatus(`Falha ao sincronizar (${e.message}) — dados salvos neste aparelho`, true);
    } finally {
      syncing = false;
      renderAll();
    }
  }
  function setStatus(t, err) { const el = $("#sync-status"); el.textContent = t; el.classList.toggle("err", !!err); }

  $("#gh-save").addEventListener("click", async () => {
    const tok = $("#gh-token").value.trim();
    gh = { repo: $("#gh-repo").value.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, ""),
           branch: $("#gh-branch").value.trim() || "main",
           path: $("#gh-path").value.trim() || "docs/data/historico.json",
           token: tok && !tok.startsWith("•") ? tok : gh.token };
    store.set(K.gh, gh); fillGhForm();
    $("#gh-msg").textContent = "Sincronizando…";
    await sync();
    $("#gh-msg").textContent = $("#sync-status").textContent;
  });
  $("#gh-clear").addEventListener("click", () => { gh = { ...gh, token: "" }; store.set(K.gh, gh); fillGhForm(); setStatus("Dados salvos neste aparelho"); $("#gh-msg").textContent = "Token removido deste navegador."; });

  // ---------- navegação ----------
  $(".tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === b));
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== `view-${b.dataset.view}`));
    if (b.dataset.view === "historico") renderProgress();
  });

  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2600); }

  function renderAll() { renderWorkout(); renderHistory(); renderCustom(); }

  db.sessions.sort(bySessionDesc);
  fillGhForm();
  renderAll();
  sync();
})();
