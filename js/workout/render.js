// ═══════════════════════════════════════════════════
// ACTIVE WORKOUT — rendering: exercise cards, set rows, targeted refreshes
// ═══════════════════════════════════════════════════

function renderWorkout() {
  const c = $('p-log');
  if (!WO) { c.innerHTML = ''; return; }
  buildPrev();
  c.innerHTML = `<div class="log-grid"><div class="log-main">
    <div class="wo-head"><button class="ib" data-act="min" aria-label="Back to Today">${ic('left')}</button>
      <div class="grow"><div class="ph-s">${h(WO.title)}</div><div class="wo-title">${h(WO.focus)}</div></div>
      <button class="btn btn-g btn-sm" data-act="discard">Discard</button></div>
    <div id="wo-list">${woListHtml()}</div>
    <button class="btn btn-s btn-fw" data-act="addex">${ic('plus')}Add exercise</button>
  </div><aside id="wo-side" class="card"></aside></div>`;
  renderSide();
}

// Superset members must sit next to each other; anything else is unlinked
function normalizeSS() {
  const seen = new Set();
  WO.exes.forEach((ex, i) => {
    if (!ex.ss) return;
    const prev = WO.exes[i - 1], next = WO.exes[i + 1];
    const linked = (prev && prev.ss === ex.ss) || (next && next.ss === ex.ss);
    if (!linked || (seen.has(ex.ss) && !(prev && prev.ss === ex.ss))) ex.ss = null;
    else seen.add(ex.ss);
  });
}

function woListHtml() {
  let out = '', i = 0;
  while (i < WO.exes.length) {
    const ex = WO.exes[i];
    if (ex.ss) {
      let j = i; const grp = [];
      while (j < WO.exes.length && WO.exes[j].ss === ex.ss) grp.push(WO.exes[j++]);
      out += `<div class="ss"><div class="ss-tag">${ic('link')}Superset</div>${grp.map(exCardHtml).join('')}</div>`;
      i = j; continue;
    }
    out += exCardHtml(ex); i++;
  }
  return out || emptyHtml('dumbbell', 'No exercises yet', 'Add an exercise to start logging sets.');
}

function hintHtml(ex) {
  const p = PREV[ex.name]; if (!p) return '';
  const work = p.sets.filter(x => x.type !== 'W' && x.w > 0);
  if (!work.length) return '';
  const top = Math.max(...work.map(x => x.w));
  if (work.every(x => x.r >= ex.dr && x.w === top)) {
    const next = top + wStep();
    return `<div class="hint">${ic('trend')}<span class="grow">You hit ${work.length}×${ex.dr} at ${dispW(top)} last time. Try <b>${dispW(next)} ${unit()}</b>.</span><button class="link" data-act="usehint" data-w="${next}">Use</button></div>`;
  }
  return `<div class="hint">${ic('trend')}<span class="grow">Last time ${work.map(x => `${dispW(x.w)}×${x.r}`).join(', ')}. Aim for ${ex.dr} reps on every set.</span></div>`;
}

function setLabel(ex, si) {
  const t = ex.sets[si].type || 'N';
  return t === 'N' ? String(ex.sets.slice(0, si + 1).filter(x => x.type !== 'W').length) : t;
}

function setRowHtml(ex, si) {
  const s = ex.sets[si], p = PREV[ex.name] && PREV[ex.name].sets[si];
  return `<div class="srow-wrap" data-si="${si}"><div class="srow-del">${ic('trash')}Delete</div>
    <div class="sg srow${s.done ? ' done' : ''}${s.pr ? ' pr' : ''}">
      <button class="s-lbl t-${s.type || 'N'}" data-act="setmenu" aria-label="Set options">${setLabel(ex, si)}${s.rpe ? `<small>@${s.rpe}</small>` : ''}</button>
      <button class="s-prev" data-act="copyprev" ${p ? 'title="Copy last time"' : 'disabled'}>${p ? fmtSet(p) : '—'}</button>
      <input class="s-in mono" data-f="w" type="number" inputmode="decimal" step="any" min="0" placeholder="${unit()}" value="${dispW(s.w)}" aria-label="Weight in ${unit()}">
      <input class="s-in mono" data-f="r" type="number" inputmode="numeric" min="0" placeholder="reps" value="${s.r ?? ''}" aria-label="Reps">
      <button class="s-ck" data-act="done" aria-pressed="${!!s.done}" aria-label="Mark set done">${ic('check')}</button>
    </div></div>`;
}

function chipHtml(ex) {
  const done = ex.sets.filter(x => x.done).length;
  return `<span class="ex-chip${done && done === ex.sets.length ? ' full' : ''}">${done}/${ex.sets.length}</span>`;
}

function exCardHtml(ex) {
  const meta = exByName(ex.name);
  return `<div class="ex" id="ex-${ex.id}" data-ex="${ex.id}">
    <div class="ex-h"><div class="grow"><div class="ex-n">${h(ex.name)}</div><div class="ex-m">${h([meta && meta.equipment, ex.cat].filter(Boolean).join(' · '))}</div></div>
      ${chipHtml(ex)}<button class="ib ib-g" data-act="exmenu" aria-label="Options for ${h(ex.name)}">${ic('more')}</button></div>
    ${ex.note != null ? `<textarea class="ex-note" data-f="note" rows="1" placeholder="Note, e.g. seat height">${h(ex.note)}</textarea>` : ''}
    ${hintHtml(ex)}
    <div class="sg sg-h"><span>Set</span><span>Previous</span><span>${unit()}</span><span>Reps</span><span></span></div>
    <div class="sets">${ex.sets.map((_, si) => setRowHtml(ex, si)).join('')}</div>
    <div class="ex-f"><button class="link" data-act="addset">${ic('plus')}Add set</button><span class="muted">Swipe a set left to delete it</span></div>
  </div>`;
}

// Targeted updates: only the touched row/card is redrawn, so focus and scroll stay put
function afterChange() { saveDraft(); renderDock(); }
function refreshChip(ex) {
  const el = document.querySelector(`#ex-${ex.id} .ex-chip`);
  if (el) el.outerHTML = chipHtml(ex);
}
function refreshRow(ex, si) {
  const wrap = document.querySelector(`#ex-${ex.id} [data-si="${si}"]`);
  if (wrap) wrap.outerHTML = setRowHtml(ex, si);
  refreshChip(ex); afterChange();
}
function refreshEx(ex) {
  const el = $('ex-' + ex.id);
  if (el) el.outerHTML = exCardHtml(ex);
  afterChange();
}
function refreshList() {
  normalizeSS(); buildPrev();
  $('wo-list').innerHTML = woListHtml();
  afterChange(); renderSide();
}

const exFromEl = el => { const card = el.closest('[data-ex]'); return card && WO ? WO.exes.find(e => e.id === card.dataset.ex) : null; };
const siFromEl = el => { const w = el.closest('[data-si]'); return w ? +w.dataset.si : -1; };

function focusSet(ex) {
  const si = ex.sets.findIndex(x => !x.done);
  const el = document.querySelector(`#ex-${ex.id} [data-si="${si}"] .srow`) || $('ex-' + ex.id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}

