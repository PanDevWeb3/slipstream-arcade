// Deterministic integration tests for the production simulation.
// Run from the repo root after python3 tools/build.py. No npm installation.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const file = fs.readFileSync('build/index.html', 'utf8');
const deck = JSON.parse(file.match(/const DECKS = (.*);/)[1]);
const shared = fs.readFileSync('src/shared.js', 'utf8');
const engine = fs.readFileSync('src/engine.js', 'utf8');
const logic =
  shared.slice(shared.indexOf('const TAU'), shared.indexOf('const motion')) +
  shared.slice(shared.indexOf('const TICKS'), shared.indexOf('let mode')) +
  '\n' +
  engine;
const { newGame, act, step, bankPath, nextRack, saveLeg, simulate, demoStep, pickAt, dronePoint, LENGTH } =
  new Function(
    'DECKS',
    logic +
      ';return {newGame, act, step, bankPath, nextRack, saveLeg, simulate, demoStep, pickAt, dronePoint, LENGTH}'
  )(deck);
// Round-trip the versioned, local replay data independently of a browser.
const cards = fs.readFileSync('src/cards.js', 'utf8');
const { decodeRival, cardData } = new Function(
  'DECKS',
  logic + '\n' + cards.slice(0, cards.indexOf('function ghostMenu')) + ';return {decodeRival,cardData}'
)(deck);
const demo = JSON.parse(file.match(/const DEMO_CARD = (.*);/)[1]);
assert.equal(decodeRival(demo).score, 3785);
assert.equal(decodeRival({ ...demo, score: demo.score + 1 }), null);
assert.equal(decodeRival({ ...demo, tag: 'not a tag' }), null);
assert.equal(decodeRival({ ...demo, deck: deck.length }), null);
assert.equal(decodeRival({ ...demo, legs: [[false, 0, [[3600, 1]]]] }), null);
assert.equal(
  decodeRival({
    ...demo,
    legs: [
      [
        false,
        0,
        [
          [0, 1],
          [3, 1],
        ],
      ],
    ],
  }),
  null
);
assert.equal(
  decodeRival({
    ...demo,
    legs: [
      [
        false,
        0,
        [
          [1, 1],
          [0, 0],
        ],
      ],
    ],
  }),
  null
);
const start = Date.now();
let sessions = 0,
  racks = 0;
const min = [1e9, 1e9, 1e9],
  max = [0, 0, 0];
function verify(g) {
  const saved = saveLeg(g),
    res = simulate(g.id, g.deck, saved);
  assert.deepEqual(saveLeg(res.g), saved);
  assert.deepEqual(res.log, g.log);
  const run = { tag: 'T7', mode: g.id, deck: g.deck, score: g.score, legs: [saved] };
  const data = JSON.parse(JSON.stringify(cardData(run)));
  const fromCard = decodeRival(data);
  assert.deepEqual(fromCard, run);
  assert.ok(g.fx.length < 16);
  if (g.score > 0) {
    min[g.id] = Math.min(min[g.id], g.score);
    max[g.id] = Math.max(max[g.id], g.score);
  }
  sessions++;
}
for (let d = 0; d < deck.length; d++) {
  const plans = deck[d][3];
  const pilot = simulate(1, d, { tall: false, events: plans[1] });
  assert.equal(pilot.score, plans[3]);
  assert.ok(Math.abs(pilot.score - 2050) < 250);
  assert.equal(simulate(0, d, { tall: false, events: plans[0] }).g.clean, 9);
  assert.equal(simulate(2, d, { tall: false, events: plans[2] }).g.hits, 4);
  for (const tall of [false, true]) {
    const g = newGame(0, d, tall, null, true);
    for (let j = 0; j < 48; j++) {
      const path = bankPath(g, g.solution);
      assert.ok(path.q.s > 0);
      assert.ok(path.r.s > 0);
      assert.equal(path.collisions.length, g.targets.length);
      for (const hit of path.collisions) assert.ok(hit.gap < 0.15);
      racks++;
      nextRack(g);
    }
    for (let i = 0; i < 3; i++) {
      let game = newGame(i, d, tall, null, true);
      for (let k = 0; k < LENGTH; k++) step(game);
      assert.equal(game.score, 0);
      verify(game);
      game = newGame(i, d, tall, null, true, tall ? 255 : 0);
      for (let k = 0; k < LENGTH; k++) demoStep(game);
      if (i === 0) {
        assert.ok(game.clean >= 15);
        assert.equal(game.attempts - game.clean <= 1, true);
      }
      if (i === 1) assert.ok(game.hits >= 24);
      if (i === 2) assert.equal(game.hits, 8);
      verify(game);
      // A noisy input stream including repeats during lockouts.
      game = newGame(i, d, tall, null, true, (d * 711) & 255);
      for (let k = 0; k < LENGTH; k++) {
        if (k % 11 === 0) act(game, i === 0 ? k * 0.473 : i === 1 ? (k % 3 ? 0 : 1) : k % 6);
        step(game);
      }
      verify(game);
    }
    const hunt = newGame(2, d, tall, null, true, (151 * d + 11) & 255);
    const v = tall ? { w: 640, h: 1140 } : { w: 1310, h: 640 };
    for (let k = 0; k < LENGTH; k++) {
      if (hunt.local === 240) assert.equal(act(hunt, hunt.answer), false);
      if (hunt.local === 260) {
        const a = dronePoint(hunt, hunt.start, 259.999),
          b = dronePoint(hunt, hunt.answer);
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 0.0001);
        assert.equal(pickAt(hunt, a.x * v.w, a.y * v.h, v), hunt.answer);
        assert.equal(act(hunt, hunt.answer), true);
        assert.equal(act(hunt, hunt.answer), false);
      }
      step(hunt);
    }
    assert.equal(hunt.hits, 8);
    assert.equal(hunt.peak, 8);
    verify(hunt);
  }
}
console.log(
  JSON.stringify({
    decks: deck.length,
    racks,
    sessions,
    replays: sessions,
    cards: sessions,
    min,
    max,
    ms: Date.now() - start,
  })
);
