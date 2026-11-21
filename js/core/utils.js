// ═══════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const ic = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// Dates: sessions carry a local YYYY-MM-DD so late-night workouts stay on the right day
const localISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); };
const sDay = s => s.localDate || localISO(new Date(s.date));
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
function weekStart(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); }
const fmtDay = (ds, opts = { weekday: 'short', month: 'short', day: 'numeric' }) => parseDay(ds).toLocaleDateString('en-CA', opts);
function fmtDur(ms) { const m = Math.floor(ms / 60000); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; }
function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), hh = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return (hh ? hh + ':' + pad(m) : pad(m)) + ':' + pad(s % 60);
}

// Epley — used everywhere an estimated 1RM appears
const e1rm = (w, r) => (w > 0 && r > 0) ? w * (1 + r / 30) : 0;

// Sets that count toward volume and records: ticked, not warm-ups.
// Sessions logged before v2 where nothing was ticked count every set.
function countedSets(s, ex) {
  const legacy = !s.v && !s.exercises.some(e => e.sets.some(x => x.done));
  return ex.sets.filter(x => (legacy || x.done) && x.type !== 'W');
}
function sessVol(s) {
  let v = 0;
  s.exercises.forEach(ex => countedSets(s, ex).forEach(x => { v += (x.w || 0) * (x.r || 0); }));
  return Math.round(v);
}
function setName(sets, i) {
  const x = sets[i];
  if (x.type === 'W') return 'Warm-up';
  if (x.type === 'D') return 'Drop set';
  if (x.type === 'F') return 'To failure';
  return 'Set ' + sets.slice(0, i + 1).filter(y => y.type !== 'W').length;
}
const fmtSet = x => (x.w > 0 ? `${dispW(x.w)}×` : '') + `${x.r}${x.w > 0 ? '' : ' reps'}`;

