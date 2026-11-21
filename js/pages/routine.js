// ═══════════════════════════════════════════════════
// ROUTINE EDITOR
// ═══════════════════════════════════════════════════
let rtSel = null;

function renderRoutine() {
  const c = $('p-routine');
  const days = ROUTINE.days.slice().sort((a, b) => WEEK_ORDER.indexOf(a.dow) - WEEK_ORDER.indexOf(b.dow));
  if (!days.find(d => d.id === rtSel)) rtSel = days[0] ? days[0].id : null;
  const d = dayById(rtSel);
  c.innerHTML = `<div class="ph"><div><button class="link back" data-r="back">${ic('left')}Settings</button><div class="ph-t">Routine</div><div class="ph-s">${days.length}-day split · changes save as you go</div></div></div>
    <div class="chips">${days.map(x => `<button class="chip${x.id === rtSel ? ' on' : ''}" data-r="sel" data-id="${x.id}">${DOW[x.dow].slice(0, 3)}</button>`).join('')}${days.length < 7 ? `<button class="chip" data-r="addday">${ic('plus')}Day</button>` : ''}</div>
    ${d ? dayEditorHtml(d) : emptyHtml('cal', 'No training days', 'Add a day to build your split.', `<button class="btn btn-p" data-r="addday">${ic('plus')}Add a day</button>`)}`;
}

function dayEditorHtml(d) {
  const used = ROUTINE.days.map(x => x.dow);
  return `<div class="card"><div class="grid2">
      <label class="ig"><span class="ilabel">Day</span><select class="inp" data-rf="dow">${WEEK_ORDER.map(i => `<option value="${i}"${i === d.dow ? ' selected' : ''}${used.includes(i) && i !== d.dow ? ' disabled' : ''}>${DOW[i]}</option>`).join('')}</select></label>
      <label class="ig"><span class="ilabel">Name</span><input class="inp" data-rf="focus" value="${h(d.focus)}"></label></div></div>
    <div class="clabel">Exercises · ${d.exercises.length}</div>
    <div class="card flush">${d.exercises.map((e, i) => `<div class="r-row" data-i="${i}">
      <div class="r-move"><button class="ib-xs" data-r="up" ${i === 0 ? 'disabled' : ''} aria-label="Move up">${ic('up')}</button><button class="ib-xs" data-r="down" ${i === d.exercises.length - 1 ? 'disabled' : ''} aria-label="Move down">${ic('down')}</button></div>
      <div class="grow"><div class="r-n">${h(e.name)}${exByName(e.name) && exByName(e.name).custom ? ' <span class="badge b-muted">Custom</span>' : ''}</div>
        <div class="r-f"><label><input class="inp-xs mono" data-rf="ds" type="number" inputmode="numeric" min="1" max="10" value="${e.ds}" aria-label="Sets">sets</label>
          <label><input class="inp-xs mono" data-rf="dr" type="number" inputmode="numeric" min="1" max="100" value="${e.dr}" aria-label="Reps">reps</label>
          <label><input class="inp-xs mono" data-rf="rest" type="number" inputmode="numeric" min="0" placeholder="${SET.restSec}" value="${e.rest || ''}" aria-label="Rest seconds">s rest</label></div></div>
      <button class="ib ib-g" data-r="rm" aria-label="Remove ${h(e.name)}">${ic('x')}</button></div>`).join('') || '<p class="muted small pad">No exercises yet.</p>'}</div>
    <button class="btn btn-s btn-fw" data-r="addex">${ic('plus')}Add exercise to ${DOW[d.dow]}</button>
    <button class="btn btn-g btn-fw danger-t" data-r="delday">Delete ${DOW[d.dow]}</button>`;
}

function setupRoutineEvents() {
  const root = $('p-routine');
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    const d = dayById(rtSel), row = b.closest('[data-i]'), i = row ? +row.dataset.i : -1;
    switch (b.dataset.r) {
      case 'back': showPage('settings'); return;
      case 'sel': rtSel = b.dataset.id; break;
      case 'addday': {
        const free = WEEK_ORDER.filter(x => !ROUTINE.days.some(y => y.dow === x));
        const k = await actionSheet('Add a training day', free.map(x => ({ k: String(x), label: DOW[x], icon: 'cal' })));
        if (!k) return;
        const nd = { id: 'd' + uid(), dow: +k, focus: 'New day', exercises: [] };
        ROUTINE.days.push(nd); rtSel = nd.id;
        break;
      }
      case 'delday':
        if (!(await confirmSheet({ title: `Delete ${DOW[d.dow]}?`, body: 'Past sessions stay in your history.', ok: 'Delete', danger: true }))) return;
        ROUTINE.days = ROUTINE.days.filter(x => x !== d);
        break;
      case 'addex': {
        const name = await pickExercise({ title: `Add to ${DOW[d.dow]}`, exclude: d.exercises.map(x => x.name) });
        if (!name) return;
        const m = exByName(name);
        d.exercises.push({ name, cat: m.category, ds: m.defaultSets || 3, dr: m.defaultReps || 10, rest: m.rest || null });
        break;
      }
      case 'up': case 'down': {
        const to = i + (b.dataset.r === 'up' ? -1 : 1);
        [d.exercises[i], d.exercises[to]] = [d.exercises[to], d.exercises[i]];
        break;
      }
      case 'rm': d.exercises.splice(i, 1); break;
    }
    await saveRoutine(); renderRoutine();
  });
  root.addEventListener('change', async e => {
    const f = e.target.dataset.rf; if (!f) return;
    const d = dayById(rtSel), row = e.target.closest('[data-i]');
    if (f === 'dow') { d.dow = +e.target.value; renderRoutine(); }
    else if (f === 'focus') d.focus = e.target.value.trim() || DOW[d.dow];
    else {
      const ex = d.exercises[+row.dataset.i], n = parseInt(e.target.value, 10);
      ex[f] = f === 'rest' ? (n > 0 ? n : null) : Math.max(1, n || 1);
    }
    await saveRoutine();
  });
}

