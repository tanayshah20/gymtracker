// ═══════════════════════════════════════════════════
// BACKUP + IMPORT/EXPORT — JSON backup, CSV export and import
// ═══════════════════════════════════════════════════
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function exportJSON() {
  const data = { app: 'GymTracker', version: 2, exported: new Date().toISOString(), settings: SET, routine: ROUTINE, exercises: await dbGetAll('exercises'), sessions: await dbGetAll('sessions') };
  download(`gymtracker-backup-${localISO()}.json`, JSON.stringify(data), 'application/json');
  toast('Backup downloaded', 'ok');
}

async function importJSON(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch(e) { data = null; }
  if (!data || !Array.isArray(data.sessions)) { toast("That file isn't a GymTracker backup", 'fail'); return; }
  const have = new Set(SESS.map(s => s.date));
  const add = data.sessions.filter(s => s && s.date && Array.isArray(s.exercises) && !have.has(s.date)).map(({ id, ...s }) => ({ ...s, localDate: sDay(s) }));
  const ok = await confirmSheet({ title: 'Restore this backup?', body: `Adds ${add.length} session${add.length === 1 ? '' : 's'} (${data.sessions.length - add.length} you already have are skipped). Your routine, settings and exercise library are replaced with the backup's.`, ok: 'Restore' });
  if (!ok) return;
  await dbBulk('sessions', add, 'add');
  if (Array.isArray(data.exercises) && data.exercises.length) { await dbClear('exercises'); await dbBulk('exercises', data.exercises.map(({ id, ...e }) => e), 'add'); }
  if (data.routine && Array.isArray(data.routine.days)) { ROUTINE = data.routine; await saveRoutine(); }
  if (data.settings) { SET = { ...SET, ...data.settings }; await saveSettings(); }
  await reloadEx(); await reloadSess();
  toast(`Restored · ${add.length} new session${add.length === 1 ? '' : 's'}`, 'ok'); renderSettings();
}

const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

async function exportCSV() {
  if (!SESS.length) { toast('No sessions to export yet', 'fail'); return; }
  let csv = 'Date,Day,Focus,Duration(min),Volume(lbs),Exercise,Category,Set,Weight(lbs),Reps,Type,RPE\n';
  SESS.forEach(s => {
    const dur = Math.round((s.duration || 0) / 60000), vol = sessVol(s);
    s.exercises.forEach(ex => ex.sets.forEach((x, i) => {
      csv += [sDay(s), s.day, s.focus, dur, vol, ex.name, ex.category, i + 1, x.w, x.r, x.type || 'N', x.rpe || ''].map(csvCell).join(',') + '\n';
    }));
  });
  download(`gymtracker-${localISO()}.csv`, csv, 'text/csv');
  toast('CSV exported', 'ok');
}

// Handles quoted fields, escaped quotes and Windows line endings
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); rows.push(row); row = []; cur = '';
    } else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.length > 1);
}

async function importCSV(file) {
  const rows = parseCSV(await file.text()).slice(1);
  const have = new Set(SESS.map(s => sDay(s) + '|' + s.day));
  const sess = {};
  let skipped = 0;
  rows.forEach(cols => {
    if (cols.length < 10) return;
    const [date, day, focus, dur, , exName, cat, , weight, reps, type, rpe] = cols.map(c => c.trim());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const key = date + '|' + day;
    if (have.has(key)) { skipped++; return; }
    if (!sess[key]) {
      const at = parseDay(date); at.setHours(12);
      sess[key] = { v: 2, date: at.toISOString(), localDate: date, day, focus, duration: (parseInt(dur, 10) || 0) * 60000, note: '', exercises: [] };
    }
    let ex = sess[key].exercises.find(e => e.name === exName);
    if (!ex) { ex = { name: exName, category: cat || 'Other', sets: [] }; sess[key].exercises.push(ex); }
    ex.sets.push({ w: parseFloat(weight) || 0, r: parseInt(reps, 10) || 0, done: true, type: type || 'N', rpe: parseFloat(rpe) || undefined });
  });
  const list = Object.values(sess);
  list.forEach(s => { s.volume = sessVol(s); });
  await dbBulk('sessions', list, 'add');
  await reloadSess();
  toast(`Imported ${list.length} session${list.length === 1 ? '' : 's'}${skipped ? ' · skipped ones you already have' : ''}`, 'ok');
}

