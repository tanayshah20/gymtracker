// ═══════════════════════════════════════════════════
// ACTIVE WORKOUT — actions: tick sets, PRs, set menu, exercise menu
// ═══════════════════════════════════════════════════

function toggleDone(ex, si) {
  const s = ex.sets[si];
  s.done = !s.done; s.pr = false;
  if (s.done) {
    unlockAudio(); haptic(30);
    if (s.r === '' || s.r == null) s.r = ex.dr;
    checkPR(ex, s);
  }
  refreshRow(ex, si);
  if (!s.done) return;
  const ck = document.querySelector(`#ex-${ex.id} [data-si="${si}"] .s-ck`);
  if (ck) ck.classList.add('pop');
  // Supersets alternate: move to the partner's next set, rest only after the last one
  const grp = ex.ss ? WO.exes.filter(e => e.ss === ex.ss) : [ex];
  const idx = grp.indexOf(ex);
  if (idx < grp.length - 1 && grp[idx + 1].sets.some(x => !x.done)) { focusSet(grp[idx + 1]); return; }
  startRest(restFor(ex));
  if (grp.length > 1 && grp[0].sets.some(x => !x.done)) focusSet(grp[0]);
}

function checkPR(ex, s) {
  if (s.type === 'W' || !(s.w > 0 && s.r > 0)) return;
  const b = BESTS[ex.name]; if (!b) return; // first time doing it — nothing to beat
  const others = ex.sets.filter(x => x !== s && x.done && x.type !== 'W' && x.w > 0);
  const bestE1 = Math.max(b.e1, ...others.map(x => e1rm(x.w, x.r)));
  const bestW = Math.max(b.maxW, ...others.map(x => x.w));
  if (e1rm(s.w, s.r) > bestE1 + 0.01 || s.w > bestW) {
    s.pr = true;
    haptic([40, 40, 90]);
    toast(`New PR · ${ex.name} ${dispW(s.w)} × ${s.r}`, 'pr');
  }
}

function deleteSet(ex, si) {
  if (ex.sets.length <= 1) { toast('Each exercise keeps at least one set', 'fail'); refreshEx(ex); return; }
  const [removed] = ex.sets.splice(si, 1);
  refreshEx(ex); haptic(20);
  toast('Set deleted', '', { label: 'Undo', fn: () => { ex.sets.splice(si, 0, removed); refreshEx(ex); } });
}

function setMenu(ex, si) {
  const s = ex.sets[si];
  const mo = openSheet(`<div class="modal-title">${h(ex.name)} · ${h(setName(ex.sets, si))}</div>
    <div class="ig"><span class="ilabel">Set type</span><div class="seg" id="sm-type">${[['N','Normal'],['W','Warm-up'],['D','Drop'],['F','Failure']].map(([k, l]) => `<button aria-pressed="${(s.type || 'N') === k}" data-v="${k}">${l}</button>`).join('')}</div></div>
    <div class="ig"><span class="ilabel">Effort (RPE)</span><div class="seg" id="sm-rpe">${['–',6,7,8,9,10].map(v => `<button aria-pressed="${String(s.rpe || '–') === String(v)}" data-v="${v}">${v}</button>`).join('')}</div></div>
    <div class="ig"><span class="ilabel" id="sm-wl">Weight · ${s.w !== '' ? dispW(s.w) + ' ' + unit() : 'empty'}</span><div class="row">
      <button class="btn btn-s grow" data-sm="minus">−${dispW(wStep())}</button>
      <button class="btn btn-s grow" data-sm="plus">+${dispW(wStep())}</button>
      <button class="btn btn-s grow" data-sm="plates">${ic('disc')}Plates</button></div></div>
    <div class="acts">${si > 0 ? `<button class="act" data-sm="copy">${ic('copy')}<span>Copy previous set</span></button>` : ''}<button class="act danger" data-sm="del">${ic('trash')}<span>Delete set</span></button></div>
    <button class="btn btn-p btn-fw" data-close>Done</button>`, { onClose: () => refreshEx(ex) });
  wireSeg(mo.querySelector('#sm-type'), v => { s.type = v; });
  wireSeg(mo.querySelector('#sm-rpe'), v => { s.rpe = v === '–' ? null : +v; });
  mo.addEventListener('click', e => {
    const b = e.target.closest('[data-sm]'); if (!b) return;
    const k = b.dataset.sm, lbl = mo.querySelector('#sm-wl');
    if (k === 'minus' || k === 'plus') {
      s.w = Math.max(0, (parseFloat(s.w) || 0) + (k === 'plus' ? 1 : -1) * wStep());
      lbl.textContent = `Weight · ${dispW(s.w)} ${unit()}`;
    }
    if (k === 'copy') { const p = ex.sets[si - 1]; s.w = p.w; s.r = p.r; closeSheet(mo); }
    if (k === 'del') { closeSheet(mo); deleteSet(ex, si); }
    if (k === 'plates') { closeSheet(mo); plateCalc(s.w, w => { s.w = w; refreshRow(ex, si); }); }
  });
}

