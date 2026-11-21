// ═══════════════════════════════════════════════════
// PROGRESS
// ═══════════════════════════════════════════════════
let progTab = 'overview', volRange = 14, progChart = null, recFilter = 'all', progQ = '';

function chartOpts(fmt) {
  const grid = { color: css('--bdr') }, ticks = { color: css('--muted'), font: { size: 11, family: 'DM Mono' } };
  return { responsive: true, maintainAspectRatio: false, animation: { duration: 300 },
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => fmt(ctx.parsed.y) } } },
    scales: { x: { grid, ticks: { ...ticks, maxRotation: 0, autoSkip: true, maxTicksLimit: 6 } }, y: { grid, ticks: { ...ticks, callback: v => fmt(v) } } } };
}
function lineChart(canvas, labels, data, fmt) {
  if (typeof Chart === 'undefined' || !canvas) return chartOffline(canvas);
  return new Chart(canvas.getContext('2d'), { type: 'line',
    data: { labels, datasets: [{ data, borderColor: css('--acc'), backgroundColor: css('--acc-d'), tension: 0.3, fill: true, pointBackgroundColor: css('--acc'), pointRadius: 3 }] },
    options: chartOpts(fmt) });
}
function chartOffline(canvas) {
  if (canvas) canvas.parentElement.outerHTML = '<div class="chart-off">Charts need an internet connection the first time the app loads.</div>';
  return null;
}
const kFmt = v => v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(v));

function weekMuscleSets() {
  const ws = weekStart(new Date()), sets = {};
  SESS.filter(s => parseDay(sDay(s)) >= ws).forEach(s => s.exercises.forEach(ex => {
    const c = ex.category || 'Other';
    sets[c] = (sets[c] || 0) + countedSets(s, ex).length;
  }));
  return sets;
}

function bodyMapHtml(sets) {
  const heat = c => sets[c] ? `color-mix(in srgb, var(${catVar(c)}) ${Math.round(30 + 70 * Math.min(1, sets[c] / 20))}%, var(--surf3))` : 'var(--surf3)';
  const p = (tag, attrs, c) => `<${tag} ${attrs} style="fill:${c ? heat(c) : 'var(--surf3)'}"/>`;
  const fig = front => `<svg width="92" height="200" viewBox="0 0 92 200" aria-hidden="true">
    ${p('ellipse', 'cx="46" cy="14" rx="10" ry="12"')}${p('rect', 'x="41" y="24" width="10" height="7" rx="3"')}
    ${p('ellipse', 'cx="22" cy="40" rx="10" ry="8"', 'Shoulders')}${p('ellipse', 'cx="70" cy="40" rx="10" ry="8"', 'Shoulders')}
    ${front ? p('path', 'd="M30 33 Q46 28 62 33 L63 54 Q46 60 29 54 Z"', 'Chest') + p('rect', 'x="33" y="57" width="26" height="40" rx="5"', 'Core')
      : p('path', 'd="M32 31 Q46 27 60 31 L64 70 Q46 80 28 70 Z"', 'Back') + p('rect', 'x="34" y="73" width="24" height="22" rx="4"', 'Back')}
    ${p('rect', 'x="13" y="47" width="12" height="28" rx="5"', 'Arms')}${p('rect', 'x="67" y="47" width="12" height="28" rx="5"', 'Arms')}
    ${p('rect', 'x="11" y="77" width="11" height="28" rx="4"', 'Arms')}${p('rect', 'x="70" y="77" width="11" height="28" rx="4"', 'Arms')}
    ${front ? '' : p('path', 'd="M31 97 Q46 92 61 97 L62 114 Q46 120 30 114 Z"', 'Legs')}
    ${p('rect', `x="30" y="${front ? 100 : 116}" width="15" height="${front ? 50 : 36}" rx="6"`, 'Legs')}${p('rect', `x="47" y="${front ? 100 : 116}" width="15" height="${front ? 50 : 36}" rx="6"`, 'Legs')}
    ${p('rect', 'x="32" y="154" width="12" height="38" rx="5"', front ? null : 'Legs')}${p('rect', 'x="48" y="154" width="12" height="38" rx="5"', front ? null : 'Legs')}
  </svg>`;
  return `<div class="body-pair"><figure>${fig(true)}<figcaption>Front</figcaption></figure><figure>${fig(false)}<figcaption>Back</figcaption></figure></div>`;
}

