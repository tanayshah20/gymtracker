// ═══════════════════════════════════════════════════
// ACTIVE WORKOUT — saved to localStorage on every change
// ═══════════════════════════════════════════════════
let WO = null, PREV = {}, sideId = null;
let _uid = Date.now();
const uid = () => (_uid++).toString(36);

function saveDraft() {
  try { WO ? localStorage.setItem('gt_draft', JSON.stringify(WO)) : localStorage.removeItem('gt_draft'); } catch(e) {}
}
function loadDraft() {
  try { const d = JSON.parse(localStorage.getItem('gt_draft') || 'null'); if (d && Array.isArray(d.exes)) WO = d; } catch(e) {}
}

function lastSets(name) {
  for (const s of SESS) {
    const ex = s.exercises.find(e => e.name === name);
    if (ex && ex.sets.length) return { sets: ex.sets, day: sDay(s) };
  }
  return null;
}
function buildPrev() { PREV = {}; if (WO) WO.exes.forEach(e => { PREV[e.name] = lastSets(e.name); }); }

function newWoEx(name, cat, ds, dr, rest) {
  const prev = lastSets(name), work = prev ? prev.sets.filter(x => x.type !== 'W') : [];
  const sets = Array.from({ length: ds || 3 }, (_, i) => ({ w: work[i] && work[i].w > 0 ? work[i].w : '', r: dr || 10, done: false, type: 'N', rpe: null }));
  return { id: uid(), name, cat, dr: dr || 10, rest: rest || null, ss: null, note: null, sets };
}

function startWorkout(dayId) {
  if (WO) { showPage('log'); return; }
  unlockAudio();
  const day = dayId ? dayById(dayId) : null;
  WO = {
    v: 2, dayId: day ? day.id : null, title: day ? DOW[day.dow] : 'Workout', focus: day ? day.focus : 'Quick workout',
    start: Date.now(), note: '', rest: null,
    exes: day ? day.exercises.map(e => newWoEx(e.name, e.cat, e.ds, e.dr, e.rest)) : []
  };
  saveDraft();
  showPage('log');
  if (!day) addExerciseToWo();
}

const restFor = ex => ex.rest || (exByName(ex.name) || {}).rest || SET.restSec;

