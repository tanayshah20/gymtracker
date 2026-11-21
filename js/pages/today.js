// ═══════════════════════════════════════════════════
// TODAY
// ═══════════════════════════════════════════════════
let todaySel = null;

function weekCount(ws) {
  const we = addDays(ws, 7);
  return SESS.filter(s => { const d = parseDay(sDay(s)); return d >= ws && d < we; }).length;
}

// Weeks in a row that hit the weekly goal; the current week counts once it's met
function weekStreak() {
  let ws = weekStart(new Date()), n = 0;
  if (weekCount(ws) < SET.weeklyGoal) ws = addDays(ws, -7);
  while (weekCount(ws) >= SET.weeklyGoal && n < 520) { n++; ws = addDays(ws, -7); }
  return n;
}

function heroHtml(dow) {
  if (WO) {
    const sets = WO.exes.flatMap(e => e.sets);
    return `<div class="hero"><div class="row between"><span class="clabel acc">Workout in progress</span><span class="mono muted" id="hero-clock">${fmtClock(Date.now() - WO.start)}</span></div>
      <div class="hero-t">${h(WO.focus)}</div><div class="muted small">${sets.filter(x => x.done).length} of ${sets.length} sets done</div>
      <button class="btn btn-p btn-fw btn-lg" data-t="resume">${ic('play')}Resume workout</button></div>`;
  }
  const d = dayFor(dow), isToday = dow === new Date().getDay();
  if (!d) {
    return `<div class="hero rest"><span class="clabel">${isToday ? 'Today · ' : ''}${DOW[dow]}</span><div class="hero-t">Rest day</div>
      <p class="muted small">Nothing scheduled. Recover, or log something extra.</p>
      <button class="btn btn-s btn-fw" data-t="empty">${ic('plus')}Start an empty workout</button>
      <button class="link center" data-t="routine">Edit routine</button></div>`;
  }
  const last = SESS.find(s => sessForDay(s, d));
  const past = SESS.filter(s => sessForDay(s, d) && s.duration > 5 * 60000).slice(0, 5);
  const mins = past.length ? Math.round(past.reduce((a, s) => a + s.duration, 0) / past.length / 60000) : d.exercises.length * 7;
  const cats = [...new Set(d.exercises.map(e => e.cat))];
  return `<div class="hero">
    <div class="row between"><span class="clabel acc">${isToday ? 'Today · ' : ''}${DOW[dow]}</span>${last ? `<span class="muted small">Last done ${fmtDay(sDay(last), { month: 'short', day: 'numeric' })}</span>` : ''}</div>
    <div class="hero-t">${h(d.focus)}</div>
    <div class="row wrap">${cats.map(c => `<span class="chip"><i class="dot" style="--c:var(${catVar(c)})"></i>${h(c)}</span>`).join('')}<span class="muted small">${d.exercises.length} exercises · about ${mins} min</span></div>
    <details class="hero-list"><summary>See exercises</summary>${d.exercises.map(e => `<div class="li small"><span>${h(e.name)}</span><span class="mono muted">${e.ds}×${e.dr}</span></div>`).join('')}</details>
    <button class="btn btn-p btn-fw btn-lg" data-t="start" data-id="${d.id}" ${d.exercises.length ? '' : 'disabled'}>${ic('play')}Start ${isToday ? 'workout' : DOW[dow] + ' workout'}</button>
    <button class="link center" data-t="empty">or start an empty workout</button>
  </div>`;
}

function renderToday() {
  const c = $('p-today'), now = new Date(), today = localISO(now);
  c.removeAttribute('aria-busy');
  if (todaySel == null) todaySel = now.getDay();
  const ws = weekStart(now), trained = new Set(SESS.map(sDay));
  const strip = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ws, i), ds = localISO(d), dow = d.getDay();
    const cls = ['wd', trained.has(ds) && 'done', ds === today && 'today', !dayFor(dow) && 'rest', dow === todaySel && 'sel'].filter(Boolean).join(' ');
    return `<button class="${cls}" data-t="day" data-dow="${dow}" aria-label="${DOW[dow]}${trained.has(ds) ? ', trained' : ''}" aria-pressed="${dow === todaySel}">${DOW[dow][0]}<b>${d.getDate()}</b><i></i></button>`;
  }).join('');
  const wk = weekCount(ws), goal = SET.weeklyGoal, C = 138.2, streak = weekStreak();
  const recs = PR_EVENTS.slice(-3).reverse();
  c.innerHTML = `<div class="ph"><div><div class="ph-s">${now.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}</div><div class="ph-t">Today</div></div></div>
    <div class="week">${strip}</div>
    <div class="cols"><div>${heroHtml(todaySel)}</div><div>
      <div class="tiles">
        <div class="tile"><svg width="54" height="54" viewBox="0 0 54 54" role="img" aria-label="${wk} of ${goal} sessions this week">
          <circle cx="27" cy="27" r="22" fill="none" class="ring-bg" stroke-width="6"/>
          <circle cx="27" cy="27" r="22" fill="none" class="ring-fg" stroke-width="6" stroke-linecap="round" stroke-dasharray="${Math.min(1, wk / goal) * C} ${C}" transform="rotate(-90 27 27)"/>
          <text x="27" y="32" text-anchor="middle" class="ring-t">${wk}/${goal}</text></svg>
          <div><div class="tile-l">This week</div><div class="tile-s">${wk >= goal ? 'Goal hit' : `${goal - wk} to go`}</div></div></div>
        <div class="tile"><div class="tile-big">${streak}</div><div><div class="tile-l">Week streak</div><div class="tile-s">Weeks with ${goal}+ sessions</div></div></div>
      </div>
      ${recs.length ? `<div class="card"><div class="card-h"><span class="clabel">Recent records</span><button class="link" data-t="records">See all</button></div>
        ${recs.map(r => `<div class="li"><span><span class="pr-badge">PR</span> ${h(r.name)}</span><span class="mono">${dispW(r.w)}×${r.r}</span></div>`).join('')}</div>`
      : !SESS.length ? `<div class="card stack"><div class="clabel">Welcome</div><p class="muted small">Log your first workout. Your week, streak and personal records will show up here.</p></div>` : ''}
    </div></div>`;
}

function setupTodayEvents() {
  $('p-today').addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const t = b.dataset.t;
    if (t === 'day') { todaySel = +b.dataset.dow; renderToday(); }
    if (t === 'start') startWorkout(b.dataset.id);
    if (t === 'empty') startWorkout(null);
    if (t === 'resume') showPage('log');
    if (t === 'routine') showPage('routine');
    if (t === 'records') { progTab = 'records'; showPage('progress'); }
  });
}

