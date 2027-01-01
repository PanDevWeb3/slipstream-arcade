// Physics is a fixed 120 Hz simulation. An entire replay needs only a deck,
// the court shape, and [input tick, value] pairs. Rendering never changes score.
function newGame(id, deck, tall, tape = null, quiet = false, mirror = 0) {
  const g = {
    id,
    deck,
    tall,
    mirror,
    course: DECKS[deck][id],
    tick: 0,
    score: 0,
    streak: 0,
    peak: 0,
    fx: [],
    hits: 0,
    clean: 0,
    attempts: 0,
    quiet,
    events: [],
    tape,
    cursor: 0,
    log: [],
    rumble: -100,
  };
  if (id === 0) {
    g.w = tall ? 562 : 1000;
    g.h = tall ? 760 : 510;
    g.index = -1;
    nextRack(g);
  } else if (id === 1) {
    Object.assign(g, { held: false, y: 0.5, v: 0, trail: [], index: 0, gates: [], boost: -200, edge: 0 });
  } else {
    g.wave = -1;
    newWave(g);
  }
  return g;
}
function cue(g, id, n) {
  if (!g.quiet) sound.effect(id, n);
}
function spark(g, type, x, y, value = 0) {
  g.fx.push({ type, x, y, value, at: g.tick });
}
function score(g, n) {
  g.score += n;
  g.log.push([g.tick, g.score]);
}
function chain(g) {
  g.streak++;
  g.peak = Math.max(g.peak, g.streak);
}
function act(g, value) {
  if (g.tick >= LENGTH || !Number.isFinite(value)) return false;
  if (g.id === 0) {
    if (g.ball || g.tick < g.lock) return false;
    // Store a bounded angle even after many turns of keyboard aiming.
    value = Math.round((value % TAU) * 100000) / 100000;
    g.aim = value;
    const path = bankPath(g, value);
    g.ball = { ...path, birth: g.tick, dist: 0, hit: 0, banked: false };
    g.attempts++;
    g.tries++;
    cue(g, 'fire');
  } else if (g.id === 1) {
    if (g.held === !!value) return false;
    g.held = !!value;
    if (g.held) cue(g, 'lift');
  } else {
    if (g.phase !== 'pick' || g.choice !== null || !Number.isInteger(value) || value < 0 || value >= g.n)
      return false;
    g.choice = value;
    g.attempts++;
    const p = dronePoint(g, value);
    const elapsed = (g.tick % 450) - g.pickAt;
    if (value === g.answer) {
      g.hits++;
      chain(g);
      g.response += elapsed;
      const fast = elapsed <= 66;
      if (fast) g.clean++;
      const pts = 370 + Math.round(140 * (1 - elapsed / (g.showAt - g.pickAt))) + 12 * g.streak;
      score(g, pts);
      spark(g, 'win', p.x, p.y, pts);
      cue(g, 'win');
    } else {
      g.streak = 0;
      g.rumble = g.tick;
      cue(g, 'miss');
      spark(g, 'miss', p.x, p.y);
    }
  }
  g.events.push([g.tick, value]);
  return true;
}
function step(g) {
  if (g.tick >= LENGTH) return;
  if (g.tape) {
    // A replay interpolates only the aiming guide, from rack entry toward
    // the next recorded fire angle. Hit tests use the original fire tick.
    if (g.id === 0 && g.tape[g.cursor] && !g.ball && g.tick >= g.lock) {
      const [when, to] = g.tape[g.cursor];
      const dt = when - g.tick;
      if (dt >= 0 && dt < 54) {
        const delta = Math.atan2(Math.sin(to - g.aim), Math.cos(to - g.aim));
        g.aim += delta * clamp(2 / (dt + 1));
      }
    }
    while (g.cursor < g.tape.length && g.tape[g.cursor][0] <= g.tick) act(g, g.tape[g.cursor++][1]);
  }
  g.tick++;
  if (g.id === 0) tickBank(g);
  else if (g.id === 1) tickFlight(g);
  else tickHunt(g);
  while (g.fx.length && g.tick - g.fx[0].at > 110) g.fx.shift();
}
function simulate(id, deck, rec) {
  const g = newGame(id, deck, rec.tall, rec.events, true, rec.mirror);
  const samples = [];
  const count = clamp(rec.end || LENGTH, 0, LENGTH);
  for (let i = 0; i < count; i++) {
    if (id === 1) samples.push(g.y);
    step(g);
  }
  return { score: g.score, log: g.log, samples, g };
}
function paceAt(log, tick) {
  let lo = 0,
    hi = log.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (log[mid][0] <= tick) lo = mid + 1;
    else hi = mid;
  }
  return lo ? log[lo - 1][1] : 0;
}
function saveLeg(g) {
  return {
    id: g.id,
    tall: g.tall,
    mirror: g.mirror,
    events: g.events,
    score: g.score,
    hits: g.hits,
    clean: g.clean,
    peak: g.peak,
    attempts: g.attempts,
    response: g.response || 0,
    boards: g.index || 0,
  };
}

