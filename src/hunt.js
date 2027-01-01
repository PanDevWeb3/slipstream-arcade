function drone(c, x, y, r, t, gold, focus, wrong, tilt) {
  const hi = wrong ? '#ff6755' : gold ? '#f7ff40' : focus ? '#74ffff' : '#b487ff';
  const lo = wrong ? '#ab3042' : gold ? '#ff9718' : '#7742ee';
  c.save();
  c.translate(x, y);
  c.scale(r / 60, r / 60);
  c.rotate(tilt);
  halo(c, 0, 0, 113, hi, gold ? 0.43 : 0.17);
  if (gold || focus || wrong) {
    for (let j = 0; j < 4; j++) {
      const a = 0.4 + t * 1.3 + (TAU * j) / 4;
      ring(c, 0, 0, 71 + Math.sin(t * 6) * 3, a, a + 1, hi, 3);
    }
  }
  // Split shells around a gyroscopically stabilised eye.
  ellipse(c, 0, 55, 34, 11, '#3ae0ff3d');
  ellipse(c, 0, 53, 21, 8, hi);
  poly(c, [-29, 45, -14, 65, 13, 65, 29, 45], '#190c34', hi, 1.4);
  line(c, -10, 61, 10, 61, hi, 4);
  const body = gradient(c, -12, -56, 14, 55, [hi, lo, '#281348', '#110f24']);
  dot(c, 0, 0, 56, body, '#0e0924', 5);
  ring(c, 0, 0, 53, 3.35, 5.3, '#fdf0ff', 3);
  poly(c, [-49, -21, -29, -45, 4, -54, 34, -44, -6, -43, -33, -27], '#ffffff8e');
  for (const side of [1, -1]) {
    c.save();
    c.scale(side, 1);
    poly(c, [31, 38, 49, 30, 62, 2, 55, -22, 31, -5, 42, 6], lo, '#1a0c32', 3);
    poly(c, [42, 15, 56, -9, 48, 22, 39, 32], hi);
    poly(c, [20, -34, 34, -52, 53, -37, 45, -12, 35, -22], '#1b1037');
    poly(c, [30, -35, 38, -44, 49, -35, 42, -26], hi);
    line(c, 27, 35, 35, 40, '#e9cdff', 2.4);
    c.restore();
  }
  dot(c, 0, 0, 39, '#0f0a21', '#100a25', 4);
  dot(c, 0, 0, 35, '#211042', hi, 3);
  ring(c, 0, 0, 30, 0.8, 3.5, lo, 2);
  for (let a = 0; a < 12; a++) {
    const q = (a * TAU) / 12;
    line(c, Math.cos(q) * 27, Math.sin(q) * 27, Math.cos(q) * 30, Math.sin(q) * 30, hi, 1.6);
  }
  const lens = c.createRadialGradient(-5, -4, 0, 0, 0, 24);
  lens.addColorStop(0, '#fff');
  lens.addColorStop(0.43, hi);
  lens.addColorStop(1, lo);
  halo(c, 0, 0, 42, hi, 0.85);
  dot(c, 0, 0, 22, lens, hi, 2);
  dot(c, -5, -7, 6, '#fff');
  if (gold) {
    star(c, 0, 0, 30, '#fff');
    poly(c, [-14, -94, 14, -94, 0, -75], '#eaff4f', '#32153f', 2);
  } else if (wrong) {
    line(c, -16, -16, 16, 16, '#350e2c', 8);
    line(c, 16, -16, -16, 16, '#350e2c', 8);
  }
  c.restore();
}
function huntTitle(g) {
  if (g.phase === 'reveal') return tr('FIND GOLD', '看准金色');
  if (g.phase === 'track') return tr('TRACK IT', '盯住它');
  if (g.choice !== null) return g.choice === g.answer ? tr('LOCKED!', '锁定成功') : tr('DECOY', '选错了');
  return g.phase === 'pick' ? tr('PICK NOW', '现在点击') : tr('TIME OUT', '时间到');
}
function drawHunt(g, v) {
  const { c, w, h } = v,
    t = g.tick / TICKS,
    r = droneRadius(g, v);
  const opened = g.phase === 'revealEnd' || g.choice !== null;
  const guessing = g.phase === 'pick' && !opened;
  const hi = guessing ? '#caff44' : opened && g.choice !== g.answer ? '#ff9374' : '#f7edff';
  for (let i = 0; i < 46; i++) {
    const a = rand(i * 2 + 29);
    const x = w * frac(a + t * 0.007),
      y = h * frac(rand(i + 12) - 0.021 * t);
    c.globalAlpha = 0.2 + 0.37 * Math.abs(Math.sin(t * 2 + i * 100));
    star(c, x, y, 2 + rand(i + 2) * 5, i % 3 === 0 ? '#ff9dfd' : '#e0ccff');
  }
  c.globalAlpha = 1;
  // A rooftop scan field behind the drones.
  const gy = h * 0.54;
  c.save();
  c.translate(w / 2, gy);
  const rx = Math.min(w * 0.48, 790),
    ry = h * 0.32;
  for (let i = 1; i <= 4; i++) ellipse(c, 0, 0, (rx * i) / 4, (ry * i) / 4, null, '#d0adff24', 1.4);
  c.setLineDash([6, 12]);
  ellipse(c, 0, 0, rx * 0.88, ry * 0.88, null, '#faf2ff38', 2);
  c.setLineDash([]);
  for (let i = 0; i < 24; i++) {
    let a = (i * TAU) / 24;
    line(
      c,
      Math.cos(a) * rx * 0.91,
      Math.sin(a) * ry * 0.91,
      Math.cos(a) * rx,
      Math.sin(a) * ry,
      '#daaeff44',
      2
    );
  }
  line(c, -rx, 0, rx, 0, '#cf9bff29', 1);
  line(c, 0, -ry, 0, ry, '#cf9bff29', 1);
  c.restore();
  const points = [];
  for (let i = 0; i < g.n; i++) {
    const p = dronePoint(g, i),
      q = dronePoint(g, i, g.local - 3);
    if (g.phase === 'track') {
      for (let j = 1; j <= 8; j++) {
        const a = dronePoint(g, i, g.local - j * 2);
        const b = dronePoint(g, i, g.local - j * 2 + 2);
        c.globalAlpha = 1 - j / 9;
        line(c, a.x * w, a.y * h, b.x * w, b.y * h, '#ca89ff9c', r * 0.44);
        line(c, a.x * w, a.y * h, b.x * w, b.y * h, '#ffdbffc9', r * 0.08);
      }
      c.globalAlpha = 1;
    }
    const dy = Math.sin(t * 4 + p.x * 10) * r * 0.055;
    const x = w * p.x,
      y = h * p.y + dy,
      tilt = g.phase === 'track' ? (p.x - q.x) * 3 : 0;
    points.push({ i, x, y, tilt });
    ellipse(c, x, h * 0.775, r * 0.93, r * 0.17, '#0d072b85', '#b579ff55', 1.8);
    ellipse(c, x, h * 0.775, r * 0.62, r * 0.1, '#c578ff66');
    if (g.phase !== 'track') line(c, x, y + r, x, h * 0.775, '#b17bf536', 1.5);
  }
  for (const { i, x, y, tilt } of points) {
    const gold = (g.phase === 'reveal' && g.start === i) || (opened && i === g.answer);
    const hover = guessing && g.hover === i;
    const wrong = opened && g.choice === i && i !== g.answer;
    drone(c, x, y, r, t, gold, hover, wrong, tilt);
    if (guessing || opened) {
      const s = Math.min(41, r * 0.85),
        y0 = y + r * 1.36;
      const color = wrong ? '#ff6b5d' : gold || hover ? '#daff45' : '#f9efff';
      round(c, x - s / 2, y0, s, s, 7, hover ? color : '#160c2d', color, 2.2);
      textAt(c, String(i + 1), x, y0 + s * 0.51, s * 0.7, hover ? '#160c2d' : color, 'mono');
    }
  }
  const txt = huntTitle(g),
    t0 = h * 0.116;
  textAt(c, txt, w / 2, t0, zh ? 36 : 46, hi, 'heavy', 'center', '#200d4c', true);
  const meter = Math.min(w * 0.36, 320);
  const ratio = guessing
    ? 1 - (g.local - g.pickAt) / (g.showAt - g.pickAt)
    : g.phase === 'track'
      ? 1 - (g.local - g.hideAt) / (g.pickAt - g.hideAt)
      : g.phase === 'reveal'
        ? 1 - g.local / g.hideAt
        : 0;
  round(c, w * 0.5 - meter * 0.5, t0 + 37, meter, 6, 3, '#ffffff27');
  if (ratio > 0)
    round(c, w * 0.5 - meter * 0.5, t0 + 37, meter * ratio, 6, 3, guessing ? '#d4ff42' : '#c090ff');
  for (let i = 0; i < 8; i++) {
    const x = w / 2 + (i - 3.5) * 33;
    round(c, x - 12, h * 0.92, 24, 8, 4, i === g.wave ? '#fff' : i < g.wave ? '#c495ff' : '#f0e6ff3d');
  }
  effects(g, c, w, h);
}
