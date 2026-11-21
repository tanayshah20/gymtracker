// ═══════════════════════════════════════════════════
// DEFAULT SCHEDULE (seeds the routine on first run)
// ═══════════════════════════════════════════════════
const SCHED = {
  Monday:    { focus:'Chest + Core',      exercises:[{name:'Chest Fly',ds:3,dr:10,cat:'Chest'},{name:'Chest Press Machine',ds:3,dr:10,cat:'Chest'},{name:'Incline Chest Press Machine',ds:3,dr:10,cat:'Chest'},{name:'Decline Chest Bench Press',ds:3,dr:10,cat:'Chest'},{name:'Hanging Knee Raises',ds:3,dr:10,cat:'Core'},{name:'Sit-ups / Crunches',ds:3,dr:10,cat:'Core'}] },
  Tuesday:   { focus:'Back + Legs Pt.1',  exercises:[{name:'Lat Pulldown Machine',ds:3,dr:10,cat:'Back'},{name:'Cable Row Machine',ds:3,dr:10,cat:'Back'},{name:'Lat Pulldown (1 hand per side)',ds:3,dr:10,cat:'Back'},{name:'Back Pull Machine',ds:3,dr:10,cat:'Back'},{name:'Hamstring Curl',ds:3,dr:10,cat:'Legs'},{name:'Glute Compression Machine',ds:3,dr:10,cat:'Legs'}] },
  Wednesday: { focus:'Shoulders + Core',  exercises:[{name:'Rear Delt Fly',ds:3,dr:10,cat:'Shoulders'},{name:'Shoulder Press',ds:3,dr:10,cat:'Shoulders'},{name:'Lateral Raises',ds:3,dr:10,cat:'Shoulders'},{name:'Hanging Knee Raises',ds:3,dr:10,cat:'Core'},{name:'Sit-ups / Crunches',ds:3,dr:10,cat:'Core'}] },
  Thursday:  { focus:'Arms',              exercises:[{name:'Hammer Curls',ds:3,dr:10,cat:'Arms'},{name:'Bicep Curl — Cable Straight Bar',ds:3,dr:10,cat:'Arms'},{name:'Bicep Curl — Dumbbell (1 hand)',ds:3,dr:10,cat:'Arms'},{name:'Tricep Cable — Rope',ds:3,dr:10,cat:'Arms'},{name:'Tricep Cable — Straight Bar',ds:3,dr:10,cat:'Arms'},{name:'Tricep Cable — Triangle Bar',ds:3,dr:10,cat:'Arms'}] },
  Friday:    { focus:'Legs Pt.2 + Core',  exercises:[{name:'Hip Abductor Machine',ds:3,dr:10,cat:'Legs'},{name:'Hip Adductor Machine',ds:3,dr:10,cat:'Legs'},{name:'Leg Extension',ds:3,dr:10,cat:'Legs'},{name:'Leg Press',ds:3,dr:10,cat:'Legs'},{name:'Lunges',ds:3,dr:10,cat:'Legs'},{name:'Calf Raises',ds:3,dr:15,cat:'Legs'},{name:'Hanging Knee Raises',ds:3,dr:10,cat:'Core'},{name:'Sit-ups / Crunches',ds:3,dr:10,cat:'Core'}] }
};
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday'];
const DOW = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const WEEK_ORDER = [1,2,3,4,5,6,0];
const CATS = ['Chest','Back','Shoulders','Arms','Legs','Core','Cardio','Other'];
const EQUIP = ['Machine','Cable','Dumbbell','Barbell','Bodyweight','Kettlebell','Resistance Band','Other'];
const CAT_VAR = { Chest:'--m-chest', Back:'--m-back', Shoulders:'--m-sh', Arms:'--m-arms', Legs:'--m-legs', Core:'--m-core' };
const catVar = c => CAT_VAR[c] || '--muted';

// Equipment and primary muscle for schedule exercises that aren't in EXERCISE_DB
function guessMeta(name, cat) {
  const n = name.toLowerCase();
  const equipment = /cable/.test(n) ? 'Cable'
    : /machine|pulldown|leg press|leg extension|hamstring curl|abductor|adductor|fly|pec deck/.test(n) ? 'Machine'
    : /dumbbell|hammer|lateral/.test(n) ? 'Dumbbell'
    : /barbell|bench press/.test(n) ? 'Barbell'
    : /hanging|sit-up|crunch|lunge|push-up|pull-up|plank/.test(n) ? 'Bodyweight' : 'Other';
  const primary = { Chest:'Chest', Shoulders:'Shoulders', Core:'Abdominals' }[cat]
    || (cat === 'Back' ? (/row|back pull/.test(n) ? 'Middle Back' : 'Lats')
    : cat === 'Arms' ? (/tricep/.test(n) ? 'Triceps' : 'Biceps')
    : cat === 'Legs' ? (/hamstring/.test(n) ? 'Hamstrings' : /glute/.test(n) ? 'Glutes' : /calf/.test(n) ? 'Calves' : /abductor/.test(n) ? 'Abductors' : /adductor/.test(n) ? 'Adductors' : 'Quadriceps')
    : 'Other');
  return { equipment, primary };
}

function builtinDefaults(name) {
  const src = typeof EXERCISE_DB !== 'undefined' ? EXERCISE_DB.find(e => e.name === name) : null;
  for (const day of Object.values(SCHED)) {
    const e = day.exercises.find(x => x.name === name);
    if (e) return { category: e.cat, defaultSets: e.ds, defaultReps: e.dr, ...(src ? { equipment: src.equipment, primary: src.primary } : guessMeta(name, e.cat)) };
  }
  if (src) return { category: src.category, equipment: src.equipment, primary: src.primary, defaultSets: src.defaultSets || 3, defaultReps: src.defaultReps || 10 };
  return null;
}

async function seedExercises() {
  const all = await dbGetAll('exercises');
  if (all.length > 0) {
    // Databases seeded before v2 dropped equipment/primary — fill them in.
    // Built-ins that the old edit form flipped to custom:true become built-in again.
    const fix = all.filter(e => !e.equipment).map(e => {
      const d = builtinDefaults(e.name);
      if (e.custom && !d) return { ...e, ...guessMeta(e.name, e.category) };
      return { ...e, ...(d ? { equipment: d.equipment, primary: d.primary } : guessMeta(e.name, e.category)), custom: false, ...(e.custom ? { edited: true } : {}) };
    });
    await dbBulk('exercises', fix);
    return;
  }
  const seen = new Set(), rows = [];
  for (const day of Object.values(SCHED)) {
    for (const e of day.exercises) {
      if (seen.has(e.name)) continue;
      seen.add(e.name);
      rows.push({ name: e.name, custom: false, ...builtinDefaults(e.name) });
    }
  }
  if (typeof EXERCISE_DB !== 'undefined') {
    for (const ex of EXERCISE_DB) {
      if (seen.has(ex.name)) continue;
      seen.add(ex.name);
      rows.push({ name: ex.name, category: ex.category, equipment: ex.equipment, primary: ex.primary, defaultSets: ex.defaultSets || 3, defaultReps: ex.defaultReps || 10, custom: false });
    }
  }
  await dbBulk('exercises', rows, 'add');
}