function overviewHtml() {
  const sets = weekMuscleSets(), MAX = 24, pct = v => Math.min(100, v / MAX * 100);
  const bars = Object.keys(CAT_VAR).map(c => {
    const n = sets[c] || 0;
    return `<div class="bar-r"><span>${c}</span><span class="bar-t" title="${n} sets"><span class="band" style="left:${pct(10)}%;width:${pct(20) - pct(10)}%"></span><span class="fill${n < 10 ? ' low' : ''}" style="width:${pct(n)}%;--c:var(${catVar(c)})"></span></span><span class="bar-v">${n}<span class="muted">${n && n < 10 ? ' ↓' : n > 20 ? ' ↑' : ''}</span></span></div>`;
  }).join('');
  const ws = weekStart(new Date());
  return `<div class="cols"><div>
    <div class="card"><div class="card-h"><span class="clabel">This week</span><span class="chip">${fmtDay(localISO(ws), { month: 'short', day: 'numeric' })} – ${fmtDay(localISO(addDays(ws, 6)), { month: 'short', day: 'numeric' })}</span></div>${bodyMapHtml(sets)}</div>
    <div class="card"><div class="card-h"><span class="clabel">Working sets per muscle</span><span class="muted small">Target 10–20</span></div><div class="bars">${bars}</div></div>
  </div><div>
    <div class="card"><div class="card-h"><span class="clabel">Volume (${unit()})</span><div class="seg" id="vol-seg"><button aria-pressed="${volRange === 14}" data-v="14">14 days</button><button aria-pressed="${volRange === 28}" data-v="28">4 weeks</button></div></div>
      <div class="chart-wrap"><canvas id="vol-chart"></canvas></div></div>
  </div></div>`;
}

function drawVolChart() {
  const byDate = {};
  SESS.forEach(s => { const d = sDay(s); byDate[d] = (byDate[d] || 0) + sessVol(s); });
  let labels, data;
  if (volRange === 14) {
    const keys = Object.keys(byDate).sort().slice(-14);
    labels = keys.map(d => fmtDay(d, { month: 'short', day: 'numeric' }));
    data = keys.map(d => byDate[d]);
  } else {
    const weeks = {};
    Object.entries(byDate).forEach(([d, v]) => { const k = localISO(weekStart(parseDay(d))); weeks[k] = (weeks[k] || 0) + v; });
    const keys = Object.keys(weeks).sort().slice(-4);
    labels = keys.map(d => 'Wk ' + fmtDay(d, { month: 'short', day: 'numeric' }));
    data = keys.map(d => weeks[d]);
  }
  data = data.map(v => Math.round(isKg() ? v * KG : v));
  if (progChart) progChart.destroy();
  const cv = $('vol-chart');
  if (typeof Chart === 'undefined') { progChart = chartOffline(cv); return; }
  progChart = new Chart(cv.getContext('2d'), { type: 'bar',
    data: { labels, datasets: [{ data, backgroundColor: css('--acc-d'), borderColor: css('--acc'), borderWidth: 2, borderRadius: 6, borderSkipped: false }] },
    options: chartOpts(v => kFmt(v)) });
}

function exercisesTabHtml() {
  const names = Object.keys(BESTS).filter(n => !progQ || n.toLowerCase().includes(progQ)).sort();
  return `<div class="search-wrap">${ic('search')}<input class="search-inp" id="prog-q" type="search" placeholder="Search your exercises" value="${h(progQ)}" aria-label="Search your exercises"></div>
    <div class="card flush" id="prog-ex-list">${names.map(n => {
      const b = BESTS[n], count = SESS.filter(s => s.exercises.some(e => e.name === n)).length;
      return `<button class="li" data-pg="ex" data-name="${h(n)}"><span><b>${h(n)}</b><br><span class="muted small">Best ${dispW(b.w)}×${b.r} · ${count} session${count > 1 ? 's' : ''}</span></span>${ic('right', 'muted')}</button>`;
    }).join('') || '<p class="muted small pad">No matching exercises with weights logged.</p>'}</div>`;
}

