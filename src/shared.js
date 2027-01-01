const $ = (id) => document.getElementById(id);
const hub = $('hub'),
  stage = $('stage'),
  field = $('field'),
  overlay = $('overlay');
field.getContext('2d', { alpha: false });
const art = [0, 1, 2].map((i) => $('art' + i));
const scenes = [0, 1, 2].map((i) => $('scene' + i));
const TAU = Math.PI * 2;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(x, hi));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (x) => x * x * (3 - 2 * x);
const frac = (x) => x - Math.floor(x);
const rand = (n) => frac(Math.sin(n * 816.345 + 29.3) * 8754.87);
const mix = (p, q, f) => ({ x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f) });
const digits = (n) => String(n).padStart(2, '0');
const pretty = (n) => Math.floor(n).toLocaleString('en-US');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const isTouch = () => matchMedia('(pointer:coarse)').matches;
const DAY = () => {
  const now = new Date();
  return [now.getFullYear(), digits(now.getMonth() + 1), digits(now.getDate())].join('-');
};
const deckIndex = (day) => Math.floor(Date.parse(day + 'T12:00:00Z') / 86400000) % DECKS.length;
const storage = {
  ok: true,
  fallback: {},
  get(k) {
    try {
      return this.ok ? localStorage.getItem('ss4.' + k) : this.fallback[k];
    } catch {
      this.ok = false;
      return this.fallback[k];
    }
  },
  set(k, v) {
    this.fallback[k] = v;
    try {
      if (this.ok) localStorage.setItem('ss4.' + k, v);
    } catch {
      this.ok = false;
    }
  },
};
const urlMode = location.hash.slice(1).toLowerCase();
const spectator = urlMode === 'board';
let zh = (
  new URLSearchParams(location.search).get('lang') ||
  storage.get('lang') ||
  navigator.language
).startsWith('zh');
const tr = (en, cn) => (zh ? cn : en);
const colors = ['#ff7948', '#48daff', '#be93ff', '#d4ff3c'];
const accent = (i) => document.documentElement.style.setProperty('--ink', colors[i]);
const names = ['BANKSHOT', 'GHOSTLINE', 'PHASE HUNT', 'TRIPLE RELAY'];
const titles = (i) => tr(names[i], ['折线突袭', '逐风竞速', '幻影追踪', '三项接力'][i]);
const skill = (i) =>
  tr(
    ['Bank aim', 'Flight control', 'Visual tracking', 'All skills'][i],
    ['反弹瞄准', '飞行操控', '动态视力', '综合挑战'][i]
  );
const slug = ['bankshot', 'ghostline', 'phase-hunt', 'relay'];
const keys = ['aim', 'wing', 'scan', 'flag'];
const brief = (i) =>
  [
    tr('Bounce off a rail. Break the crystals after the bounce.', '先弹墙，再击碎水晶。一发全中有额外加分。'),
    tr(
      'Hold to climb. Release to dive. Fly through the gold rings.',
      '连续穿过金环，越靠近圆心，得分越高。'
    ),
    tr('Track the gold drone. Pick it when the drones stop.', '记住金色无人机。灯光熄灭后，别跟丢它。'),
  ][i];
const controls = (i) =>
  [
    isTouch()
      ? tr('Drag to aim · Lift to fire', '拖动瞄准 · 松开发射')
      : tr('Aim with the mouse · Click to fire', '移动鼠标瞄准 · 点击发射'),
    isTouch()
      ? tr('Hold to rise · Release to dive', '按住上升 · 松开下降')
      : tr('Hold mouse or space to rise · Release to dive', '按住鼠标或空格上升 · 松开下降'),
    isTouch()
      ? tr('Tap a drone when it stops', '停下后点击无人机')
      : tr('Click a drone or press its number', '点击无人机或按对应数字键'),
  ][i];
const iconPaths = {
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0zm0 2H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 3v5m-4 1h8"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  expand: '<path d="M3 9V4h5M16 4h5v5m0 6v5h-5M8 20H3v-5"/>',
  shrink: '<path d="M8 3v6H2M16 3v6h6m0 6h-6v6m-8 0v-6H2"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
  arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  down: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  play: '<path d="M6 4v16l13-8z" fill="currentColor" stroke-width="1.5"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  watch: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  clock: '<circle cx="12" cy="13" r="8.5"/><path d="M12 9v4l3 2M10 1.5h4M18 5.5l2-2"/>',
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  wing: '<path d="M2 5h20l-8 14H9l2-4H7l-2-3h8l2-3H4z" fill="currentColor" stroke-width="1"/>',
  scan: '<path d="M3 7V3h4m10 0h4v4M3 17v4h4m10 0h4v-4M2 12q10-13 20 0-10 13-20 0Z"/><circle cx="12" cy="12" r="2.2"/>',
  flag: '<path d="M4 22V3m0 1h16v12H4"/><path fill="currentColor" stroke="none" d="M4 4h4v4H4zm8 0h4v4h-4zM8 8h4v4H8zm8 0h4v4h-4zM4 12h4v4H4zm8 0h4v4h-4z"/>',
  repeat: '<path d="M3 11a9 9 0 1 1 2 7m-2-8h6M3 10V4"/>',
  bolt: '<path fill="currentColor" d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
  ghost: '<path d="M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3z"/><path d="M9 10v2m6-2v2"/>',
  save: '<path d="m4 12 5 5L20 6"/>',
  edit: '<path d="m14 5 5 5m-1-8 4 4L8 20l-6 2 2-6Z"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  star: '<path fill="currentColor" d="m12 2 2.9 6.7L22 10l-5 5 1 7-6-3.5L6 22l1-7-5-5 7.1-1.3Z"/>',
  bars: '<path d="M5 19v-6m7 6V5m7 14V9" stroke-width="4"/>',
};
const icon = (name, size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg>`;
const emblem = `<svg class="emblem" viewBox="0 0 56 38" fill="currentColor" aria-hidden="true"><path d="M17 1h38L44 11H21l19 15-9 11H0l10-10h13L5 13z"/><path d="M32 15h12l5-5-5 14z"/></svg>`;
const logo = () => `<div class="brand">${emblem}<span>SLIPSTREAM<em> ARCADE</em></span></div>`;
const button = (action, txt, cls = '', title = '') =>
  `<button type="button" class="${cls}" data-act="${action}" ${title ? `title="${title}" aria-label="${title}"` : ''}>${txt}</button>`;
const photo = (i, cls = '') => `<span data-art="${i}" class="art ${cls}"></span>`;
function loadArt(node) {
  node
    .querySelectorAll('[data-art]')
    .forEach((el) => el.replaceChildren(art[+el.dataset.art].cloneNode(false)));
}
const TICKS = 120,
  LENGTH = 30 * TICKS;
let mode = 'loading',
  game = null,
  view = null,
  run = null,
  pending = 0,
  lastInput = performance.now();
let holdKey = false,
  touchId = null,
  aimKeys = 0,
  fineAim = false,
  lastFrame = 0,
  lag = 0;
let pageDay = DAY(),
  tab = 0,
  messageUntil = 0,
  recent = null,
  dialog = '',
  replaying = false,
  idleEnd = 0;
let soundOn = storage.get('sound') !== 'off';
function notify(txt) {
  $('toast').textContent = txt;
  $('toast').hidden = false;
  messageUntil = performance.now() + 2600;
}
