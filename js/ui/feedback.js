// ═══════════════════════════════════════════════════
// FEEDBACK — toast, haptics, sound
// ═══════════════════════════════════════════════════
let _tt;
function toast(msg, type = '', action) {
  const t = $('toast');
  t.innerHTML = `<span>${h(msg)}</span>` + (action ? `<button class="toast-act">${h(action.label)}</button>` : '');
  t.className = 'toast ' + type + ' show';
  if (action) t.querySelector('.toast-act').onclick = () => { t.classList.remove('show'); action.fn(); };
  clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('show'), action ? 5000 : 2600);
}

const haptic = p => { try { navigator.vibrate && navigator.vibrate(p); } catch(e) {} };
let _ac = null;
function unlockAudio() {
  try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); _ac.resume(); } catch(e) {}
}
function beep() {
  if (!_ac) return;
  try {
    [0, 0.22].forEach(t => {
      const o = _ac.createOscillator(), g = _ac.createGain(), at = _ac.currentTime + t;
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.18, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
      o.connect(g).connect(_ac.destination); o.start(at); o.stop(at + 0.2);
    });
  } catch(e) {}
}

