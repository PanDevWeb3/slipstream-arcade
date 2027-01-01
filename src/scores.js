// Only the ten best runs per board for one local calendar day are retained.
// A relay also competes on each individual board. No player accounts, server
// process or network connection is needed.
const maxRows = 10;
const emptyTable = (day) => ({ day, rows: [[], [], [], []], pins: [null, null, null, null] });
const cleanTag = (v) =>
  String(v)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
function wellFormed(rec, id) {
  return (
    !!rec &&
    typeof rec.tag === 'string' &&
    cleanTag(rec.tag) === rec.tag &&
    typeof rec.key === 'string' &&
    rec.key.length < 40 &&
    rec.mode === id &&
    Number.isInteger(rec.deck) &&
    rec.deck >= 0 &&
    rec.deck < DECKS.length &&
    Number.isInteger(rec.score) &&
    Array.isArray(rec.legs) &&
    rec.legs.length === (id === 3 ? 3 : 1) &&
    rec.legs.every(
      (l, j) =>
        l &&
        l.id === (id === 3 ? j : id) &&
        Array.isArray(l.events) &&
        l.events.length <= 7500 &&
        l.events.every((e) => Array.isArray(e) && e.length === 2 && e.every(Number.isFinite))
    )
  );
}
function loadTable(day) {
  try {
    const table = JSON.parse(storage.get('scores'));
    if (
      table &&
      table.day === day &&
      table.rows.length === 4 &&
      Array.isArray(table.pins) &&
      table.pins.length === 4 &&
      table.pins.every((r, i) => !r || wellFormed(r, i)) &&
      table.rows.every((a, i) => Array.isArray(a) && a.length <= maxRows && a.every((r) => wellFormed(r, i)))
    )
      return table;
  } catch {
    /* A damaged entry should not take down a booth. */
  }
  return emptyTable(day);
}
let table = loadTable(pageDay);
function topScore(i) {
  return table.rows[i][0]?.score || 0;
}
function house(i) {
  const deck = deckIndex(pageDay),
    plans = DECKS[deck][3];
  const legs = (i === 3 ? [0, 1, 2] : [i]).map((id) => {
    const leg = { id, tall: false, mirror: 0, events: plans[id] };
    leg.score = simulate(id, deck, leg).score;
    return leg;
  });
  return { mode: i, deck, tag: 'CPU', bot: true, legs, score: legs.reduce((s, l) => s + l.score, 0) };
}
function opponent(i) {
  return table.pins[i] || table.rows[i][0] || house(i);
}
let rival = null;
function targetFor(g, legs) {
  if (!rival || g.deck !== rival.deck) return;
  const saved = rival.legs.find((l) => l.id === g.id);
  if (!saved) return;
  const ghost = simulate(g.id, g.deck, saved);
  g.ghost = { tag: rival.tag, log: ghost.log, samples: ghost.samples };
  const other = rival.mode === 3 ? rival.legs.slice(0, legs.length) : [];
  g.ghost.margin = legs.reduce((n, l, i) => n + l.score - (other[i]?.score || 0), 0);
}
function paceDelta(g) {
  return g.ghost ? g.score + g.ghost.margin - paceAt(g.ghost.log, g.tick) : 0;
}
function togglePin(j) {
  const last = table.pins[tab];
  const r = table.rows[tab][j];
  table.pins[tab] = !r || last?.key === r.key ? null : r;
  commitTable();
  ranks(tab);
  notify(
    table.pins[tab] ? tr('Racing ', '对手已设为 ') + r.tag : tr('Racing today’s leader', '已恢复挑战今日榜首')
  );
}
function commitTable() {
  storage.set('scores', JSON.stringify(table));
  broadcast({ type: 'table', table, zh });
}
function insertScore(r) {
  // Do not let an abandoned round take a slot or push an earlier tie down.
  if (r.score <= 0) return 0;
  const a = table.rows[r.mode];
  const slot = a.findIndex((b) => b.score < r.score);
  const at = slot < 0 ? a.length : slot;
  a.splice(at, 0, r);
  if (a.length > maxRows) a.length = maxRows;
  return at + 1;
}
function finishScores(r) {
  if (r.duel) return { rank: 0, before: 0, record: false };
  table = loadTable(r.day);
  const before = topScore(r.mode);
  if (r.mode === 3) {
    for (const piece of r.legs) insertScore({ ...r, mode: piece.id, score: piece.score, legs: [piece] });
  }
  const rank = insertScore(r);
  commitTable();
  return { rank, before, record: r.score > before };
}
function renameRecent(name) {
  const tag = cleanTag(name);
  if (!tag || !recent) return;
  if (tag === 'CPU') {
    notify(tr('CPU is reserved for practice.', 'CPU 是练习对手的专用代号。'));
    return;
  }
  recent.data.tag = tag;
  if (recent.data.duel) return;
  for (const a of table.rows) for (const x of a) if (x.key === recent.data.key) x.tag = tag;
  for (const r of table.pins) if (r?.key === recent.data.key) r.tag = tag;
  commitTable();
}
function makeRun(id) {
  const day = DAY();
  if (day !== table.day) {
    table = loadTable(day);
    pageDay = day;
  }
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let tag;
  for (let n = 0; n < 30; n++) {
    tag = letters[Math.floor(Math.random() * letters.length)] + digits(Math.floor(Math.random() * 100));
    if (!table.rows.some((rs) => rs.some((r) => r.tag === tag))) break;
  }
  return {
    mode: id,
    tag,
    key: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    deck: deckIndex(day),
    day,
    legs: [],
    score: 0,
  };
}
function download(url, name) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
function downloadCSV() {
  const rows = ['day,game,rank,tag,score'];
  table.rows.forEach((a, i) =>
    a.forEach((r, j) => rows.push([table.day, slug[i], j + 1, r.tag, r.score].join(',')))
  );
  const url = URL.createObjectURL(new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  download(url, 'Slipstream-' + table.day + '.csv');
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
function makeCard(r = recent?.data) {
  if (!r) return;
  const m = r.mode;
  const cv = document.createElement('canvas');
  cv.width = 1080;
  cv.height = 1350;
  const c = cv.getContext('2d');
  c.fillStyle = '#0c0e17';
  c.fillRect(0, 0, 1080, 1350);
  if (m === 3) {
    for (let i = 0; i < 3; i++) {
      c.save();
      c.transform(1, 0, -0.12, 1, 42 + i * 360, 0);
      c.beginPath();
      c.rect(i === 0 ? -100 : 0, 0, i === 1 ? 352 : 454, 790);
      c.clip();
      c.transform(1, 0, 0.12, 1, 0, 0);
      cover(c, art[i], -150, 0, 640, 790, 0.5, 0.26);
      c.restore();
    }
  } else cover(c, art[m], 0, 0, 1080, 840, 0.5, 0.25);
  c.fillStyle = gradient(c, 0, 380, 0, 794, ['#0c0e1700', '#0c0e17a0', '#0c0e17']);
  c.fillRect(0, 380, 1080, 460);
  c.fillStyle = '#d4ff3c';
  c.fillRect(0, 0, 1080, 18);
  poly(c, [0, 54, 498, 54, 465, 132, 0, 132], '#0c0e17');
  textAt(c, 'SLIPSTREAM ARCADE', 52, 97, 45, '#d4ff3c', 'heavy', 'left', '', true);
  textAt(c, names[m], 70, 620, 135, '#fff', 'heavy', 'left', '#0c0e17', true);
  textAt(c, r.tag + '    /    ' + r.day, 68, 748, 38, '#f8fafc', 'mono', 'left');
  textAt(c, pretty(r.score), 64, 928, 212, colors[m], 'heavy', 'left', '', true);
  textAt(c, 'PTS', 1002, 977, 51, colors[m], 'heavy', 'right', '', true);
  line(c, 68, 1072, 1012, 1072, '#454856', 2);
  const values = m === 3 ? r.legs.map((l) => [names[l.id], pretty(l.score)]) : statLines(r.legs[0], true);
  values.forEach(([lab, val], i) => {
    textAt(c, lab.toUpperCase(), 71 + i * 328, 1148, 26, '#b3b7c7', 'mono', 'left');
    textAt(c, String(val), 71 + i * 328, 1232, 58, '#fff', 'heavy', 'left', '', true);
  });
  for (let k = 0; k < 18; k++)
    poly(c, [1080 - k * 23, 1321, 1092 - k * 23, 1321, 1079 - k * 23, 1350, 1067 - k * 23, 1350], colors[m]);
  textAt(c, 'DROP THIS PNG ON SLIPSTREAM ARCADE TO RACE ME', 70, 1313, 20, colors[m], 'mono', 'left');
  saveCard(cv, r);
}

// BroadcastChannel is same-origin only. A direct opener fallback lets the
// board run beside file:// builds in browsers that isolate local origins.
let channel = null,
  screenWindow = null,
  boardLive = null,
  lastBroadcast = 0,
  lastBoardMsg = 0,
  boardCache = '';
try {
  channel = new BroadcastChannel('slipstream-board-v3');
} catch {}
// Local documents can have separate opaque origins. A paired pop-up can
// re-introduce itself to its original player tab after that tab reloads.
function screenName(create = false) {
  try {
    const old = sessionStorage.getItem('ss4.screen');
    if (old || !create) return old;
    const key = 'slipstream-' + crypto.getRandomValues(new Uint32Array(4)).join('-');
    sessionStorage.setItem('ss4.screen', key);
    return key;
  } catch {
    return null;
  }
}
if (spectator && window.opener && (!channel || location.protocol === 'file:')) {
  setInterval(() => {
    if (!window.opener || window.opener.closed || !window.name) return;
    try {
      window.opener.postMessage(
        { ssReconnect: window.name },
        location.protocol === 'file:' ? '*' : location.origin
      );
    } catch {}
  }, 1400);
}
function broadcast(data) {
  if (channel) channel.postMessage(data);
  if (!channel || location.protocol === 'file:') {
    const dest = spectator ? window.opener : screenWindow;
    try {
      if (dest && !dest.closed)
        dest.postMessage({ ssRelay: data }, location.protocol === 'file:' ? '*' : location.origin);
    } catch {}
  }
}
function onPacket(msg) {
  if (!msg || !msg.type) return;
  if (!spectator) {
    if (msg.type === 'request') {
      broadcast({ type: 'table', table, zh });
      sendLive(true);
    }
    return;
  }
  if (msg.type === 'table') {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(msg.table?.day) ||
      !msg.table?.rows ||
      !Array.isArray(msg.table.rows) ||
      msg.table.rows.length !== 4 ||
      !msg.table.rows.every(
        (a, i) => Array.isArray(a) && a.length <= maxRows && a.every((r) => wellFormed(r, i))
      )
    )
      return;
    table = msg.table;
    if (typeof msg.zh === 'boolean') zh = msg.zh;
    boardCache = '';
  }
  if (msg.type === 'live') {
    boardLive = msg.data;
    lastBoardMsg = performance.now();
    receivePlay(boardLive);
    if (boardLive) tab = boardLive.mode;
  }
  if (msg.type === 'live' || msg.type === 'table') renderScreen();
}
if (channel) channel.onmessage = (e) => onPacket(e.data);
window.addEventListener('message', (e) => {
  if (!e.source || (location.protocol !== 'file:' && e.origin !== location.origin)) return;
  if (!spectator && !screenWindow && e.data?.ssReconnect && e.data.ssReconnect === screenName()) {
    try {
      if (e.source.opener !== window) return;
      screenWindow = e.source;
      onPacket({ type: 'request' });
    } catch {}
    return;
  }
  if (e.source !== screenWindow && e.source !== window.opener) return;
  onPacket(e.data?.ssRelay);
});
window.addEventListener('storage', (e) => {
  if (e.key !== 'ss4.scores' || run) return;
  table = loadTable(DAY());
  if (spectator) {
    boardCache = '';
    renderScreen();
  } else if (mode === 'home' && !dialog) renderHub();
});
function openScreen() {
  const next = new URL(location.href);
  next.hash = 'board';
  screenWindow = window.open(next.href, screenName(true) || 'slipstream-scoreboard');
  if (!screenWindow) notify(tr('Allow pop-ups to open the second screen.', '请允许弹出窗口来打开副屏。'));
}
function sendLive(force = false) {
  const now = performance.now();
  if (spectator || (!force && now - lastBroadcast < 120)) return;
  lastBroadcast = now;
  const r = mode === 'results' ? recent?.data : run;
  if (!r || replaying) {
    if (force) broadcast({ type: 'live', data: null });
    return;
  }
  const active = mode === 'play' || mode === 'count' || mode === 'paused';
  const total = r.score + (active ? game.score : 0);
  const left =
    mode === 'results' ? 0 : (r.mode === 3 ? 3 - r.legs.length : 1) * 30 - (active ? game.tick / TICKS : 0);
  broadcast({
    type: 'live',
    data: {
      tag: r.tag,
      mode: r.mode,
      id: game?.id,
      score: total,
      left: Math.ceil(left),
      phase: mode,
      streak: game?.streak || 0,
      rival: game?.ghost?.tag,
      duelTarget: r.duel ? (rival?.score ?? recent?.rival?.score) : undefined,
      delta: game ? paceDelta(game) : 0,
      key: r.key,
      deck: r.deck,
      mirror: game?.mirror,
      tall: game?.tall,
      tick: game?.tick,
      events: active ? game.events : [],
      aim: game?.aim,
    },
  });
}
function refreshDay() {
  if (run || recent || (spectator && boardLive)) return;
  const day = DAY();
  if (day !== pageDay) {
    pageDay = day;
    table = loadTable(day);
    if (!spectator && mode === 'home') {
      renderHub();
      if (dialog === 'ranks') ranks(tab);
    }
    if (spectator) boardCache = '';
  }
}
