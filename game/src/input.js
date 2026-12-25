// Keyboard, mouse and touch input, gathered into one intent the player controller reads.

export function createInput(canvas, touchRoot) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, wheel: 0 };
  const stick = { x: 0, y: 0, active: false };

  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', () => { mouse.clicked = true; });
  canvas.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });

  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (coarse && touchRoot) touchRoot.hidden = false;
  const stickEl = document.getElementById('stick');
  const knob = document.getElementById('knob');
  if (stickEl) {
    const move = (t) => {
      const r = stickEl.getBoundingClientRect();
      let dx = (t.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let dy = (t.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      stick.x = dx; stick.y = dy; stick.active = true;
      knob.style.transform = 'translate(' + dx * 34 + 'px,' + dy * 34 + 'px)';
    };
    stickEl.addEventListener('touchstart', (e) => { move(e.touches[0]); e.preventDefault(); }, { passive: false });
    stickEl.addEventListener('touchmove', (e) => { move(e.touches[0]); e.preventDefault(); }, { passive: false });
    const end = () => { stick.x = 0; stick.y = 0; stick.active = false; knob.style.transform = ''; };
    stickEl.addEventListener('touchend', end);
    stickEl.addEventListener('touchcancel', end);
  }
  const tap = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('touchstart', (e) => { pressed.add(key); e.preventDefault(); }, { passive: false });
  };
  tap('t-act', 'e'); tap('t-mount', 'f'); tap('t-map', 'm');

  return {
    keys, mouse, stick,
    down(k) { return keys.has(k); },
    consume(k) { const had = pressed.has(k); pressed.delete(k); return had; },
    endFrame() { pressed.clear(); mouse.clicked = false; mouse.wheel = 0; },
    axis() {
      let x = 0, y = 0;
      if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('d') || keys.has('ArrowRight')) x += 1;
      if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('s') || keys.has('ArrowDown')) y += 1;
      if (stick.active) { x = stick.x; y = stick.y; }
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      return { x, y, sprint: keys.has('Shift') };
    },
  };
}
