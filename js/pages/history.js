// ═══════════════════════════════════════════════════
// HISTORY
// ═══════════════════════════════════════════════════
let calState = { year: new Date().getFullYear(), month: new Date().getMonth() };

function calendarHtml() {
  const { year: y, month: m } = calState;
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), today = localISO();
  const byDay = {};
  SESS.forEach(s => { const d = sDay(s); (byDay[d] = byDay[d] || []).push(s); });
  const prefix = `${y}-${pad(m + 1)}-`;
  const vols = {};
  Object.keys(byDay).filter(d => d.startsWith(prefix)).forEach(d => { vols[d] = byDay[d].reduce((a, s) => a + sessVol(s), 0); });
  const max = Math.max(1, ...Object.values(vols));
  let cells = ['S','M','T','W','T','F','S'].map(d => `<div class="cal-h" aria-hidden="true">${d}</div>`).join('');
  for (let i = 0; i < first; i++) cells += '<div class="cal-c blank" aria-hidden="true"></div>';
  for (let d = 1; d <= days; d++) {
    const ds = prefix + pad(d), list = byDay[ds], today_ = ds === today ? ' today' : '';
    if (list) {
      const pct = Math.round(25 + 65 * (vols[ds] || 0) / max);
      const cats = [...new Set(list.flatMap(s => s.exercises.map(e => e.category)))].filter(c => CAT_VAR[c]).slice(0, 3);
      cells += `<button class="cal-c on${pct >= 70 ? ' hot' : ''}${today_}" style="--h:${pct}%" data-hh="day" data-d="${ds}" aria-label="${fmtDay(ds)}, ${list.length} session${list.length > 1 ? 's' : ''}">${d}<span class="cal-dots">${cats.map(c => `<i style="--c:var(${catVar(c)})"></i>`).join('')}</span></button>`;
    } else cells += `<div class="cal-c${ds > today ? ' fut' : ''}${today_}">${d}</div>`;
  }
  const label = new Date(y, m, 1).toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
  return `<div class="card"><div class="cal-nav"><button class="ib" data-hh="prev" aria-label="Previous month">${ic('left')}</button><b>${label}</b><button class="ib" data-hh="next" aria-label="Next month">${ic('right')}</button></div>
    <div class="cal">${cells}</div><div class="legend">Less<span class="grad"></span>More volume</div></div>`;
}

function sessCardHtml(s) {
  const sets = s.exercises.reduce((a, e) => a + countedSets(s, e).length, 0);
  const prs = s.exercises.reduce((a, e) => a + e.sets.filter(x => x.pr).length, 0);
  return `<button class="sc" data-hh="sess" data-id="${s.id}"><div class="row between"><div><div class="sc-date">${fmtDay(sDay(s), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</div><div class="sc-title">${h(s.focus)}</div></div>${prs ? `<span class="pr-badge">${prs} PR</span>` : ''}</div>
    <div class="sc-stats"><div><b>${s.exercises.length}</b><span>exercises</span></div><div><b>${sets}</b><span>sets</span></div><div><b>${fmtVol(sessVol(s))}</b><span>${unit()}</span></div><div><b>${fmtDur(s.duration || 0)}</b><span>time</span></div></div></button>`;
}

function renderHistory() {
  const c = $('p-history');
  const head = `<div class="ph"><div><div class="ph-t">History</div><div class="ph-s">${SESS.length} session${SESS.length === 1 ? '' : 's'}</div></div></div>`;
  if (!SESS.length) {
    c.innerHTML = head + emptyHtml('cal', 'No workouts yet', 'Your sessions, streak and calendar show up here after your first workout.', `<button class="btn btn-p" data-hh="start">${ic('play')}Go to today's workout</button>`);
    return;
  }
  const prefix = `${calState.year}-${pad(calState.month + 1)}-`;
  const month = SESS.filter(s => sDay(s).startsWith(prefix));
  const monthName = new Date(calState.year, calState.month, 1).toLocaleDateString('en-CA', { month: 'long' });
  c.innerHTML = head + `<div class="cols"><div>${calendarHtml()}
      <div class="tiles"><div class="tile"><div class="tile-big">${weekStreak()}</div><div><div class="tile-l">Week streak</div><div class="tile-s">${SET.weeklyGoal}+ sessions a week</div></div></div>
      <div class="tile"><div class="tile-big">${month.length}</div><div><div class="tile-l">Sessions</div><div class="tile-s">in ${monthName}</div></div></div></div></div>
    <div><div class="clabel">${monthName}</div>${month.length ? month.map(sessCardHtml).join('') : `<p class="muted small">No sessions in ${monthName}.</p>`}</div></div>`;
}

function setupHistoryEvents() {
  $('p-history').addEventListener('click', e => {
    const b = e.target.closest('[data-hh]'); if (!b) return;
    const k = b.dataset.hh;
    if (k === 'prev' || k === 'next') {
      calState.month += k === 'next' ? 1 : -1;
      if (calState.month > 11) { calState.month = 0; calState.year++; }
      if (calState.month < 0) { calState.month = 11; calState.year--; }
      renderHistory();
    }
    if (k === 'sess') openSessDetail(+b.dataset.id);
    if (k === 'start') showPage('today');
    if (k === 'day') {
      const list = SESS.filter(s => sDay(s) === b.dataset.d);
      if (list.length === 1) openSessDetail(list[0].id);
      else actionSheet(fmtDay(b.dataset.d, { weekday: 'long', month: 'long', day: 'numeric' }), list.map(s => ({ k: String(s.id), label: `${s.focus} · ${fmtVol(sessVol(s))} ${unit()}`, icon: 'dumbbell' }))).then(id => id && openSessDetail(+id));
    }
  });
}