// BANKSHOT: cast against the near rail, reflect the incident unit vector,
// and sweep the entire second segment so a fast puck cannot skip a crystal.
function nextRack(g) {
  g.index = (g.index + 1) % g.course.length;
  const [x, y, a, b, targets] = g.course[g.index];
  g.origin = { x: x * g.w, y: y * g.h };
  g.solution = Math.atan2((b - y) * g.h, (a - x) * g.w);
  g.radius = Math.min(g.w, g.h) * (g.index < 3 ? 0.061 : 0.053);
  g.targets = targets.map(([u, v]) => ({ x: u * g.w, y: v * g.h, hit: false }));
  g.aim = g.solution + (g.index % 2 ? -0.21 : 0.21);
  g.born = g.tick;
  g.lock = g.tick;
  g.tries = 0;
}
function ray(p, dx, dy, w, h) {
  const tx = Math.abs(dx) < 1e-8 ? Infinity : ((dx > 0 ? w : 0) - p.x) / dx;
  const ty = Math.abs(dy) < 1e-8 ? Infinity : ((dy > 0 ? h : 0) - p.y) / dy;
  const s = Math.min(tx, ty);
  return { x: p.x + s * dx, y: p.y + s * dy, vertical: tx < ty, s };
}
function bankPath(g, angle) {
  let dx = Math.cos(angle),
    dy = Math.sin(angle);
  const p = g.origin,
    q = ray(p, dx, dy, g.w, g.h);
  if (q.vertical) dx = -dx;
  else dy = -dy;
  const r = ray(q, dx, dy, g.w, g.h);
  const collisions = [];
  for (const target of g.targets) {
    if (target.hit) continue;
    const x = target.x - q.x,
      y = target.y - q.y;
    const along = x * dx + y * dy,
      gap = Math.abs(x * dy - y * dx);
    if (gap < g.radius + 6 && along > 0 && along < r.s) collisions.push({ target, at: q.s + along, gap });
  }
  collisions.sort((a, b) => a.at - b.at);
  return { p, q, r, total: q.s + r.s, collisions };
}
function bankPosition(path, d) {
  return d <= path.q.s
    ? mix(path.p, path.q, clamp(d / (path.q.s || 1)))
    : mix(path.q, path.r, clamp((d - path.q.s) / (path.r.s || 1)));
}
function tickBank(g) {
  const ball = g.ball;
  if (!ball) {
    if (g.lock > g.born && g.tick >= g.lock) nextRack(g);
    return;
  }
  ball.dist = ((g.tick - ball.birth) * (g.tall ? 2240 : 2580)) / TICKS;
  if (!ball.banked && ball.dist >= ball.q.s) {
    ball.banked = true;
    cue(g, 'bank');
    spark(g, 'bank', ball.q.x, ball.q.y);
  }
  for (const hit of ball.collisions) {
    if (hit.target.hit || ball.dist < hit.at) continue;
    hit.target.hit = true;
    ball.hit++;
    g.hits++;
    const pts = 50 + (ball.hit - 1) * 15;
    score(g, pts);
    cue(g, 'hit', ball.hit);
    spark(g, 'hit', hit.target.x, hit.target.y, pts);
    if (g.targets.every((t) => t.hit)) {
      chain(g);
      const perfect = ball.hit === g.targets.length;
      const bonus = (perfect ? 65 : 10) + Math.min(60, g.streak * 6);
      if (perfect) g.clean++;
      score(g, bonus);
      g.rumble = g.tick;
      spark(g, perfect ? 'sweep' : 'clear', g.w / 2, g.h * 0.35, bonus);
      cue(g, 'win');
      g.ball = null;
      g.lock = g.tick + 27;
      return;
    }
  }
  if (ball.dist >= ball.total) {
    if (!ball.hit) {
      g.streak = 0;
      cue(g, 'miss');
      spark(g, 'miss', ball.r.x, ball.r.y);
    }
    g.ball = null;
  }
}