function recordsTabHtml() {
  const monthPrefix = localISO().slice(0, 8), recent = localISO(addDays(new Date(), -14));
  const rows = Object.entries(BESTS)
    .filter(([n, b]) => recFilter === 'all' || (recFilter === 'month' ? b.day.startsWith(monthPrefix) : ((exByName(n) || {}).category || '') === recFilter))
    .sort((a, b) => b[1].day.localeCompare(a[1].day));
  const chips = [['all', 'All'], ['month', 'This month'], ...Object.keys(CAT_VAR).map(c => [c, c])];
  return `<div class="chips" id="rec-chips">${chips.map(([k, l]) => `<button class="chip${recFilter === k ? ' on' : ''}" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="card flush">${rows.map(([n, b]) => `<div class="rec"><b>${h(n)}</b><span class="mono">${dispW(b.w)}×${b.r}</span>
      <small>${fmtDay(b.day, { month: 'short', day: 'numeric', year: 'numeric' })}${b.day >= recent ? ' · <span class="pr-badge">NEW</span>' : ''}</small><small>est. 1RM ${Math.round(isKg() ? b.e1 * KG : b.e1)} ${unit()}</small></div>`).join('') || '<p class="muted small pad">No records here yet.</p>'}</div>`;
}

function renderProgress() {
  const c = $('p-progress');
  if (progChart) { progChart.destroy(); progChart = null; }
  const tabs = [['overview', 'Overview'], ['exercises', 'Exercises'], ['records', 'Records']];
  c.innerHTML = `<div class="ph"><div class="ph-t">Progress</div></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${progTab === k}" data-pg="tab" data-v="${k}">${l}</button>`).join('')}</div>
    <div id="prog-body" class="stack"></div>`;
  const body = $('prog-body');
  if (!SESS.length) { body.innerHTML = emptyHtml('trend', 'No data yet', 'Log a few workouts to see your muscles, charts and records here.'); return; }
  if (progTab === 'overview') { body.innerHTML = overviewHtml(); drawVolChart(); }
  if (progTab === 'exercises') body.innerHTML = exercisesTabHtml();
  if (progTab === 'records') body.innerHTML = recordsTabHtml();
}

function setupProgressEvents() {
  const root = $('p-progress');
  root.addEventListener('click', e => {
    const seg = e.target.closest('#vol-seg button');
    if (seg) { volRange = +seg.dataset.v; root.querySelectorAll('#vol-seg button').forEach(x => x.setAttribute('aria-pressed', x === seg)); drawVolChart(); return; }
    const chip = e.target.closest('#rec-chips .chip');
    if (chip) { recFilter = chip.dataset.v; $('prog-body').innerHTML = recordsTabHtml(); return; }
    const b = e.target.closest('[data-pg]'); if (!b) return;
    if (b.dataset.pg === 'tab') { progTab = b.dataset.v; renderProgress(); }
    if (b.dataset.pg === 'ex') openProgDetail(b.dataset.name);
  });
  root.addEventListener('input', e => {
    if (e.target.id !== 'prog-q') return;
    progQ = e.target.value.trim().toLowerCase();
    const tmp = document.createElement('div'); tmp.innerHTML = exercisesTabHtml();
    $('prog-ex-list').replaceWith(tmp.querySelector('#prog-ex-list'));
  });
}

function openProgDetail(name) {
  const ent = exEntries(name); if (!ent.length) return;
  const b = BESTS[name] || { e1: 0, w: 0, r: 0, day: ent[ent.length - 1].day };
  const conv = v => round1(isKg() ? v * KG : v);
  const series = {
    e1rm: { data: ent.map(e => Math.round(conv(e.e1))), fmt: v => `${v} ${unit()}` },
    best: { data: ent.map(e => conv(e.maxW)), fmt: v => `${v} ${unit()}` },
    vol: { data: ent.map(e => Math.round(conv(e.vol))), fmt: v => kFmt(v) },
  };
  const labels = ent.map(e => fmtDay(e.day, { month: 'short', day: 'numeric' }));
  let chart = null;
  const mo = openSheet(`<div class="modal-title">${h(name)}</div><div class="ph-s">${ent.length} session${ent.length > 1 ? 's' : ''}</div>
    <div class="kpis"><div class="kpi"><b class="acc">${Math.round(conv(b.e1))}</b><span>est. 1RM (${unit()})</span></div><div class="kpi"><b>${dispW(b.w)}×${b.r}</b><span>best set · ${fmtDay(b.day, { month: 'short', day: 'numeric' })}</span></div></div>
    <div class="tabs" id="pd-tabs"><button aria-selected="true" data-v="e1rm">Est. 1RM</button><button aria-selected="false" data-v="best">Heaviest</button><button aria-selected="false" data-v="vol">Volume</button></div>
    <div class="chart-wrap"><canvas id="pd-chart"></canvas></div>
    <div class="clabel">Recent sessions</div>
    <div>${ent.slice(-8).reverse().map(e => `<div class="li small"><span class="muted">${fmtDay(e.day)}</span><span class="mono">${e.sets.filter(x => x.type !== 'W').map(fmtSet).join(' · ')}</span></div>`).join('')}</div>
    <button class="btn btn-s btn-fw" data-close>Close</button>`, { cls: 'tall', onClose: () => chart && chart.destroy() });
  const draw = k => { if (chart) chart.destroy(); chart = lineChart(mo.querySelector('#pd-chart'), labels, series[k].data, series[k].fmt); };
  mo.querySelector('#pd-tabs').addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    mo.querySelectorAll('#pd-tabs button').forEach(x => x.setAttribute('aria-selected', x === t));
    draw(t.dataset.v);
  });
  draw('e1rm');
}

