// ═══════════════════════════════════════════════════
// SHEETS — in-app modals, confirms and menus
// ═══════════════════════════════════════════════════
function openSheet(html, { cls = '', onClose } = {}) {
  const mo = document.createElement('div');
  mo.className = 'mo';
  mo.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true"><div class="modal-handle"></div>${html}</div>`;
  mo.addEventListener('click', e => { if (e.target === mo || e.target.closest('[data-close]')) closeSheet(mo); });
  mo._onClose = onClose;
  document.body.appendChild(mo);
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => mo.classList.add('open'));
  return mo;
}

function closeSheet(mo) {
  if (!mo || mo._closed) return;
  mo._closed = true;
  mo.classList.remove('open');
  setTimeout(() => { mo.remove(); if (!document.querySelector('.mo')) document.body.classList.remove('modal-open'); }, 200);
  if (mo._onClose) mo._onClose();
}

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = [...document.querySelectorAll('.mo')].filter(m => !m._closed);
  if (open.length) closeSheet(open[open.length - 1]);
});

function confirmSheet({ title, body = '', ok = 'Confirm', danger = false }) {
  return new Promise(resolve => {
    let res = false;
    const mo = openSheet(`<div class="modal-title">${h(title)}</div>${body ? `<p class="modal-p">${h(body)}</p>` : ''}<div class="btn-row"><button class="btn btn-s" data-close>Cancel</button><button class="btn ${danger ? 'btn-d' : 'btn-p'} grow" data-ok>${h(ok)}</button></div>`, { onClose: () => resolve(res) });
    mo.querySelector('[data-ok]').onclick = () => { res = true; closeSheet(mo); };
  });
}

function actionSheet(title, actions) {
  return new Promise(resolve => {
    let res = null;
    const mo = openSheet(`<div class="modal-title">${h(title)}</div><div class="acts">${actions.filter(a => !a.hide).map(a => `<button class="act${a.danger ? ' danger' : ''}" data-k="${a.k}">${ic(a.icon)}<span>${h(a.label)}</span></button>`).join('')}</div>`, { onClose: () => resolve(res) });
    mo.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { res = b.dataset.k; closeSheet(mo); });
  });
}

function wireSeg(root, onPick) {
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    root.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    onPick(b.dataset.v);
  });
}

