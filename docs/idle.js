// Compare two sets of ring placements while holding the entire simulation fixed.
const groupSize = DECKS.length / 2;
const get = (id) => document.getElementById(id);
const batches = [0, 1].map((version) =>
  Array.from({length: groupSize}, (_, i) =>
    simulate(1, version * groupSize + i, {events: [], tall: false})
  )
);
function renderChart(run, compact) {
  const limit = 12.5;
  const width = compact ? 540 : 1000;
  const height = compact ? 322 : 328;
  const left = compact ? 24 : 35;
  const right = width - left;
  const top = compact ? 56 : 45;
  const bottom = height - 54;
  const x = (time) => left + (right - left) * time / limit;
  const y = (position) => top + (bottom - top) * position;
  const size = compact ? 21 : 16;
  const status = run.score > 0 ? 'Two rings cross the resting path.' : 'The resting path clears all rings.';
  const output = [`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="First 12.5 seconds of the idle flight. ${status}" xmlns="http://www.w3.org/2000/svg">`];
  function lineSegment(x1, y1, x2, y2, color, w = 1, dash = '') {
    output.push(`<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash || 'none'}" />`);
  }
  function label(pos, h, value, color, align = 'start') {
    output.push(`<text x="${pos}" y="${h}" fill="${color}" font-size="${size}" font-family="JetMono, monospace" font-weight="700" text-anchor="${align}">${value}</text>`);
  }
  const lime = '#d4ff3c', blue = '#66edff', amber = '#ff9962', muted = '#c3cfdf';
  lineSegment(left, 19, left + 26, 19, lime, 4);
  label(left + 36, 19 + size / 3, 'Rider', muted);
  lineSegment(left + 136, 9, left + 136, 29, blue, 6);
  label(left + 150, 19 + size / 3, 'Opening', muted);
  if (run.score) {
    output.push(`<circle cx="${right-62}" cy="19" r="7" fill="${amber}"/>`);
    label(right, 19 + size/3, 'Hit', muted, 'end');
  }
  for (const fraction of [0,.25,.5,.75,1]) {
    lineSegment(left, y(fraction), right, y(fraction), '#364058', 1, fraction % 1 ? '5 5' : '');
  }
  for (const time of [0, 3, 6, 9, 12]) {
    const xp = x(time);
    lineSegment(xp, top, xp, bottom, '#34405a');
    label(xp, height-13, time+'s', muted, time ? 'middle' : 'start');
  }
  const path = [];
  for (let tick = 0; tick <= limit * TICKS; tick += 3) {
    path.push(x(tick / TICKS).toFixed(2) + ',' + y(run.samples[tick]).toFixed(2));
  }
  output.push(`<polyline points="${path.join(' ')}" fill="none" stroke="${lime}" stroke-width="4" stroke-linejoin="round"/>`);
  run.g.course.forEach(([t, center, radius], i) => {
    if (t > limit) return;
    const xp = x(Math.round(t * TICKS) / TICKS);
    const hit = run.g.gates[i] > 0;
    const color = hit ? amber : blue;
    const a = y(center - radius), b = y(center + radius);
    lineSegment(xp, a, xp, b, color, 5);
    for (const h of [a,b]) lineSegment(xp-8,h,xp+8,h,color,4);
    if (hit) {
      const tick = Math.round(t * TICKS);
      output.push(`<circle cx="${xp}" cy="${y(run.samples[tick])}" r="9" fill="${amber}" stroke="#111725" stroke-width="3"/>`);
      label(xp + (compact && i === 8 ? 22 : 0), a-13, '+105', amber, i===8 ? 'end':'middle');
    }
  });
  output.push('</svg>');
  return output.join('');
}
let version = 0;
function showVersion(v) {
  version = v;
  const batch = batches[v], focus = batch[26];
  get('early').setAttribute('aria-pressed', String(v===0));
  get('shipped').setAttribute('aria-pressed', String(v===1));
  get('viz').innerHTML = renderChart(focus, get('viz').clientWidth < 630);
  get('score').textContent = focus.score + ' PTS';
  get('detail').innerHTML = v === 0
    ? 'The idle rider drifts down. Rings <b>3 and 9</b> cross the resting path and each award 105 points.'
    : 'The rider follows exactly the same path. <b>All 26 rings</b> stay above the resting position for the entire round.';
  const positive = batch.filter(r => r.score > 0).length;
  get('report').textContent = `${positive} of ${batch.length} courses awarded points for zero input. Each bar below marks one course.${positive ? ' Orange marks an undeserved score.' : ' All passed.'}`;
  get('results').innerHTML = batch.map(r => `<i class="${r.score ? 'hit' : 'pass'}"></i>`).join('');
}
get('early').addEventListener('click', () => showVersion(0));
get('shipped').addEventListener('click', () => showVersion(1));
showVersion(0);
window.addEventListener('resize', () => {
  get('viz').innerHTML = renderChart(batches[version][26], get('viz').clientWidth < 630);
});
