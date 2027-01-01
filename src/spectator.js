// The second monitor reconstructs the game from the input tape, never a
// streamed video. Keep the renderer one packet behind to smooth jitter.
let lastPaint = 0,
  mirrorGame = null,
  mirrorView = null,
  mirrorKey = '',
  mirrorAim = 0,
  mirrorAt = 0;
function receivePlay(d) {
  if (!d || !['count', 'play', 'paused'].includes(d.phase)) {
    mirrorGame = null;
    mirrorKey = '';
    return;
  }
  if (
    !Number.isInteger(d.deck) ||
    !DECKS[d.deck] ||
    ![0, 1, 2].includes(d.id) ||
    !Array.isArray(d.events) ||
    d.events.length > 7500
  )
    return;
  const k = d.key + '-' + d.id;
  if (!mirrorGame || mirrorKey !== k || d.tick < mirrorGame.tick) {
    mirrorGame = newGame(d.id, d.deck, d.tall, d.events, true, d.mirror);
    mirrorKey = k;
  } else mirrorGame.tape = d.events;
  mirrorAt = clamp(d.tick, 0, LENGTH);
  if (Number.isFinite(d.aim)) mirrorAim = d.aim;
}
function showMirror(now) {
  if (!mirrorGame || !mirrorView || !boardLive) return;
  lastPaint = performance.now();
  const g = mirrorGame;
  const target =
    boardLive.phase === 'paused'
      ? mirrorAt
      : Math.max(0, Math.min(mirrorAt, Math.floor(mirrorAt + ((now - lastBoardMsg - 142) * TICKS) / 1000)));
  while (g.tick < target) step(g);
  if (g.id === 0 && !g.ball) g.aim = mirrorAim;
  drawGame(g, mirrorView);
}
function renderScreen() {
  if (!spectator) return;
  setLang();
  const data = boardLive;
  const m = data?.mode ?? tab;
  if (![0, 1, 2, 3].includes(m)) return;
  const id = data?.id ?? (m === 3 ? 1 : m);
  const phase = data?.phase;
  const active = !!mirrorGame && !!data && ['count', 'play', 'paused'].includes(phase);
  const duel = Number.isSafeInteger(data?.duelTarget);
  const k = [m, id, zh, data?.tag, phase, active, table.day, data?.duelTarget, data?.rival].join(',');
  if (k !== boardCache) {
    boardCache = k;
    accent(m);
    const head =
      phase === 'results'
        ? tr('Final score', '最终成绩')
        : phase === 'paused'
          ? tr('Paused', '暂停')
          : phase === 'transfer'
            ? tr('Stage complete', '单项完成')
            : phase === 'count'
              ? tr('Get ready', '准备')
              : tr('Live', '正在挑战');
    const stats = `<div class="kicker"><i class="status-light"></i>${data ? head : tr('Open challenge', '等你挑战')}</div>
        <h2>${data ? cleanTag(data.tag) : titles(m)}</h2>
        ${data ? `<div id="feedScore"></div><div id="feedStat"></div><div id="feedPace"></div>` : `<div class="invite">${m === 3 ? tr('3 games · 90 seconds', '三项接力 · 90 秒') : brief(m)}</div>`}`;
    hub.innerHTML = `<div class="spectator"><header>${logo()}<nav>${fullButton()}</nav></header>
      <div class="theater ${active ? 'casting' : ''}"><div class="broadcast">
        ${active ? '<div class="feed"><canvas id="mirror"></canvas></div>' : photo([0, 1, 2].includes(id) ? id : 1)}
        <div class="btext">${stats}</div></div>
        <div class="ladder">
          <div class="kicker">${duel ? icon('ghost', 23) + tr('Card duel · Unranked', '战绩卡对决 · 不计榜') : icon('trophy', 23) + tr('Today’s top 10', '今日前十')}</div>
          <h2>${titles(m)}</h2>
          <div class="rows">${duel ? `<div class="duel-target"><small>${tr('Target', '挑战目标')}</small><b>${cleanTag(data.rival)}</b><strong>${pretty(data.duelTarget)} PTS</strong></div>` : scoreRows(m, 10, false)}</div>
        </div>
      </div>
      ${
        data
          ? `<div class="screen-tag">${icon('bolt', 21)}${tr('Local broadcast', '本地直播')}　·　${table.day}</div>`
          : `<div class="tabs">${[0, 1, 2, 3].map((j) => button('screen-' + j, titles(j), m === j ? 'on' : '')).join('')}</div>`
      }
      </div>`;
    loadArt(hub);
    mirrorView = active ? viewFor($('mirror')) : null;
    if (active) showMirror(performance.now());
  }
  // Keep background tabs up to date even when RAF has been throttled.
  if (active && (document.hidden || performance.now() - lastPaint > 180)) showMirror(performance.now() + 142);
  if (data) {
    setText('feedScore', pretty(data.score) + ' PTS');
    setText(
      'feedStat',
      phase === 'results'
        ? titles(m)
        : titles(id) +
            '    ·    ' +
            digits(data.left) +
            's' +
            (data.streak > 1 ? '    ·    ×' + data.streak : '')
    );
    setText(
      'feedPace',
      data.rival
        ? tr('VS ', '对阵 ') + data.rival + '   ' + (data.delta > 0 ? '+' : '') + pretty(data.delta)
        : ''
    );
  }
}
window.addEventListener('resize', () => {
  if (spectator && $('mirror')) mirrorView = viewFor($('mirror'));
});
