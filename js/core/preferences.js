// ═══════════════════════════════════════════════════
// SETTINGS, UNITS, ROUTINE
// ═══════════════════════════════════════════════════
let SET = { unit: 'lbs', restSec: 90, weeklyGoal: null, bw: null };

async function loadSettings() {
  SET = { ...SET, ...(await kvGet('settings', {})) };
  if (SET.bw == null) {
    try { const v = parseFloat(localStorage.getItem('gt_bw')); if (v > 0) SET.bw = v; } catch(e) {}
  }
}
function saveSettings() { return kvSet('settings', SET); }

// Weights are always stored in lbs; kg is a display/input conversion
const KG = 0.45359237;
const isKg = () => SET.unit === 'kg';
const unit = () => SET.unit;
const round1 = v => Math.round(v * 10) / 10;
function dispW(lbs) {
  if (lbs === '' || lbs == null || isNaN(lbs)) return '';
  return String(round1(isKg() ? lbs * KG : lbs));
}
function toLbs(v) {
  const n = parseFloat(v);
  if (isNaN(n)) return '';
  return isKg() ? n / KG : n;
}
const wStep = () => isKg() ? 2.5 / KG : 5;
const fmtVol = lbs => Math.round(isKg() ? lbs * KG : lbs).toLocaleString();

let ROUTINE = null;
function defaultRoutine() {
  return { days: DAYS.map((name, i) => ({
    id: 'd' + (i + 1), dow: DOW.indexOf(name), focus: SCHED[name].focus,
    exercises: SCHED[name].exercises.map(e => ({ name: e.name, cat: e.cat, ds: e.ds, dr: e.dr, rest: null }))
  })) };
}
async function loadRoutine() { ROUTINE = (await kvGet('routine', null)) || defaultRoutine(); }
function saveRoutine() { return kvSet('routine', ROUTINE); }
const dayFor = dow => ROUTINE.days.find(d => d.dow === dow);
const dayById = id => ROUTINE.days.find(d => d.id === id);

