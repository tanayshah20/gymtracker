// ═══════════════════════════════════════════════════
// CACHES — exercise library and session history
// ═══════════════════════════════════════════════════
let EXS = [], SESS = [], BESTS = {}, PR_EVENTS = [];

async function reloadEx() { EXS = (await dbGetAll('exercises')).sort((a, b) => a.name.localeCompare(b.name)); }
const exByName = n => EXS.find(e => e.name === n);

async function reloadSess() {
  SESS = (await dbGetAll('sessions')).sort((a, b) => new Date(b.date) - new Date(a.date));
  BESTS = {}; PR_EVENTS = [];
  for (const s of SESS.slice().reverse()) {
    for (const ex of s.exercises) {
      for (const x of countedSets(s, ex)) {
        if (!(x.w > 0 && x.r > 0)) continue;
        const e1 = e1rm(x.w, x.r), b = BESTS[ex.name];
        if (b && e1 > b.e1 + 0.01) PR_EVENTS.push({ name: ex.name, w: x.w, r: x.r, day: sDay(s) });
        if (!b || e1 > b.e1) BESTS[ex.name] = { e1, w: x.w, r: x.r, day: sDay(s), maxW: Math.max(b ? b.maxW : 0, x.w) };
        else b.maxW = Math.max(b.maxW, x.w);
      }
    }
  }
}

// Same weekday sessions from before routine ids existed match by day name
const sessForDay = (s, d) => s.dayId ? s.dayId === d.id : (!s.quick && s.day === DOW[d.dow]);

function exEntries(name) {
  const out = [];
  SESS.slice().reverse().forEach(s => {
    const ex = s.exercises.find(e => e.name === name); if (!ex) return;
    const sets = countedSets(s, ex).filter(x => x.r > 0);
    if (!sets.length) return;
    const best = sets.reduce((a, x) => e1rm(x.w, x.r) > e1rm(a.w, a.r) ? x : a, sets[0]);
    out.push({ day: sDay(s), sets: ex.sets, best, e1: e1rm(best.w, best.r), maxW: Math.max(...sets.map(x => x.w || 0)), vol: sets.reduce((a, x) => a + (x.w || 0) * (x.r || 0), 0) });
  });
  return out;
}

// One-time data upgrade to v2
async function migrate() {
  if ((await kvGet('schema', 1)) >= 2) return;
  const all = await dbGetAll('sessions');
  const fixed = all.map(s => {
    const n = { ...s, localDate: sDay(s) };
    // Core sets were pre-filled with body weight, inflating volume — log them as body-weight reps
    if (SET.bw) n.exercises = s.exercises.map(ex => ex.category === 'Core' ? { ...ex, sets: ex.sets.map(x => x.w === SET.bw ? { ...x, w: 0 } : x) } : ex);
    n.volume = sessVol(n);
    return n;
  });
  await dbBulk('sessions', fixed);
  await kvSet('routine', ROUTINE);
  await kvSet('schema', 2);
}

