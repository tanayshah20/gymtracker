// ═══════════════════════════════════════════════════
// TOOLS — plate calculator, 1RM calculator
// ═══════════════════════════════════════════════════
function plateCalc(initLbs, onUse) {
  const kg = isKg();
  const PLATES = kg ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5];
  const COLORS = ['--m-back', '--m-core', '--m-legs', '--m-arms', '--txt', '--m-chest', '--muted'];
  const bars = kg ? [20, 15, 0] : [45, 35, 0];
  let bar = bars[0];
  const step = kg ? 2.5 : 5;
  const mo = openSheet(`<div class="modal-title">Plate calculator</div>
    <div class="plate-in"><button class="btn btn-s" data-pc="-" aria-label="Less">−</button><input class="inp mono" id="pc-w" type="number" inputmode="decimal" step="any" min="0" value="${initLbs > 0 ? dispW(initLbs) : (kg ? 60 : 135)}" aria-label="Total weight in ${unit()}"><button class="btn btn-s" data-pc="+" aria-label="More">+</button></div>
    <div class="seg" id="pc-bar">${bars.map((b, i) => `<button aria-pressed="${i === 0}" data-v="${b}">${b ? `${b} ${unit()} bar` : 'No bar'}</button>`).join('')}</div>
    <svg viewBox="0 0 280 110" class="plate-svg" role="img" aria-label="Plates on one side of the bar"></svg>
    <div class="plate-out"></div>
    ${onUse ? '<button class="btn btn-p btn-fw" data-pc="use">Use this weight</button>' : '<button class="btn btn-s btn-fw" data-close>Close</button>'}`);
  const inp = mo.querySelector('#pc-w');
  const draw = () => {
    const total = parseFloat(inp.value) || 0;
    let side = (total - bar) / 2;
    const svg = mo.querySelector('.plate-svg'), out = mo.querySelector('.plate-out');
    if (side < 0) { svg.innerHTML = ''; out.textContent = `Less than the ${bar} ${unit()} bar`; return; }
    const used = [];
    PLATES.forEach((p, i) => { while (side >= p - 1e-9) { used.push(i); side -= p; } });
    let g = `<rect x="6" y="51" width="58" height="8" rx="2" style="fill:var(--faint)"/><rect x="64" y="40" width="8" height="30" rx="2" style="fill:var(--muted)"/><rect x="72" y="51" width="204" height="8" rx="2" style="fill:var(--faint)"/>`;
    let x = 76;
    used.forEach(i => { const ht = 84 - i * 9, wd = 13 - i; if (x + wd > 270) return; g += `<rect x="${x}" y="${55 - ht / 2}" width="${wd}" height="${ht}" rx="3" style="fill:var(${COLORS[i]})"/>`; x += wd + 2; });
    if (used.length) g += `<rect x="${x + 2}" y="45" width="10" height="20" rx="2" style="fill:var(--muted)"/>`;
    svg.innerHTML = g;
    const counts = {};
    used.forEach(i => { counts[PLATES[i]] = (counts[PLATES[i]] || 0) + 1; });
    const desc = Object.entries(counts).sort((a, b) => b[0] - a[0]).map(([w, n]) => n > 1 ? `${n}×${w}` : w).join(' + ');
    out.innerHTML = (used.length ? `Each side: <b>${desc}</b>` : 'Just the bar') + (side > 1e-9 ? ` · ${round1(side * 2)} ${unit()} short` : '');
  };
  inp.addEventListener('input', draw);
  wireSeg(mo.querySelector('#pc-bar'), v => { bar = +v; draw(); });
  mo.addEventListener('click', e => {
    const b = e.target.closest('[data-pc]'); if (!b) return;
    if (b.dataset.pc === '-' || b.dataset.pc === '+') { inp.value = Math.max(0, (parseFloat(inp.value) || 0) + (b.dataset.pc === '+' ? step : -step)); draw(); }
    if (b.dataset.pc === 'use') { onUse(toLbs(inp.value) || 0); closeSheet(mo); }
  });
  draw();
}

function oneRmCalc() {
  const mo = openSheet(`<div class="modal-title">1RM calculator</div>
    <div class="grid2"><label class="ig"><span class="ilabel">Weight (${unit()})</span><input class="inp mono" id="rm-w" type="number" inputmode="decimal" step="any" placeholder="${isKg() ? 80 : 185}"></label>
    <label class="ig"><span class="ilabel">Reps</span><input class="inp mono" id="rm-r" type="number" inputmode="numeric" min="1" max="30" placeholder="8"></label></div>
    <div id="rm-res" hidden><div class="clabel">Estimated 1RM</div><div class="hero-t acc mono" id="rm-val"></div>
      <table class="rmt"><thead><tr><th>%</th><th>Weight (${unit()})</th><th>~Reps</th></tr></thead><tbody id="rm-tbody"></tbody></table></div>
    <button class="btn btn-s btn-fw" data-close>Close</button>`);
  const calc = () => {
    const w = parseFloat(mo.querySelector('#rm-w').value), r = parseInt(mo.querySelector('#rm-r').value, 10);
    mo.querySelector('#rm-res').hidden = !(w > 0 && r > 0);
    if (!(w > 0 && r > 0)) return;
    const orm = e1rm(w, r);
    mo.querySelector('#rm-val').textContent = `${round1(orm)} ${unit()}`;
    const pcts = [100, 95, 90, 85, 80, 75, 70, 65, 60], reps = [1, 2, 3, 4, 6, 8, 10, 12, 15], inPct = w / orm * 100;
    mo.querySelector('#rm-tbody').innerHTML = pcts.map((p, i) => `<tr class="${Math.abs(p - inPct) < 2.5 ? 'hl' : ''}"><td>${p}%</td><td>${round1(orm * p / 100)}</td><td>~${reps[i]}</td></tr>`).join('');
  };
  mo.addEventListener('input', calc);
}

