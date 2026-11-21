// ═══════════════════════════════════════════════════
// LIBRARY + EXERCISE PICKER
// ═══════════════════════════════════════════════════
const libF = { q: '', eq: '', mu: '', limit: 60 };

function recentNames() {
  const out = [];
  for (const s of SESS) for (const e of s.exercises) if (!out.includes(e.name)) { out.push(e.name); if (out.length >= 8) return out; }
  return out;
}

function libFiltersHtml(f) {
  const muscles = [...new Set(EXS.map(e => e.primary).filter(Boolean))].sort();
  const chip = (v, label, cur) => `<button class="chip${cur === v ? ' on' : ''}" data-v="${h(v)}">${h(label)}</button>`;
  return `<div class="search-wrap">${ic('search')}<input class="search-inp" data-lf="q" type="search" value="${h(f.q)}" placeholder="Search ${EXS.length} exercises" aria-label="Search exercises"></div>
    <div class="chips" data-lf="eq">${chip('', 'All equipment', f.eq)}${EQUIP.map(x => chip(x, x, f.eq)).join('')}</div>
    <div class="chips" data-lf="mu">${chip('', 'All muscles', f.mu)}${muscles.map(x => chip(x, x, f.mu)).join('')}</div>`;
}

function wireLibFilters(root, f, draw) {
  root.querySelector('[data-lf="q"]').addEventListener('input', e => { f.q = e.target.value.trim().toLowerCase(); f.limit = 60; draw(); });
  root.querySelectorAll('.chips[data-lf]').forEach(row => row.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    row.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === c));
    f[row.dataset.lf] = c.dataset.v; f.limit = 60; draw();
  }));
}

function libItemHtml(e) {
  const meta = [e.equipment, e.primary || e.category].filter(Boolean).join(' · ') + (e.custom ? ' · Custom' : e.edited ? ' · Edited' : '');
  return `<div class="lib-it" data-name="${h(e.name)}" role="button" tabindex="0"><div class="grow"><div class="lib-n">${h(e.name)}</div><div class="lib-m">${h(meta)}</div></div>
    <button class="ib ib-g star${e.fav ? ' on' : ''}" data-star="${h(e.name)}" aria-label="${e.fav ? 'Remove from favorites' : 'Add to favorites'}">${ic('star')}</button></div>`;
}

function libListHtml(f, exclude = []) {
  const ok = e => !exclude.includes(e.name) && (!f.eq || (e.equipment || 'Other') === f.eq) && (!f.mu || e.primary === f.mu) && (!f.q || e.name.toLowerCase().includes(f.q));
  const filtered = !!(f.q || f.eq || f.mu);
  let out = '';
  if (!filtered) {
    const favs = EXS.filter(e => e.fav && ok(e));
    const rec = recentNames().map(exByName).filter(e => e && !e.fav && ok(e));
    if (favs.length) out += `<div class="clabel lib-sec">Favorites</div>${favs.map(libItemHtml).join('')}`;
    if (rec.length) out += `<div class="clabel lib-sec">Recently used</div>${rec.map(libItemHtml).join('')}`;
  }
  const all = EXS.filter(ok);
  out += `<div class="clabel lib-sec">${filtered ? 'Matches' : 'All exercises'} · ${all.length}</div>${all.slice(0, f.limit).map(libItemHtml).join('')}`;
  if (all.length > f.limit) out += `<button class="btn btn-s btn-fw more" data-more>Show ${Math.min(100, all.length - f.limit)} more</button>`;
  if (!all.length) out += `<div class="empty small"><h3>No matches</h3><p>Try another name or clear the filters.</p></div>`;
  return out;
}

async function toggleFav(name) {
  const e = exByName(name); if (!e) return;
  e.fav = !e.fav;
  await dbPut('exercises', e);
}

function pickExercise({ title = 'Choose exercise', exclude = [] } = {}) {
  return new Promise(resolve => {
    let res = null;
    const f = { q: '', eq: '', mu: '', limit: 60 };
    const mo = openSheet(`<div class="modal-title">${h(title)}</div>${libFiltersHtml(f)}<div class="pk-list"></div>`, { cls: 'tall', onClose: () => resolve(res) });
    const list = mo.querySelector('.pk-list');
    const draw = () => { list.innerHTML = libListHtml(f, exclude); };
    wireLibFilters(mo, f, draw); draw();
    list.addEventListener('click', async e => {
      if (e.target.closest('[data-more]')) { f.limit += 100; draw(); return; }
      const star = e.target.closest('[data-star]');
      if (star) { await toggleFav(star.dataset.star); draw(); return; }
      const it = e.target.closest('[data-name]');
      if (it) { res = it.dataset.name; closeSheet(mo); }
    });
    list.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('.lib-it')) { res = e.target.dataset.name; closeSheet(mo); }
    });
  });
}

function renderLibrary() {
  const c = $('p-library');
  c.innerHTML = `<div class="ph"><div><div class="ph-t">Library</div><div class="ph-s">${EXS.length} exercises</div></div><button class="btn btn-s btn-sm" data-lib="new">${ic('plus')}New</button></div>
    ${libFiltersHtml(libF)}<div id="lib-list"></div>`;
  const draw = () => { $('lib-list').innerHTML = libListHtml(libF); };
  wireLibFilters(c, libF, draw); draw();
}

