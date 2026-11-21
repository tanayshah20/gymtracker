// ═══════════════════════════════════════════════════
// FINISH
// ═══════════════════════════════════════════════════
function woToSession() {
  const start = new Date(WO.start);
  return {
    v: 2, date: start.toISOString(), localDate: localISO(start), dayId: WO.dayId, quick: !WO.dayId,
    day: WO.dayId ? WO.title : DOW[start.getDay()], focus: WO.focus, duration: Date.now() - WO.start, note: (WO.note || '').trim(),
    exercises: WO.exes.map(e => ({
      name: e.name, category: e.cat, note: (e.note || '').trim() || undefined, ss: e.ss || undefined,
      sets: e.sets.filter(x => x.done).map(x => ({ w: +x.w || 0, r: +x.r || 0, done: true, type: x.type || 'N', rpe: x.rpe || undefined, pr: x.pr || undefined }))
    })).filter(e => e.sets.length)
  };
}

function compareRow(ex) {
  const done = ex.sets.filter(x => x.done && x.type !== 'W' && x.r > 0);
  if (!done.length) return '';
  const p = PREV[ex.name], pw = p ? p.sets.filter(x => x.type !== 'W' && x.r > 0) : [];
  const best = arr => arr.reduce((a, x) => e1rm(x.w, x.r) > e1rm(a.w, a.r) || (!a.w && x.r > a.r) ? x : a, arr[0]);
  const now = best(done), pr = ex.sets.some(x => x.pr) ? ' <span class="pr-badge">PR</span>' : '';
  let delta = '<span class="muted">first time</span>';
  if (pw.length) {
    const was = best(pw), dw = (now.w || 0) - (was.w || 0), dr = now.r - was.r;
    delta = Math.abs(dw) > 0.01 ? `<span class="${dw > 0 ? 'up' : 'down'}">${dw > 0 ? '+' : '−'}${dispW(Math.abs(dw))} ${unit()}</span>`
      : dr ? `<span class="${dr > 0 ? 'up' : 'down'}">${dr > 0 ? '+' : '−'}${Math.abs(dr)} rep${Math.abs(dr) > 1 ? 's' : ''}</span>` : '<span class="muted">same</span>';
  }
  return `<div class="li small"><span>${h(ex.name)}${pr}</span><span class="mono">${delta}</span></div>`;
}

function prepFinish() {
  if (!WO) return;
  buildPrev();
  const sets = WO.exes.flatMap(e => e.sets);
  const unticked = sets.filter(x => !x.done && (x.w > 0 || x.r > 0)).length;
  const work = sets.filter(x => x.type !== 'W'), s = woToSession(), vol = sessVol(s);
  const d = WO.dayId ? dayById(WO.dayId) : null;
  const last = d ? SESS.find(x => sessForDay(x, d)) : null, lastVol = last ? sessVol(last) : 0;
  const prs = sets.filter(x => x.done && x.pr).length;
  const cmp = WO.exes.map(compareRow).join('');
  const mo = openSheet(`<div class="modal-title">Finish workout?</div>
    <div class="kpis">
      <div class="kpi"><b>${fmtVol(vol)}</b><span>${unit()} volume${lastVol ? ` · <em class="${vol >= lastVol ? 'up' : 'down'}">${vol >= lastVol ? '+' : ''}${Math.round((vol - lastVol) / lastVol * 100)}% vs last</em>` : ''}</span></div>
      <div class="kpi"><b>${work.filter(x => x.done).length}/${work.length}</b><span>working sets done</span></div>
      <div class="kpi"><b class="acc">${prs}</b><span>new record${prs === 1 ? '' : 's'}</span></div>
      <div class="kpi"><b>${fmtDur(Date.now() - WO.start)}</b><span>duration</span></div>
    </div>
    ${unticked ? `<div class="notice"><span>${unticked} set${unticked > 1 ? 's' : ''} not ticked won't be saved.</span><button class="link" data-fin="tickall">Tick all</button></div>` : ''}
    ${cmp ? `<div class="csmall"><div class="clabel">Compared with last time</div>${cmp}</div>` : ''}
    <label class="ig"><span class="ilabel">Session note</span><textarea class="inp" id="fin-note" rows="2" placeholder="How did it feel?">${h(WO.note)}</textarea></label>
    <div class="btn-row"><button class="btn btn-s" data-close>Keep going</button><button class="btn btn-p grow" data-fin="save">Save session</button></div>`);
  mo.querySelector('#fin-note').addEventListener('input', e => { WO.note = e.target.value; saveDraft(); });
  mo.addEventListener('click', async e => {
    const b = e.target.closest('[data-fin]'); if (!b) return;
    if (b.dataset.fin === 'tickall') {
      WO.exes.forEach(ex => ex.sets.forEach(x => { if (!x.done && (x.w > 0 || x.r > 0)) { x.done = true; checkPR(ex, x); } }));
      closeSheet(mo); refreshList(); setTimeout(prepFinish, 220);
    }
    if (b.dataset.fin === 'save') finishWorkout(mo);
  });
}

async function finishWorkout(mo) {
  const s = woToSession();
  if (!s.exercises.length) { toast('Tick at least one set before saving', 'fail'); return; }
  s.volume = sessVol(s);
  const id = await dbAdd('sessions', s);
  WO = null; saveDraft(); closeSheet(mo);
  await reloadSess();
  toast('Workout saved 💪', 'ok');
  showPage('today');
  openSessDetail(id, true);
}