// GHOSTLINE: bounded, damped acceleration. A gate is judged at the exact
// simulation tick where its centre crosses the bike, independent of FPS.
function tickFlight(g) {
  g.v += ((g.held ? -0.61 : 0.61) - g.v) * 0.069;
  g.y += g.v / TICKS;
  if (g.y < 0.055 || g.y > 0.945) {
    g.y = clamp(g.y, 0.055, 0.945);
    g.v = 0;
    if (!g.edge) {
      g.edge = g.tick;
      spark(g, 'edge', 0.22, g.y);
    }
  } else g.edge = 0;
  if (g.tick % 2 === 0) {
    g.trail.push(g.y);
    if (g.trail.length > 52) g.trail.shift();
  }
  if (g.index >= g.course.length) return;
  const [t, y, r] = g.course[g.index];
  if (g.tick < Math.round(t * TICKS)) return;
  const off = Math.abs(g.y - y);
  const perfect = off < r * 0.37;
  if (off <= r) {
    chain(g);
    g.hits++;
    if (perfect) {
      g.clean++;
      g.boost = g.tick;
    }
    const pts = 100 + (perfect ? 55 : 0) + Math.min(50, 5 * g.streak);
    score(g, pts);
    cue(g, perfect ? 'win' : 'hit', g.streak % 5);
    spark(g, perfect ? 'perfect' : 'hit', 0.22, y, pts);
    g.gates.push(perfect ? 2 : 1);
  } else {
    g.streak = 0;
    g.gates.push(0);
    g.rumble = g.tick;
    cue(g, 'miss');
    spark(g, 'miss', 0.22, y);
  }
  g.attempts++;
  g.index++;
}

// PHASE HUNT: ownership follows permutations, not whichever drone happens to
// be nearest the pointer. Selection becomes valid only after all passes end.
function newWave(g) {
  g.wave++;
  let [n, start, moves] = g.course[g.wave];
  // Independently mirror each round. Queue spectators see the same difficulty,
  // but a memorized list of lane numbers is no longer a reliable strategy.
  if (g.mirror & (1 << g.wave)) {
    start = n - 1 - start;
    moves = moves.map(([map, heights]) => [
      map
        .slice()
        .reverse()
        .map((dest) => n - 1 - dest),
      heights.slice().reverse(),
    ]);
  }
  g.n = n;
  g.start = start;
  g.moves = moves;
  g.answer = moves.reduce((lane, [map]) => map[lane], start);
  g.phase = 'reveal';
  g.choice = null;
  g.hover = -1;
  g.hideAt = 77;
  g.pickAt = 260;
  g.showAt = 404;
  g.local = 0;
  if (!g.wave) g.response = 0;
  if (g.tick) cue(g, 'scan');
}
function tickHunt(g) {
  if (g.tick === LENGTH) return;
  const k = g.tick % 450;
  g.local = k;
  if (!k) newWave(g);
  if (k === g.hideAt) g.phase = 'track';
  if (k === g.pickAt) {
    g.phase = 'pick';
    cue(g, 'choose');
  }
  if (k === g.showAt) {
    g.phase = 'revealEnd';
    if (g.choice === null) {
      g.streak = 0;
      cue(g, 'miss');
    }
  }
}
function dronePoint(g, i, time = g.local) {
  if (time >= g.pickAt) return { x: 0.11 + (0.78 * i) / (g.n - 1), y: 0.51 };
  const f = clamp((time - g.hideAt) / (g.pickAt - g.hideAt)) * g.moves.length;
  let lane = i,
    height = 0;
  for (let k = 0; k < g.moves.length; k++) {
    if (k >= f) break;
    const [map, up] = g.moves[k],
      u = smooth(clamp(f - k));
    height = up[lane] * 0.17 * Math.sin(Math.PI * u);
    lane = lerp(lane, map[lane], u);
  }
  return { x: 0.11 + (0.78 * lane) / (g.n - 1), y: 0.51 + height };
}
function droneRadius(g, v) {
  return Math.min(v.h * 0.096, v.w * (g.n === 3 ? 0.099 : g.n === 4 ? 0.089 : g.n === 5 ? 0.074 : 0.062));
}
function pickAt(g, x, y, v) {
  if (g.phase !== 'pick' || g.choice !== null) return -1;
  const radius = droneRadius(g, v);
  let best = -1,
    dist = Infinity;
  for (let i = 0; i < g.n; i++) {
    const p = dronePoint(g, i);
    const dx = Math.abs(p.x * v.w - x),
      dy = y - p.y * v.h;
    const d = Math.hypot(dx, dy);
    if ((d <= radius * 1.47 || (dx < radius * 1.15 && dy > 0 && dy < radius * 2.35)) && d < dist) {
      best = i;
      dist = d;
    }
  }
  return best;
}

// Only the non-ranking preview uses a demonstration player.
function demoStep(g) {
  if (g.id === 0 && !g.ball && g.tick >= g.lock) {
    const u = clamp((g.tick - g.born) / 100);
    g.aim = g.solution + 0.25 * (1 - smooth(u));
    if (u >= 1) act(g, g.solution);
  }
  if (g.id === 1 && g.tick % 10 === 0) {
    const a = g.course[Math.max(0, g.index - 1)],
      b = g.course[Math.min(g.index, 25)];
    const y = g.index
      ? lerp(a[1], b[1], smooth(clamp((g.tick / TICKS + 0.12 - a[0]) / (b[0] - a[0] || 1))))
      : b[1];
    act(g, Number(g.y + g.v * 0.1 > y));
  }
  if (g.id === 2 && g.local === g.pickAt + 54) act(g, g.answer);
  step(g);
}