function shareText(s) {
  return `${s.focus} · ${fmtDay(sDay(s))}\n${fmtDur(s.duration || 0)} · ${fmtVol(sessVol(s))} ${unit()}\n\n`
    + s.exercises.map(e => `${e.name}: ${e.sets.filter(x => x.type !== 'W').map(x => fmtSet(x) + (x.pr ? ' (PR)' : '')).join(', ')}`).join('\n')
    + '\n\nLogged with GymTracker';
}

async function shareSession(s) {
  const text = shareText(s);
  try { if (navigator.share) { await navigator.share({ title: s.focus, text }); return; } }
  catch(e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Summary copied to clipboard', 'ok'); }
  catch(e) { toast("This browser can't share or copy", 'fail'); }
}

function openSessDetail(id, justSaved = false) {
  const s = SESS.find(x => x.id === id); if (!s) return;
  const prs = s.exercises.reduce((a, e) => a + e.sets.filter(x => x.pr).length, 0);
  const sets = s.exercises.reduce((a, e) => a + countedSets(s, e).length, 0);
  const mo = openSheet(`${justSaved ? `<div class="saved-banner">${ic('trophy')}Workout saved${prs ? ` · ${prs} new record${prs > 1 ? 's' : ''}` : ''}</div>` : ''}
    <div class="row between"><div class="grow"><div class="ph-s">${fmtDay(sDay(s), { weekday: 'long', month: 'long', day: 'numeric' })}</div><div class="modal-title">${h(s.focus)}</div></div>
      <button class="ib" data-sd="share" aria-label="Share">${ic('share')}</button><button class="ib" data-sd="edit" aria-label="Edit">${ic('edit')}</button><button class="ib ib-d" data-sd="del" aria-label="Delete">${ic('trash')}</button></div>
    <div class="kpis"><div class="kpi"><b>${fmtVol(sessVol(s))}</b><span>${unit()} volume</span></div><div class="kpi"><b>${fmtDur(s.duration || 0)}</b><span>duration</span></div>
      <div class="kpi"><b>${sets}</b><span>working sets</span></div><div class="kpi"><b class="acc">${prs}</b><span>records</span></div></div>
    ${s.note ? `<p class="sess-note">${h(s.note)}</p>` : ''}
    ${s.exercises.map(ex => `<div class="csmall"><div class="row between"><b>${h(ex.name)}</b>${ex.ss ? '<span class="badge b-muted">Superset</span>' : ''}</div>${ex.note ? `<div class="muted small">${h(ex.note)}</div>` : ''}
      ${ex.sets.map((x, i) => `<div class="li small"><span class="muted">${setName(ex.sets, i)}</span><span class="mono">${fmtSet(x)}${x.rpe ? ' @' + x.rpe : ''} ${x.pr ? '<span class="pr-badge">PR</span>' : ''}</span></div>`).join('')}</div>`).join('')}
    <button class="btn btn-s btn-fw" data-close>Close</button>`, { cls: 'tall' });
  mo.addEventListener('click', async e => {
    const b = e.target.closest('[data-sd]'); if (!b) return;
    if (b.dataset.sd === 'share') shareSession(s);
    if (b.dataset.sd === 'edit') { closeSheet(mo); openEditSess(s); }
    if (b.dataset.sd === 'del') {
      if (!(await confirmSheet({ title: 'Delete this session?', body: `${s.focus} on ${fmtDay(sDay(s))} will be removed from your history and records.`, ok: 'Delete', danger: true }))) return;
      await dbDelete('sessions', s.id); await reloadSess();
      closeSheet(mo); toast('Session deleted'); RENDER[curPage]();
    }
  });
}

function openEditSess(orig) {
  const s = clone(orig);
  const mo = openSheet(`<div class="modal-title">Edit session</div><div class="ph-s">${h(s.focus)} · ${fmtDay(sDay(s))}</div>
    ${s.exercises.map((ex, ei) => `<div class="csmall"><b>${h(ex.name)}</b>
      <div class="sg sg-h"><span>Set</span><span></span><span>${unit()}</span><span>Reps</span><span></span></div>
      ${ex.sets.map((x, si) => `<div class="sg"><span class="s-lbl t-${x.type || 'N'}">${x.type && x.type !== 'N' ? x.type : ex.sets.slice(0, si + 1).filter(y => y.type !== 'W').length}</span><span></span>
        <input class="s-in mono" type="number" inputmode="decimal" step="any" value="${dispW(x.w)}" data-e="${ei}.${si}.w" aria-label="Weight">
        <input class="s-in mono" type="number" inputmode="numeric" value="${x.r}" data-e="${ei}.${si}.r" aria-label="Reps"><span></span></div>`).join('')}</div>`).join('')}
    <label class="ig"><span class="ilabel">Session note</span><textarea class="inp" id="es-note" rows="2">${h(s.note || '')}</textarea></label>
    <div class="btn-row"><button class="btn btn-s" data-close>Cancel</button><button class="btn btn-p grow" id="es-save">Save changes</button></div>`, { cls: 'tall' });
  mo.addEventListener('input', e => {
    const k = e.target.dataset.e; if (!k) return;
    const [ei, si, f] = k.split('.');
    s.exercises[ei].sets[si][f] = f === 'w' ? (toLbs(e.target.value) || 0) : (parseInt(e.target.value, 10) || 0);
  });
  mo.querySelector('#es-save').onclick = async () => {
    s.note = mo.querySelector('#es-note').value.trim();
    s.volume = sessVol(s);
    await dbPut('sessions', s); await reloadSess();
    closeSheet(mo); toast('Session updated', 'ok'); RENDER[curPage]();
  };
}

