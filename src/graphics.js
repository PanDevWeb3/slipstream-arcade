// Every canvas uses the same logical coordinate system regardless of DPR.
// Menus, spectator previews and interactive runs use these same renderers.
function viewFor(canvas) {
  const bounds = canvas.getBoundingClientRect();
  const cssW = Math.max(1, bounds.width),
    cssH = Math.max(1, bounds.height);
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3500000 / (cssW * cssH)));
  const w = Math.round(cssW * ratio),
    h = Math.round(cssH * ratio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const scale = Math.min(w, h) / 640;
  return { c: canvas.getContext('2d'), w: w / scale, h: h / scale, scale };
}
function cover(c, img, x, y, w, h, ax = 0.5, ay = 0.5) {
  if (!img.naturalWidth) return;
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s,
    sh = h / s;
  c.drawImage(img, (img.naturalWidth - sw) * ax, (img.naturalHeight - sh) * ay, sw, sh, x, y, w, h);
}
function line(c, x, y, a, b, col, l = 2) {
  c.strokeStyle = col;
  c.lineWidth = l;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.stroke();
}
function ellipse(c, x, y, rx, ry, col, edge, lw = 1, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  if (col) {
    c.fillStyle = col;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = lw;
    c.stroke();
  }
}
function dot(c, x, y, r, col, edge, lw) {
  ellipse(c, x, y, r, r, col, edge, lw);
}
function ring(c, x, y, r, a, b, color, lw) {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.beginPath();
  c.arc(x, y, Math.max(0.1, r), a, b);
  c.stroke();
}
function poly(c, p, fill, stroke, lw = 1, close = true) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (close) c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}
function round(c, x, y, w, h, r, fill, stroke, lw = 1) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}
function gradient(c, x, y, a, b, stops) {
  const g = c.createLinearGradient(x, y, a, b);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
function halo(c, x, y, r, col, opacity = 1) {
  const g = c.createRadialGradient(x, y, 0.1, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col + '00');
  c.save();
  c.globalAlpha *= opacity;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
function textAt(
  c,
  str,
  x,
  y,
  size,
  color = '#fff',
  font = 'heavy',
  align = 'center',
  edge = '',
  italic = false
) {
  c.save();
  c.translate(x, y);
  if (italic) c.transform(1, 0, -0.14, 1, 0, 0);
  const family =
    font === 'heavy'
      ? 'Anton, "Noto Sans CJK SC", sans-serif'
      : font === 'mono'
        ? 'JetMono, monospace'
        : 'Outfit, "Noto Sans CJK SC", sans-serif';
  c.font = (font === 'heavy' && !/[^\x00-\x7f]/.test(str) ? '400' : '800') + ' ' + size + 'px ' + family;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = size * 0.15;
    c.strokeText(str, 0, 0);
  }
  c.fillStyle = color;
  c.fillText(str, 0, 0);
  c.restore();
}
function star(c, x, y, size, color) {
  poly(
    c,
    [
      x,
      y - size,
      x + size * 0.19,
      y - size * 0.17,
      x + size * 0.84,
      y,
      x + size * 0.19,
      y + size * 0.17,
      x,
      y + size,
      x - size * 0.19,
      y + size * 0.17,
      x - size * 0.84,
      y,
      x - size * 0.19,
      y - size * 0.17,
    ],
    color
  );
}
function drawGame(g, v) {
  const { c, w, h, scale } = v;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.save();
  c.fillStyle = '#0a0d18';
  c.fillRect(0, 0, w, h);
  cover(c, scenes[g.id], 0, 0, w, h, 0.5, g.id === 0 ? 0.2 : 0.5);
  const shake = motion.matches ? 0 : clamp((21 - (g.tick - g.rumble)) / 21);
  if (shake) c.translate(Math.sin(g.tick * 1.7) * 3 * shake, Math.cos(g.tick * 0.9) * 4 * shake);
  if (g.id === 0) drawBank(g, v);
  if (g.id === 1) drawFlight(g, v);
  if (g.id === 2) drawHunt(g, v);
  c.restore();
}
function effects(g, c, w = 1, h = 1) {
  const bank = g.id === 0;
  for (const e of g.fx) {
    const age = (g.tick - e.at) / TICKS;
    const bad = e.type === 'miss',
      mini = ['edge', 'bank'].includes(e.type);
    const huge = ['sweep', 'clear'].includes(e.type);
    const col = bad ? '#ff654f' : mini ? '#81efff' : e.type === 'hit' ? '#ffe67b' : '#d5ff44';
    const x = e.x * w,
      y = e.y * h;
    const a = clamp(age / (mini ? 0.33 : 0.68));
    if (a === 1) continue;
    c.save();
    c.translate(x, y);
    c.globalAlpha = Math.min(1, (1 - a) * 2);
    if (!huge && !motion.matches) {
      dot(c, 0, 0, 8 + 75 * (1 - (1 - a) ** 4), null, col + '85', 5 * (1 - a) + 0.1);
      for (let k = 0; k < (mini ? 9 : 18); k++) {
        const angle = rand(k + e.at) * TAU;
        const d = (mini ? 8 : 24) + (1 - (1 - a) ** 3) * (18 + rand(k * 5) * 82);
        const ax = Math.cos(angle),
          ay = Math.sin(angle);
        const tail = (8 + rand(k + 1) * 22) * (1 - a);
        line(
          c,
          ax * d,
          ay * d + a * a * 26,
          ax * (d + tail),
          ay * (d + tail) + a * a * 26,
          k % 3 === 0 ? '#fff' : col,
          1.5 + rand(25 + k) * 4
        );
      }
    }
    let t = bad
      ? tr('MISS', '错失')
      : e.type === 'sweep'
        ? tr('CLEAN BANK', '一发全中')
        : e.type === 'clear'
          ? tr('CLEAR', '清场')
          : e.type === 'perfect'
            ? tr('CENTER', '正中')
            : e.type === 'win'
              ? tr('LOCKED', '锁定')
              : '';
    if (t && e.value) t += '  +' + e.value;
    if (!t && e.value) t = '+' + e.value;
    if (t) {
      const rise = motion.matches ? 0 : Math.min(a * 64, 42);
      const y0 = huge ? 0 : bank ? (y < 100 ? 66 : -26) : y < h * 0.26 ? 96 : -62;
      const margin = bank ? 70 : 97;
      const shift = clamp(0, -x + margin, (bank ? g.w : w) - x - margin);
      const size = (huge ? 38 : bad ? 29 : 30) * (1 + Math.sin(clamp(a * 3) * Math.PI) * 0.13);
      textAt(c, t, shift, y0 - rise, size, col, 'heavy', 'center', '#100e25', true);
    }
    c.restore();
  }
}
