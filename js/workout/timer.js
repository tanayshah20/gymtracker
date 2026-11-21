// ═══════════════════════════════════════════════════
// REST TIMER + DOCK
// ═══════════════════════════════════════════════════
function startRest(sec) {
  WO.rest = { end: Date.now() + sec * 1000, total: sec, alerted: false };
  saveDraft(); drawRest();
}

function drawRest() {
  const el = $('rest'), r = WO && WO.rest;
  if (!r) { el.hidden = true; return; }
  const left = Math.ceil((r.end - Date.now()) / 1000);
  if (left <= -6) { WO.rest = null; saveDraft(); el.hidden = true; return; }
  el.hidden = false;
  el.classList.toggle('zero', left <= 0);
  $('rest-t').textContent = left > 0 ? fmtClock(left * 1000).replace(/^0/, '') : 'Go';
  $('rest-bar').style.width = Math.max(0, Math.min(100, left / r.total * 100)) + '%';
  if (left <= 0 && !r.alerted) {
    r.alerted = true; saveDraft();
    haptic([120, 60, 120]); beep();
    if (curPage !== 'log') toast('Rest over — time for the next set', 'ok');
  }
}

function renderDock() {
  $('dock').hidden = !(WO && curPage === 'log');
  $('wo-pill').hidden = !(WO && curPage !== 'log');
  if (!WO) return;
  const sets = WO.exes.flatMap(e => e.sets);
  $('wo-sets').textContent = `${sets.filter(x => x.done).length} of ${sets.length} sets`;
  tick();
}

function tick() {
  if (!WO) return;
  const t = fmtClock(Date.now() - WO.start);
  ['wo-clock', 'pill-clock', 'hero-clock'].forEach(id => { const el = $(id); if (el) el.textContent = t; });
  drawRest();
}

function setupDock() {
  $('rest').addEventListener('click', e => {
    const b = e.target.closest('[data-rest]'); if (!b || !WO || !WO.rest) return;
    const v = b.dataset.rest;
    if (v === 'skip') WO.rest = null;
    else {
      WO.rest.end = Math.max(Date.now(), WO.rest.end) + +v * 1000;
      WO.rest.alerted = WO.rest.end <= Date.now();
      WO.rest.total = Math.max(WO.rest.total, Math.ceil((WO.rest.end - Date.now()) / 1000));
    }
    saveDraft(); drawRest();
  });
  $('wo-finish').addEventListener('click', prepFinish);
  $('pill-resume').addEventListener('click', () => showPage('log'));
}

