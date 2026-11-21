// ═══════════════════════════════════════════════════
// ACTIVE WORKOUT — events: taps, typing, swipe-to-delete, desktop side panel
// ═══════════════════════════════════════════════════

// Swipe a set row left to delete it (touch/pen only; mouse users use the set menu)
function setupSwipe(root) {
  let st = null;
  root.addEventListener('pointerdown', e => {
    const row = e.target.closest('.srow');
    st = row && e.pointerType !== 'mouse' ? { row, x: e.clientX, y: e.clientY, dx: 0, active: false } : null;
  });
  root.addEventListener('pointermove', e => {
    if (!st) return;
    const dx = e.clientX - st.x, dy = e.clientY - st.y;
    if (!st.active) {
      if (Math.abs(dy) > 12) { st = null; return; }
      if (dx > -12) return;
      st.active = true; st.row.style.transition = 'none';
    }
    st.dx = Math.max(-140, Math.min(0, dx));
    st.row.style.transform = `translateX(${st.dx}px)`;
  });
  const end = () => {
    if (!st) return;
    const { row, dx, active } = st; st = null;
    if (!active) return;
    row.style.transition = '';
    if (dx < -90) { const ex = exFromEl(row); if (ex) deleteSet(ex, siFromEl(row)); }
    else row.style.transform = '';
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
}

function setupWorkoutEvents() {
  const root = $('p-log');
  root.addEventListener('input', e => {
    const t = e.target; if (!WO || !t.dataset.f) return;
    const ex = exFromEl(t); if (!ex) return;
    if (t.dataset.f === 'note') ex.note = t.value;
    else {
      const s = ex.sets[siFromEl(t)];
      s[t.dataset.f] = t.dataset.f === 'w' ? toLbs(t.value) : (t.value === '' ? '' : parseInt(t.value, 10) || 0);
    }
    saveDraft();
  });
  root.addEventListener('focusin', e => {
    const ex = exFromEl(e.target);
    if (ex && sideId !== ex.id) { sideId = ex.id; renderSide(); }
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b || !WO) return;
    const ex = exFromEl(b), si = siFromEl(b);
    if (ex && sideId !== ex.id) { sideId = ex.id; renderSide(); }
    switch (b.dataset.act) {
      case 'min': showPage('today'); break;
      case 'discard':
        if (await confirmSheet({ title: 'Discard workout?', body: 'Everything logged in this session will be lost.', ok: 'Discard', danger: true })) discardWorkout();
        break;
      case 'addex': addExerciseToWo(); break;
      case 'addset': {
        const l = ex.sets[ex.sets.length - 1];
        ex.sets.push({ w: l ? l.w : '', r: l ? l.r : ex.dr, done: false, type: 'N', rpe: null });
        $('ex-' + ex.id).querySelector('.sets').insertAdjacentHTML('beforeend', setRowHtml(ex, ex.sets.length - 1));
        refreshChip(ex); afterChange();
        break;
      }
      case 'done': toggleDone(ex, si); break;
      case 'copyprev': {
        const p = PREV[ex.name] && PREV[ex.name].sets[si]; if (!p) break;
        Object.assign(ex.sets[si], { w: p.w > 0 ? p.w : '', r: p.r });
        refreshRow(ex, si);
        break;
      }
      case 'usehint': {
        const w = +b.dataset.w;
        ex.sets.forEach(x => { if (!x.done && x.type !== 'W') x.w = w; });
        refreshEx(ex);
        break;
      }
      case 'setmenu': setMenu(ex, si); break;
      case 'exmenu': exMenu(ex); break;
    }
  });
  setupSwipe(root);
}

function discardWorkout() {
  WO = null; saveDraft();
  toast('Workout discarded');
  showPage('today');
}

// Desktop side panel: history for the exercise you're working on
let sideChart = null;
function renderSide() {
  const el = $('wo-side');
  if (!el || !WO) return;
  if (sideChart) { sideChart.destroy(); sideChart = null; }
  if (!matchMedia('(min-width: 960px)').matches) { el.innerHTML = ''; return; }
  const ex = WO.exes.find(e => e.id === sideId) || WO.exes[0];
  if (!ex) { el.innerHTML = '<p class="muted small">Add an exercise to see its history here.</p>'; return; }
  const ent = exEntries(ex.name).slice(-8), prev = PREV[ex.name];
  el.innerHTML = `<div class="clabel">${h(ex.name)}</div>
    ${ent.length > 1 ? `<div class="ph-s">Heaviest set, last ${ent.length} sessions</div><div class="chart-wrap"><canvas id="side-chart"></canvas></div>` : '<p class="muted small">A chart appears after two sessions of this exercise.</p>'}
    ${prev ? `<div class="clabel">Last time · ${fmtDay(prev.day)}</div><div>${prev.sets.map((x, i) => `<div class="li small"><span class="muted">${setName(prev.sets, i)}</span><span class="mono">${fmtSet(x)}${x.rpe ? ' @' + x.rpe : ''}</span></div>`).join('')}</div>` : '<p class="muted small">First time logging this exercise.</p>'}`;
  if (ent.length > 1) sideChart = lineChart($('side-chart'), ent.map(e => fmtDay(e.day, { month: 'short', day: 'numeric' })), ent.map(e => round1(isKg() ? e.maxW * KG : e.maxW)), v => `${v} ${unit()}`);
}