function setupLibraryEvents() {
  $('p-library').addEventListener('click', async e => {
    if (e.target.closest('[data-lib="new"]')) { editExercise(null); return; }
    if (e.target.closest('[data-more]')) { libF.limit += 100; $('lib-list').innerHTML = libListHtml(libF); return; }
    const star = e.target.closest('[data-star]');
    if (star) { await toggleFav(star.dataset.star); $('lib-list').innerHTML = libListHtml(libF); return; }
    const it = e.target.closest('[data-name]');
    if (it) editExercise(it.dataset.name);
  });
  $('p-library').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('.lib-it')) editExercise(e.target.dataset.name);
  });
}

function editExercise(name) {
  const e = name ? exByName(name) : null, builtin = e && !e.custom;
  const muscles = [...new Set(EXS.map(x => x.primary).filter(Boolean).concat(e && e.primary ? [e.primary] : []))].sort();
  const cats = CATS.concat(e && !CATS.includes(e.category) ? [e.category] : []);
  const opt = (list, cur) => list.map(x => `<option${x === cur ? ' selected' : ''}>${h(x)}</option>`).join('');
  const mo = openSheet(`<div class="modal-title">${e ? 'Edit exercise' : 'New exercise'}</div>
    <label class="ig"><span class="ilabel">Name</span><input class="inp" id="xe-n" value="${h(e ? e.name : '')}" placeholder="e.g. Incline Dumbbell Press" ${builtin ? 'disabled' : ''}></label>
    <div class="grid2">
      <label class="ig"><span class="ilabel">Category</span><select class="inp" id="xe-c">${opt(cats, e ? e.category : 'Chest')}</select></label>
      <label class="ig"><span class="ilabel">Equipment</span><select class="inp" id="xe-q">${opt(EQUIP, e ? e.equipment || 'Other' : 'Machine')}</select></label>
    </div>
    <label class="ig"><span class="ilabel">Primary muscle</span><select class="inp" id="xe-p">${opt(muscles, e ? e.primary : 'Chest')}</select></label>
    <div class="grid3">
      <label class="ig"><span class="ilabel">Sets</span><input class="inp mono" id="xe-s" type="number" inputmode="numeric" min="1" max="10" value="${e ? e.defaultSets : 3}"></label>
      <label class="ig"><span class="ilabel">Reps</span><input class="inp mono" id="xe-r" type="number" inputmode="numeric" min="1" max="100" value="${e ? e.defaultReps : 10}"></label>
      <label class="ig"><span class="ilabel">Rest (s)</span><input class="inp mono" id="xe-rest" type="number" inputmode="numeric" min="0" placeholder="${SET.restSec}" value="${e && e.rest ? e.rest : ''}"></label>
    </div>
    ${builtin ? '<p class="muted small">Built-in exercise. The name stays fixed so your history keeps matching.</p>' : ''}
    <div class="btn-row">${e && e.custom ? '<button class="btn btn-s danger-t" data-x="del">Delete</button>' : ''}${builtin && e.edited ? '<button class="btn btn-s" data-x="reset">Reset</button>' : ''}<button class="btn btn-p grow" data-x="save">Save</button></div>`);
  const val = id => mo.querySelector(id).value;
  mo.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-x]'); if (!b) return;
    if (b.dataset.x === 'save') {
      const n = (builtin ? e.name : val('#xe-n')).trim();
      if (!n) { toast('Give the exercise a name', 'fail'); return; }
      if ((!e || n !== e.name) && exByName(n)) { toast(`"${n}" already exists`, 'fail'); return; }
      const row = { ...(e || { custom: true }), name: n, category: val('#xe-c'), equipment: val('#xe-q'), primary: val('#xe-p'),
        defaultSets: parseInt(val('#xe-s'), 10) || 3, defaultReps: parseInt(val('#xe-r'), 10) || 10, rest: parseInt(val('#xe-rest'), 10) || null };
      if (builtin) row.edited = true;
      if (e) {
        await dbPut('exercises', row);
        if (n !== e.name) await renameEverywhere(e.name, n);
      } else await dbAdd('exercises', row);
      await reloadEx(); closeSheet(mo); toast(e ? 'Exercise updated' : 'Exercise added', 'ok'); RENDER[curPage]();
    }
    if (b.dataset.x === 'reset') {
      const d = builtinDefaults(e.name); if (!d) return;
      const { edited, rest, ...keep } = e;
      await dbPut('exercises', { ...keep, ...d }); await reloadEx();
      closeSheet(mo); toast('Reset to the original', 'ok'); RENDER[curPage]();
    }
    if (b.dataset.x === 'del') {
      if (!(await confirmSheet({ title: `Delete ${e.name}?`, body: 'Past sessions keep their sets. It is also removed from your routine.', ok: 'Delete', danger: true }))) return;
      await dbDelete('exercises', e.id);
      ROUTINE.days.forEach(d => { d.exercises = d.exercises.filter(x => x.name !== e.name); });
      await saveRoutine(); await reloadEx();
      closeSheet(mo); toast('Exercise deleted'); RENDER[curPage]();
    }
  });
}

// Renaming a custom exercise keeps its history and routine slots attached
async function renameEverywhere(from, to) {
  const changed = SESS.filter(s => s.exercises.some(e => e.name === from)).map(s => ({ ...s, exercises: s.exercises.map(e => e.name === from ? { ...e, name: to } : e) }));
  await dbBulk('sessions', changed);
  ROUTINE.days.forEach(d => d.exercises.forEach(x => { if (x.name === from) x.name = to; }));
  await saveRoutine(); await reloadSess();
}

