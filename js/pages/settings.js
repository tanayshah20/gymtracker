// ═══════════════════════════════════════════════════
// SETTINGS + DATA
// ═══════════════════════════════════════════════════
let installEvt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function installRowHtml() {
  if (isStandalone()) return `<div class="sr"><div><div class="sr-l">App installed</div><div class="sr-s">${navigator.serviceWorker && navigator.serviceWorker.controller ? 'Works offline' : 'Offline support starts after the next launch'}</div></div><span class="badge b-ok">Installed</span></div>`;
  if (location.protocol === 'file:') return `<div class="sr"><div><div class="sr-l">Install app</div><div class="sr-s">Open GymTracker from a web address (not a file) to install it and use it offline.</div></div>${ic('phone')}</div>`;
  if (installEvt) return `<button class="sr" data-st="install"><div><div class="sr-l">Install app</div><div class="sr-s">Adds GymTracker to your home screen; works offline</div></div>${ic('download')}</button>`;
  return `<div class="sr"><div><div class="sr-l">Install app</div><div class="sr-s">iPhone: Share → Add to Home Screen. Android/desktop: browser menu → Install app.</div></div>${ic('phone')}</div>`;
}

function renderSettings() {
  const c = $('p-settings');
  c.innerHTML = `<div class="ph"><div class="ph-t">Settings</div></div>
  <div class="set-grid"><div class="stack">
    <div class="set-sec"><div class="clabel">Training</div>
      <div class="sr"><div><div class="sr-l">Units</div><div class="sr-s">Weights convert when you switch</div></div><div class="seg seg-sm" id="st-unit"><button aria-pressed="${!isKg()}" data-v="lbs">lbs</button><button aria-pressed="${isKg()}" data-v="kg">kg</button></div></div>
      <label class="sr"><div><div class="sr-l">Default rest</div><div class="sr-s">Change it per exercise in the routine</div></div><span class="row"><input class="inp inp-sm mono" data-st="rest" type="number" inputmode="numeric" min="15" step="15" value="${SET.restSec}"><span class="muted small">s</span></span></label>
      <label class="sr"><div><div class="sr-l">Weekly goal</div><div class="sr-s">Sessions per week, used for your streak</div></div><input class="inp inp-sm mono" data-st="goal" type="number" inputmode="numeric" min="1" max="14" value="${SET.weeklyGoal}"></label>
      <label class="sr"><div><div class="sr-l">Body weight</div><div class="sr-s">For your reference</div></div><span class="row"><input class="inp inp-sm mono" data-st="bw" type="number" inputmode="decimal" step="any" value="${SET.bw ? dispW(SET.bw) : ''}" placeholder="—"><span class="muted small">${unit()}</span></span></label>
      <button class="sr" data-st="routine"><div><div class="sr-l">Routine</div><div class="sr-s">${ROUTINE.days.length} days · exercises, sets, reps and rest</div></div>${ic('right')}</button>
    </div>
    <div class="set-sec"><div class="clabel">Tools</div>
      <button class="sr" data-st="plates"><div><div class="sr-l">Plate calculator</div><div class="sr-s">Which plates go on each side</div></div>${ic('disc')}</button>
      <button class="sr" data-st="1rm"><div><div class="sr-l">1RM calculator</div><div class="sr-s">Estimate your one-rep max</div></div>${ic('calc')}</button>
    </div>
  </div><div class="stack">
    <div class="set-sec"><div class="clabel">Data</div>
      <button class="sr" data-st="backup"><div><div class="sr-l">Back up everything</div><div class="sr-s">JSON · sessions, routine, exercises, settings</div></div>${ic('download')}</button>
      <button class="sr" data-st="restore"><div><div class="sr-l">Restore from backup</div><div class="sr-s">Skips sessions you already have</div></div>${ic('upload')}</button>
      <button class="sr" data-st="csv-out"><div><div class="sr-l">Export CSV</div><div class="sr-s">For spreadsheets</div></div>${ic('download')}</button>
      <button class="sr" data-st="csv-in"><div><div class="sr-l">Import CSV</div><div class="sr-s">From a GymTracker CSV export</div></div>${ic('upload')}</button>
      ${installRowHtml()}
      <button class="sr danger" data-st="clear"><div><div class="sr-l">Clear all workout data</div><div class="sr-s">Asks you to confirm first</div></div>${ic('trash')}</button>
    </div>
    <div class="card about">
      <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" style="fill:var(--acc)"/><g style="fill:var(--bg)"><rect x="8" y="18" width="24" height="4.5" rx="2.25"/><rect x="5" y="14" width="5" height="12" rx="2.5"/><rect x="30" y="14" width="5" height="12" rx="2.5"/><rect x="11" y="11" width="3.5" height="18" rx="1.75"/><rect x="25.5" y="11" width="3.5" height="18" rx="1.75"/></g></svg>
      <div><div class="sr-l">GymTracker</div><div class="sr-s">v2.0 · Built for Tanay · EVOLT 360</div><div class="sr-s">${DB_MODE === 'idb' ? 'Saved on this device' : 'Preview mode: data is kept in memory only'}</div></div>
    </div>
  </div></div>
  <input type="file" id="f-json" accept=".json,application/json" hidden><input type="file" id="f-csv" accept=".csv,text/csv" hidden>`;
  wireSeg($('st-unit'), async v => { SET.unit = v; await saveSettings(); toast(`Showing weights in ${v}`, 'ok'); renderSettings(); });
  $('f-json').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importJSON(f); });
  $('f-csv').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importCSV(f); });
}

function setupSettingsEvents() {
  const root = $('p-settings');
  root.addEventListener('change', async e => {
    const k = e.target.dataset.st; if (!k) return;
    const v = parseFloat(e.target.value);
    if (k === 'rest') SET.restSec = v >= 15 ? Math.round(v) : 90;
    if (k === 'goal') SET.weeklyGoal = v >= 1 ? Math.min(14, Math.round(v)) : 4;
    if (k === 'bw') SET.bw = v > 0 ? toLbs(v) : null;
    await saveSettings(); toast('Saved', 'ok');
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button[data-st]'); if (!b) return;
    switch (b.dataset.st) {
      case 'routine': showPage('routine'); break;
      case 'plates': plateCalc(0); break;
      case '1rm': oneRmCalc(); break;
      case 'backup': exportJSON(); break;
      case 'restore': $('f-json').click(); break;
      case 'csv-out': exportCSV(); break;
      case 'csv-in': $('f-csv').click(); break;
      case 'install':
        if (!installEvt) break;
        installEvt.prompt();
        try { await installEvt.userChoice; } catch(err) {}
        installEvt = null; renderSettings();
        break;
      case 'clear':
        if (!(await confirmSheet({ title: `Delete all ${SESS.length} sessions?`, body: 'This removes your whole workout history, records and charts. Your routine and exercise library stay. Back up first if you might want them again.', ok: 'Delete everything', danger: true }))) return;
        await dbClear('sessions'); await reloadSess();
        toast('All workout data cleared'); renderSettings();
        break;
    }
  });
}
