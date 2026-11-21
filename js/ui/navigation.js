// ═══════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════
let curPage = 'today';
const RENDER = {};

function showPage(id) {
  curPage = id;
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'p-' + id));
  const navId = id === 'log' ? 'today' : id === 'routine' ? 'settings' : id;
  document.querySelectorAll('.nb').forEach(b => b.classList.toggle('on', b.dataset.page === navId));
  document.body.classList.toggle('wo-view', id === 'log' && !!WO);
  RENDER[id]();
  renderDock();
  window.scrollTo(0, 0);
}

function emptyHtml(icon, title, text, cta = '') {
  return `<div class="empty">${ic(icon)}<h3>${h(title)}</h3><p>${h(text)}</p>${cta}</div>`;
}

