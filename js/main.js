// ═══════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════
Object.assign(RENDER, { today: renderToday, log: renderWorkout, history: renderHistory, progress: renderProgress, library: renderLibrary, settings: renderSettings, routine: renderRoutine });

async function loadAll() {
  await loadSettings();
  await seedExercises();
  await loadRoutine();
  if (!SET.weeklyGoal) SET.weeklyGoal = ROUTINE.days.length || 4;
  await migrate();
  await reloadEx();
  await reloadSess();
}

function setupPWA() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); installEvt = e;
    if (curPage === 'settings') renderSettings();
  });
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker not registered:', err));
  // A new version (sw.js VERSION bumped) took over: offer a reload. The workout draft survives it.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) toast('GymTracker was updated', 'ok', { label: 'Reload', fn: () => location.reload() });
  });
}

async function init() {
  await initDB();
  try { await loadAll(); }
  catch(e) {
    console.warn('DB load failed, using memory:', e);
    DB_MODE = 'memory';
    await loadAll();
  }
  loadDraft();
  document.querySelectorAll('.nb').forEach(b => b.addEventListener('click', () => showPage(b.dataset.page)));
  setupTodayEvents(); setupWorkoutEvents(); setupDock(); setupHistoryEvents();
  setupProgressEvents(); setupLibraryEvents(); setupRoutineEvents(); setupSettingsEvents();
  setupPWA();
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (curPage === 'log') renderSide(); }, 200); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  setInterval(tick, 1000);
  showPage(WO ? 'log' : 'today');
}

init();
