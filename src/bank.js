function court(g, v) {
  const scale = Math.min((v.w - 66) / g.w, (v.h - 74) / g.h);
  return { scale, x: (v.w - g.w * scale) / 2, y: (v.h - g.h * scale) * 0.55 };
}
function hintAvailable(g) {
  return !g.ball && (g.index === 0 || g.tries >= 2 || g.tick - g.born > 480);
}
function hintAnchor(g, rail) {
  return {
    x: rail.x < 35 ? 63 : rail.x > g.w - 35 ? g.w - 63 : rail.x,
    y: rail.y < 32 ? 47 : rail.y > g.h - 32 ? g.h - 47 : rail.y,
  };
}
function bankAngle(g, v, x, y) {
  const box = court(g, v);
  const ax = (x - box.x) / box.scale,
    ay = (y - box.y) / box.scale;
  if (hintAvailable(g)) {
    const rail = bankPath(g, g.solution).q,
      label = hintAnchor(g, rail);
    if (
      (Math.abs(ax - label.x) < 42 && Math.abs(ay - label.y) < 20) ||
      Math.hypot(ax - rail.x, ay - rail.y) < 23
    )
      return g.solution;
  }
  const dx = ax - g.origin.x,
    dy = ay - g.origin.y;
  if (Math.hypot(dx, dy) < 12) return g.aim;
  const a = Math.atan2(dy, dx);
  const d = Math.atan2(Math.sin(a - g.solution), Math.cos(a - g.solution));
  const threshold = isTouch() ? 0.036 : 0.019;
  return Math.abs(d) < threshold ? g.solution : a;
}
function rink(c, g) {
  const w = g.w,
    h = g.h,
    t = g.tick / TICKS;
  // A recessed carbon playing surface inside two continuous energy rails.
  round(c, -23, -23, w + 46, h + 46, 26, '#0e0e22', '#070815', 5);
  round(c, -18, -18, w + 36, h + 36, 19, '#282035', '#ffc05a', 1.6);
  round(c, -10, -10, w + 20, h + 20, 12, '#100d1e', '#491d29', 4);
  const mat = gradient(c, 0, 0, w * 0.2, h, ['#352134', '#151324', '#161629']);
  round(c, 0, 0, w, h, 5, mat);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  for (let i = 0; i < 22; i++) {
    const x = (i - 1) * 55;
    line(c, x, 0, x, h, '#ffacac0d', 1.4);
    line(c, 0, x, w, x, '#ffe4af0e', 1.4);
    for (let j = 1; j < h / 55; j++) dot(c, x, j * 55, 1.05, '#ebc6fc2a');
  }
  dot(c, w / 2, h / 2, 123, '#ff774005', '#ffad8c18', 3);
  dot(c, w / 2, h / 2, 113, null, '#ffad8c1a', 1);
  for (const dx of [0, w]) {
    dot(c, dx, h / 2, h * 0.24, null, '#ffa68e1c', 2);
    dot(c, dx, h / 2, h * 0.21, '#ff8e6507', '#ffba9b21', 1);
  }
  c.setLineDash([12, 14]);
  line(c, w / 2, 0, w / 2, h, '#ffb6a823', 2);
  c.setLineDash([]);
  c.translate(w / 2, h / 2);
  c.transform(1, 0, -0.25, 1, 0, 0);
  poly(c, [-63, -30, 66, -30, 43, 0, 66, 30, -63, 30, -42, 0], '#ffbd960a');
  textAt(c, 'SS', 0, 2, 42, '#ffc2ab17', 'heavy');
  c.restore();
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i === 1 || i === 2 ? w : 0, i >= 2 ? h : 0);
    c.rotate((i * Math.PI) / 2);
    const l = i % 2 === 0 ? w : h;
    c.fillStyle = gradient(c, 0, 0, 0, 38, ['#ff6a3442', '#ff784500']);
    c.fillRect(0, 0, l, 38);
    line(c, 4, -3, l - 4, -3, '#f33625', 9);
    line(c, 4, -3, l - 4, -3, '#ffad37', 5);
    line(c, 5, -3, l - 5, -3, '#fff8bd', 2);
    for (let j = 0; j < 3; j++) {
      const x = frac(t * 0.29 + j / 3) * l;
      line(c, Math.max(2, x - 28), -2, x, -2, '#fffbdf', 3.5);
    }
    for (let j = 0; j < l / 26 - 1; j++) {
      const x = 9 + j * 26;
      poly(c, [x, -9, x + 6, -15, x + 17, -15, x + 11, -9], j % 5 === 2 ? '#ffd091' : '#ad493f');
    }
    for (let j = 0; j < 5; j++) {
      const x = l / 2 - 51 + j * 22;
      poly(c, [x, 14, x + 11, 14, x + 16, 20, x + 5, 20], '#ffad7c26');
    }
    c.restore();
  }
  for (const x of [0, w])
    for (const y of [0, h]) {
      c.save();
      c.translate(x, y);
      c.rotate(Math.PI / 4);
      round(c, -10, -10, 20, 20, 2, '#352139', '#ffc655', 3);
      round(c, -4, -4, 8, 8, 1, '#fff1b8');
      c.restore();
    }
}
function crystal(c, target, r, t, selected) {
  c.save();
  c.translate(target.x, target.y);
  const col = selected ? '#dfff36' : '#65ecff';
  const dark = selected ? '#739823' : '#1680de';
  halo(c, 0, 0, r * 2.2, col, 0.26);
  dot(c, 0, 0, r * 1.02, '#141434', col + 'a8', 2);
  for (let j = 0; j < 4; j++) {
    const a = t * 1.1 + (j * TAU) / 4;
    ring(c, 0, 0, r * 1.18, a, a + 0.67, col, 3.6);
  }
  if (selected) {
    dot(c, 0, 0, r * 1.45, null, '#dfff3680', 1.8);
    for (let k = 0; k < 4; k++) {
      c.rotate(TAU / 4);
      poly(c, [-6, -r * 1.72, 6, -r * 1.72, 0, -r * 1.43], col);
    }
  }
  c.translate(0, Math.sin(t * 4) * 2);
  const a = r * 0.78;
  poly(c, [0, -a * 1.1, a * 0.88, 0, 0, a * 1.1, -a * 0.88, 0], col, '#fffddb', 2.5);
  poly(c, [0, a * 1.1, -a * 0.88, 0, 0, -a * 0.23, a * 0.88, 0], dark);
  poly(c, [0, -a * 1.07, -a * 0.85, 0, 0, -a * 0.23], '#fff');
  poly(c, [0, a * 1.05, a * 0.88, 0, 0, a * 0.13], col);
  star(c, 0, -a * 0.11, a * 0.52, '#fff');
  c.restore();
}
function drawBank(g, v) {
  const { c } = v,
    box = court(g, v),
    t = g.tick / TICKS;
  c.save();
  c.translate(box.x, box.y);
  c.scale(box.scale, box.scale);
  rink(c, g);
  let path = g.ball || bankPath(g, g.aim);
  const { p, q, r } = path;
  if (!g.ball && g.tick >= g.lock) {
    const col = path.collisions.length ? '#deff42' : '#8beeff';
    line(c, p.x, p.y, q.x, q.y, '#ff8a2944', 10);
    line(c, p.x, p.y, q.x, q.y, '#fff4d1', 3);
    c.setLineDash([9, 10]);
    c.lineDashOffset = -t * 62;
    line(c, q.x, q.y, r.x, r.y, col, 3.3);
    c.setLineDash([]);
    dot(c, q.x, q.y, 13, '#f05533', '#fff6d4', 3);
    dot(c, q.x, q.y, 5, '#fff7c0');
    const a = Math.atan2(r.y - q.y, r.x - q.x);
    c.save();
    c.translate(q.x, q.y);
    c.rotate(a);
    poly(c, [21, -7, 37, 0, 21, 7], col);
    c.restore();
    if (hintAvailable(g)) {
      const rail = bankPath(g, g.solution).q;
      halo(c, rail.x, rail.y, 49, '#efff38', 0.46);
      dot(c, rail.x, rail.y, 22 + 3 * Math.cos(t * 6), null, '#deff4b', 3);
      if (!path.collisions.length) {
        const { x, y } = hintAnchor(g, rail);
        round(c, x - 40, y - 16, 80, 32, 7, '#dcff44');
        textAt(c, tr('AIM', '瞄这里'), x, y + 1, 16, '#151221', 'body');
      }
    }
  }
  const live = g.targets.filter((a) => !a.hit);
  for (let i = 1; i < live.length; i++) {
    line(c, live[i - 1].x, live[i - 1].y, live[i].x, live[i].y, '#65ebff4d', 6);
    line(c, live[i - 1].x, live[i - 1].y, live[i].x, live[i].y, '#c2edff8a', 1.7);
  }
  for (const x of live) crystal(c, x, g.radius, t, !g.ball && path.collisions.some((b) => b.target === x));
  c.save();
  c.translate(p.x, p.y);
  c.rotate(g.aim);
  dot(c, 0, 0, 35, '#100f24', '#09091b', 6);
  dot(c, 0, 0, 29, '#55313d', '#e86033', 3);
  for (const a of [-1, 1]) {
    c.save();
    c.scale(1, a);
    poly(c, [-22, 18, 4, 34, 28, 26, 45, 10, 10, 16, -16, 9], '#ff6333', '#130e22', 3);
    poly(c, [1, 30, 26, 22, 42, 13, 25, 27], '#ffe992');
    c.restore();
  }
  halo(c, 0, 0, 52, '#ff5734', 0.8);
  dot(c, 0, 0, 19, g.ball ? '#521b26' : '#ffae36', '#ffefd0', 2.5);
  if (!g.ball) dot(c, 0, 0, 12, '#fffde1');
  c.restore();
  if (g.ball) {
    for (let i = 14; i >= 0; i--) {
      const d = Math.max(0, g.ball.dist - i * 9),
        a = bankPosition(path, d);
      c.globalAlpha = 1 - i / 15;
      dot(c, a.x, a.y, 17 - i * 0.94, i < 2 ? '#fff9df' : '#ff8028');
    }
    const a = bankPosition(path, g.ball.dist);
    halo(c, a.x, a.y, 61, '#ff983f', 0.78);
    dot(c, a.x, a.y, 13, '#fff8da');
  }
  effects(g, c);
  c.restore();
}
