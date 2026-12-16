// Effets visuels (feux d'artifice, confettis) et bruitages synthétisés (aucun fichier audio).

let cv;
let ctx;
let parts = [];
let running = false;
let dpr = 1;

function setup() {
  if (cv) return;
  cv = document.getElementById('fx');
  ctx = cv.getContext('2d');
  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
  };
  resize();
  addEventListener('resize', resize);
}

function loop() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.vx *= p.drag;
    p.vy = p.vy * p.drag + p.g;
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.rocket && p.vy >= -1) {
      p.life = 0;
      burst(p.x, p.y, p.color);
      continue;
    }
    const a = Math.min(1, p.life / 25);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.conf) {
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)));
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(loop);
  else {
    running = false;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
}

function start() {
  if (!running) {
    running = true;
    requestAnimationFrame(loop);
  }
}

const COLORS = ['#FFD166', '#EF476F', '#06D6A0', '#4CC9F0', '#F78C6B', '#C77DFF', '#FFFFFF'];
const rnd = (a, b) => a + Math.random() * (b - a);

function burst(x, y, color) {
  const n = 70;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283;
    const s = rnd(1.5, 5.5);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0.06, drag: 0.975, r: rnd(1.4, 2.6), life: rnd(50, 85), color: Math.random() < 0.8 ? color : '#fff' });
  }
  sfx.pop(0.5);
}

const VIOLETS = ['#9B4DCA', '#C77DFF', '#E0AAFF', '#7B2CBF', '#FFD166'];

export function fireworks(count = 6, violet = false) {
  setup();
  const pal = violet ? VIOLETS : COLORS;
  for (let k = 0; k < count; k++) {
    setTimeout(() => {
      parts.push({ rocket: true, x: rnd(innerWidth * 0.15, innerWidth * 0.85), y: innerHeight, vx: rnd(-1, 1), vy: -rnd(9, 12.5), g: 0.16, drag: 1, r: 2.5, life: 200, color: pal[k % pal.length] });
      start();
    }, k * (violet ? 220 : 320));
  }
}

export function confetti(count = 140) {
  setup();
  for (let i = 0; i < count; i++) {
    parts.push({ conf: true, x: rnd(0, innerWidth), y: rnd(-innerHeight * 0.5, -10), vx: rnd(-1.5, 1.5), vy: rnd(1.5, 4), g: 0.04, drag: 0.99, w: rnd(6, 10), h: rnd(8, 14), rot: rnd(0, 6), vr: rnd(-0.2, 0.2), life: rnd(140, 220), color: COLORS[i % COLORS.length] });
  }
  start();
}

// ---------- Sons ----------
let ac = null;
let enabled = true;
export function setSound(on) { enabled = on; }
function audio() {
  if (!enabled) return null;
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch { return null; }
  return ac;
}

function tone(freq, t0, dur, { type = 'triangle', vol = 0.18, slideTo, vibrato, filter } = {}) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  const t = a.currentTime + t0;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  if (vibrato) {
    const l = a.createOscillator();
    const lg = a.createGain();
    l.frequency.value = 6;
    lg.gain.value = vibrato;
    l.connect(lg).connect(o.frequency);
    l.start(t);
    l.stop(t + dur);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o.connect(g);
  if (filter) {
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filter;
    node = g.connect(f);
    f.connect(a.destination);
  } else g.connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// Grondement de tonnerre : bruit blanc filtré dans les graves.
function thunder() {
  const a = audio();
  if (!a) return;
  const len = a.sampleRate * 2.2;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 220;
  const g = a.createGain();
  g.gain.value = 0.9;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

// Coup catastrophique : l'écran plonge dans le noir avec un éclair.
export function darkness() {
  let el = document.getElementById('darkFx');
  if (!el) {
    el = document.createElement('div');
    el.id = 'darkFx';
    document.body.appendChild(el);
  }
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
}

export const sfx = {
  thunder,
  catastrophe() {
    thunder();
    [[196, 0.5], [185, 0.5], [175, 0.5], [147, 1.6]].reduce((t, [f, d], i) => {
      tone(f, t, d, { type: 'sawtooth', vol: 0.12, filter: 700, vibrato: i === 3 ? 7 : 0, slideTo: i === 3 ? 110 : undefined });
      return t + d - 0.05;
    }, 0.35);
  },
  unlock() { audio(); },
  fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.18, { type: 'square', vol: 0.08 }));
    tone(1047, 0.46, 0.6, { type: 'square', vol: 0.09, vibrato: 8 });
    tone(784, 0.46, 0.6, { type: 'triangle', vol: 0.1 });
  },
  trombone() {
    const n = [[392, 0, 0.38], [370, 0.4, 0.38], [349, 0.8, 0.38], [330, 1.2, 1.1]];
    n.forEach(([f, t, d], i) => tone(f, t, d, { type: 'sawtooth', vol: 0.13, filter: 1100, vibrato: i === 3 ? 9 : 0, slideTo: i === 3 ? 300 : undefined }));
  },
  hmm() { tone(220, 0, 0.35, { type: 'sine', vol: 0.2, slideTo: 330 }); },
  oups() { tone(500, 0, 0.25, { type: 'triangle', vol: 0.15, slideTo: 260 }); tone(260, 0.27, 0.3, { type: 'triangle', vol: 0.12, slideTo: 180 }); },
  ding() { tone(880, 0, 0.25, { type: 'sine', vol: 0.15 }); tone(1320, 0.08, 0.35, { type: 'sine', vol: 0.1 }); },
  click() { tone(600, 0, 0.05, { type: 'square', vol: 0.04 }); },
  pop(v = 1) { tone(rnd(700, 1200), 0, 0.12, { type: 'triangle', vol: 0.07 * v, slideTo: 200 }); },
};
