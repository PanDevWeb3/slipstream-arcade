// The track scrolls below the pilot. Wind streaks, flags, rim occlusion,
// pilot tilt and contrail respond to time and control input separately.
function racer(c, x, y, scale, tilt, t, on, ghost) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(tilt * 0.39);
  const navy = ghost ? '#512987' : '#0c1844',
    white = ghost ? '#ffd5fa' : '#f5fffa',
    blue = ghost ? '#d75afd' : '#1682ff',
    mid = ghost ? '#783bb5' : '#194ad4',
    mint = ghost ? '#fd87ff' : '#0cf1fa';
  if (ghost) c.globalAlpha = 0.53;
  const a = on ? Math.sin(t * 42) * 9 : Math.sin(t * 28) * 4;
  poly(c, [-30, -11, -87 - a, 3, -59, 7, -93 - a, 14, -33, 12], mint);
  poly(c, [-29, -4, -75 - a, 5, -38, 9], white);
  // Rear stabilizers, turbine housing and exhaust.
  poly(c, [-4, -5, -55, -27, -42, 7, -55, 18, 0, 22], mid, navy, 3);
  poly(c, [-12, -5, -51, -23, -44, -11, -7, 3], white);
  poly(c, [-48, -8, -6, -8, 19, 11, -8, 22, -48, 14], navy, navy, 3);
  poly(c, [-43, -3, -13, -2, -3, 5, -44, 6], mint);
  ellipse(c, -47, 3, 5, 12, mid, navy, 2);
  ellipse(c, -48, 3, 3, 8, mint);
  ellipse(c, -48, 3, 1.6, 6, white);
  // A white hare leans into the airflow, scarf lagging behind the chassis.
  poly(c, [1, -20, -23, -19, -28, -1, 10, 6, 26, -10], blue, navy, 3);
  poly(
    c,
    [4, -17, -14, -22, -42, -17 + a * 0.4, -67, -26 + a, -43, -10 + a * 0.7, -23, -16, 1, -12],
    '#ffcd39',
    navy,
    2
  );
  poly(c, [-8, -35, -39, -58, -27, -59, 8, -44, -29, -71, -8, -64, 20, -41], white, navy, 3);
  poly(c, [-1, -47, -20, -62, -7, -58, 12, -41], blue);
  poly(c, [-1, -35, -29, -54, -16, -49, 8, -38], blue);
  poly(
    c,
    [
      -9, -41, 2, -49, 16, -46, 24, -39, 25, -28, 32, -23, 25, -17, 8, -15, -8, -23, -20, -26, -12, -31, -20,
      -36,
    ],
    white,
    navy,
    3
  );
  poly(c, [-6, -31, 19, -39, 27, -36, 23, -25, 6, -25], mint, navy, 3);
  poly(c, [0, -31, 19, -36, 22, -32, 11, -27], blue);
  line(c, 17, -34, 11, -29, white, 3);
  dot(c, -7, -30, 6, blue, navy, 2);
  dot(c, -7, -30, 2, white);
  poly(c, [1, -14, 13, -7, 28, -16, 35, -9, 11, 3, -7, -6], white, navy, 3);
  // Cockpit and angular front shroud.
  poly(c, [-14, 7, 13, -3, 42, -14, 61, -6, 38, 15, -9, 24, -31, 14], blue, navy, 3);
  poly(c, [8, 4, 40, -13, 65, -8, 38, 6, -11, 15], white, navy, 2.6);
  poly(c, [38, -5, 58, -8, 35, 3, 23, 4], '#ffd837');
  poly(c, [38, 8, 16, 22, -11, 24, -25, 18, -5, 20], mid, navy, 2.5);
  line(c, -16, 17, 24, 10, mint, 3);
  dot(c, -17, 5, 12, navy, '#4ec9ff', 2);
  dot(c, -17, 5, 8, blue, white, 1.6);
  dot(c, -17, 5, 4, white);
  c.restore();
}
function gate(c, x, y, r, state, n, t, front) {
  const a = Math.min(36, r * 0.37),
    gold = state === 0 ? '#fa644e' : state > 0 ? '#a1ff68' : '#ffbf18';
  const shadow = state === 0 ? '#942351' : state > 0 ? '#006e88' : '#a94110';
  const start = front ? Math.PI * 0.5 : Math.PI * 1.5;
  function arc(col, lw, off = 0) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    c.ellipse(x + off, y, a, r, 0, start, start + Math.PI);
    c.stroke();
  }
  if (!front) {
    ellipse(c, x, y, a, r, gold + '16');
    for (const f of [-1, 1]) {
      c.save();
      c.translate(x, y + r * f);
      c.scale(1, f);
      poly(c, [-22, 4, 8, -13, 26, 0, 7, 24, -32, 16], '#102757', '#142252', 3);
      poly(c, [-18, 1, 7, -10, 19, -1, 4, 11, -25, 10], gold);
      poly(c, [-19, 4, 4, -7, 12, -2, 4, 3], '#fff7db');
      poly(c, [-8, 15, -42, 15, -18, 21, 4, 20], '#fff');
      c.restore();
    }
    const num = y - r < 55 ? y + r + 45 : y - r - 38;
    round(c, x - 22, num - 12, 44, 24, 6, '#0e1b49d9', '#efffffaa', 1.5);
    textAt(c, digits(n + 1), x, num + 0.5, 16, '#fff4d3', 'mono');
    arc('#502049b0', 14, 2);
    arc(shadow, 10);
    arc(gold, 6);
    star(c, x, y, 10 + Math.sin(t * 7 + n) * 2, '#fffdf4');
    dot(c, x, y, 14, null, '#fffbd4', 2);
  } else {
    arc('#532147', 17);
    arc(shadow, 13);
    arc(gold, 10);
    arc('#fff7b8', 4, -2);
    for (const i of [-1, 1]) {
      const py = y + i * r * 0.37,
        px = x - a * 0.96;
      poly(
        c,
        [px - 9, py - 6, px + 4, py - 6, px + 10, py, px + 4, py + 6, px - 9, py + 6],
        '#172648',
        gold,
        2
      );
      line(c, px - 6, py, px, py, '#fff', 2);
    }
    if (state !== undefined) star(c, x - a, y, 17, gold);
  }
}
function flightX(g, w, t) {
  const now = g.tick / TICKS;
  const speed = 1 / 3.8 + now * 0.0025;
  return w * (0.22 + (t - now) * speed);
}
function drawFlight(g, v) {
  const { c, w, h } = v,
    t = g.tick / TICKS,
    by = g.y * h,
    bx = w * 0.22;
  const scale = clamp(w / 990, 0.84, 1.05);
  // Windsocks and charge lines on separate planes provide depth cues.
  for (let k = 0; k < 7; k++) {
    const x = frac(0.05 + k * 0.193 - t * 0.099) * (w + 420) - 210;
    const y = h * (0.847 + 0.107 * rand(k + 32));
    c.save();
    c.translate(x, y);
    c.scale(0.72, 0.72);
    poly(c, [-15, 210, -3, -8, 4, -8, 14, 210], '#1465a39c');
    poly(c, [-10, -9, 0, -28, 10, -9, 5, 2, -5, 2], '#135ca2');
    poly(
      c,
      [0, 0, -114, -12 + 5 * Math.sin(t * 4 + k), -92, 12, -115, 23 + 9 * Math.sin(t * 4 + k), 0, 48],
      '#0b57b7d4'
    );
    for (let j = 0; j < 3; j++) {
      const a = -77 + j * 23;
      poly(c, [a, 5, a + 11, 5, a + 18, 17, a + 9, 29, a - 2, 29, a + 6, 16], '#8efcff');
    }
    c.restore();
  }
  for (let k = 0; k < 40; k++) {
    const a = rand(k + 230),
      x = frac(rand(k + 8) - t * (0.1 + 0.4 * a)) * (w + 200) - 200,
      y = rand(k + 78) * h;
    line(c, x, y, x + 21 + a * a * 145, y, '#ffffff66', 1 + 2 * a);
  }
  const p = g.course.map(([s, y, r], i) => ({ x: flightX(g, w, s), y: y * h, r: r * h, i }));
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[i + 1];
    if (b && a.x < w && b.x > 0) {
      for (let j = 1; j <= 7; j++) {
        const f = j / 8,
          dx = lerp(a.x, b.x, f),
          dy = lerp(a.y, b.y, smooth(f));
        dot(c, dx, dy, 3, '#ffffffcd', '#097bbb61', 1.3);
      }
    }
    if (a.x > -90 && a.x < w + 90) gate(c, a.x, a.y, a.r, g.gates[i], i, t, false);
  }
  const boost = clamp(1 - (g.tick - g.boost) / 68);
  if (g.ghost && g.ghost.samples[g.tick]) {
    const y = g.ghost.samples[g.tick] * h;
    racer(c, bx, y, scale * 0.92, 0, t, false, true);
    if (Math.abs(y - by) > 55) {
      const gy = y < h * 0.22 ? y + 44 : y - 65;
      round(c, bx - 35, gy - 14, 70, 26, 7, '#451b6fdd');
      textAt(c, tr('GHOST', '纪录'), bx, gy, 14, '#ffe7ff', 'body');
    }
  }
  c.save();
  for (let j = 1; j < g.trail.length; j++) {
    const prev = g.trail[j - 1],
      a = g.trail[j],
      d = (g.trail.length - j) * w * 0.005;
    c.globalAlpha = j / g.trail.length;
    line(
      c,
      bx - d - w * 0.006,
      h * prev + 4,
      bx - d,
      h * a + 4,
      boost > 0.2 ? '#ffd146' : '#00dffc',
      12 + boost * 13
    );
    line(c, bx - d - w * 0.006, h * prev + 3, bx - d, h * a + 3, '#fbfff6', 5);
  }
  c.restore();
  if (boost > 0) halo(c, bx, by, 100, '#feffad', boost * 0.6);
  racer(c, bx, by, scale, g.v / 0.61, t, g.held, false);
  for (const a of p) if (a.x > -90 && a.x < w + 90) gate(c, a.x, a.y, a.r, g.gates[a.i], a.i, t, true);
  if (g.edge) {
    const y = g.y < 0.5 ? 0 : h;
    const warn = gradient(c, 0, y, 0, y === 0 ? 48 : h - 48, ['#ff5a51ad', '#ff5a5100']);
    c.fillStyle = warn;
    c.fillRect(0, y === 0 ? 0 : h - 48, w, 48);
    textAt(
      c,
      g.y < 0.5 ? tr('RELEASE', '松开') : tr('HOLD', '按住'),
      bx,
      y === 0 ? 132 : h - 132,
      26,
      '#fff',
      'heavy',
      'center',
      '#121435',
      true
    );
  }
  if (g.tick < 240 && !g.events.length && !g.edge) {
    textAt(c, tr('HOLD ↑', '按住 ↑'), bx, by + 65, 24, '#fff', 'heavy', 'center', '#11173f', true);
  }
  effects(g, c, w, h);
}