async function exMenu(ex) {
  const i = WO.exes.indexOf(ex), next = WO.exes[i + 1];
  const k = await actionSheet(ex.name, [
    { k: 'up', label: 'Move up', icon: 'up', hide: i === 0 },
    { k: 'down', label: 'Move down', icon: 'down', hide: i === WO.exes.length - 1 },
    { k: 'ss', label: 'Superset with next exercise', icon: 'link', hide: !next || (ex.ss && ex.ss === next.ss) },
    { k: 'unss', label: 'Remove from superset', icon: 'link', hide: !ex.ss },
    { k: 'note', label: ex.note == null ? 'Add note' : 'Remove note', icon: 'note' },
    { k: 'rest', label: `Rest timer · ${restFor(ex)} s`, icon: 'timer' },
    { k: 'replace', label: 'Replace exercise', icon: 'swap' },
    { k: 'remove', label: 'Remove exercise', icon: 'trash', danger: true },
  ]);
  if (!k) return;
  if (k === 'up' || k === 'down') {
    const to = i + (k === 'up' ? -1 : 1);
    [WO.exes[i], WO.exes[to]] = [WO.exes[to], WO.exes[i]];
    refreshList();
  }
  if (k === 'ss') { next.ss = ex.ss || next.ss || uid(); ex.ss = next.ss; refreshList(); toast('Superset: rest starts after both exercises', 'ok'); }
  if (k === 'unss') { ex.ss = null; refreshList(); }
  if (k === 'note') {
    ex.note = ex.note == null ? '' : null;
    refreshEx(ex);
    const ta = document.querySelector(`#ex-${ex.id} .ex-note`); if (ta) ta.focus();
  }
  if (k === 'rest') {
    const v = await actionSheet(`Rest after ${ex.name}`, [60, 90, 120, 150, 180, 240].map(s => ({ k: String(s), label: s >= 120 ? `${s / 60} min` : `${s} s`, icon: 'timer' })));
    if (v) { ex.rest = +v; afterChange(); toast(`Rest set to ${v} s`, 'ok'); }
  }
  if (k === 'replace') {
    const name = await pickExercise({ title: `Replace ${ex.name}`, exclude: WO.exes.map(e => e.name) });
    if (!name) return;
    const m = exByName(name), fresh = newWoEx(name, m.category, ex.sets.length, ex.dr, ex.rest);
    Object.assign(ex, { name, cat: m.category, sets: fresh.sets });
    refreshList();
  }
  if (k === 'remove') {
    if (ex.sets.some(x => x.done) && !(await confirmSheet({ title: `Remove ${ex.name}?`, body: 'Sets you already ticked for this exercise will be lost.', ok: 'Remove', danger: true }))) return;
    WO.exes.splice(i, 1); refreshList();
    toast(`${ex.name} removed`, '', { label: 'Undo', fn: () => { WO.exes.splice(i, 0, ex); refreshList(); } });
  }
}

async function addExerciseToWo() {
  const name = await pickExercise({ title: 'Add exercise', exclude: WO.exes.map(e => e.name) });
  if (!name || !WO) return;
  const m = exByName(name);
  const ex = newWoEx(m.name, m.category, m.defaultSets, m.defaultReps, m.rest);
  WO.exes.push(ex);
  refreshList(); focusSet(ex);
}

