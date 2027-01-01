function langButton() {
  return button(
    'lang',
    icon('globe', 17) + (zh ? 'EN' : '中文'),
    'small lang',
    tr('Switch to Chinese', '切换为英语')
  );
}
function soundButton() {
  return button(
    'sound',
    icon(soundOn ? 'sound' : 'mute', 20),
    'small sound',
    soundOn ? tr('Mute', '静音') : tr('Enable sound', '开启声音')
  );
}
function fullButton() {
  return button(
    'full',
    icon(document.fullscreenElement ? 'shrink' : 'expand', 19),
    'small fullscreen',
    tr('Toggle fullscreen', '切换全屏')
  );
}
function setLang() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  document.title = spectator ? 'Slipstream • ' + tr('Live scores', '现场榜单') : 'Slipstream Arcade';
}
function renderHub() {
  setLang();
  accent(3);
  const high = topScore(3);
  hub.innerHTML = `<div class="lobby">
    <header>${logo()}<nav>
      ${button('ranks', icon('trophy', 18) + `<span>${tr('Leaderboard', '排行榜')}</span>`, 'small wide ranksbtn', tr('Leaderboard', '排行榜'))}
      <i class="divider"></i>
      ${soundButton()}${langButton()}${fullButton()}
    </nav></header>
    <section class="select">
      <div class="select-head">
        <h1><span class="slashes"><i></i><i></i><i></i></span>${tr('SELECT A GAME', '选择游戏')}</h1>
        <div class="duration">${icon('clock', 17)}${tr('30 SEC PER GAME', '每局 30 秒')}</div>
      </div>
      <div class="shelf">
        ${[0, 1, 2]
          .map(
            (
              i
            ) => `<button class="poster p${i}" style="--tone:${colors[i]}" data-act="select-${i}" aria-label="${titles(i)}">
          <span class="poster-in">
            ${photo(i)}
            <span class="fade"></span>
            <span class="cart"><b>0${i + 1}</b><i></i><i></i></span>
            ${topScore(i) ? `<span class="pb">${icon('trophy', 14)}${pretty(topScore(i))}</span>` : ''}
            <span class="poster-info">
              <span class="skill">${icon(keys[i], 19)}${zh ? titles(i) : skill(i)}</span>
              <span class="game-name">${names[i]}</span>
            </span>
            <span class="launch">${icon('play', 24)}</span>
          </span>
        </button>`
          )
          .join('')}
      </div>
      <button class="relay" data-act="select-3">
        <span class="relay-left"><span class="flag">${icon('flag', 38)}</span>
        <span class="relay-name">${titles(3)}</span>
        <span class="relay-sub">${tr('3 games · 90 seconds · One score', '连玩三项 · 90 秒 · 总分冲榜')}</span></span>
        <span class="relay-right">${high ? `<span class="relay-best">${icon('trophy', 17)}${pretty(high)}</span>` : ''}
         <span class="relay-cta">${tr('Start relay', '开始接力')} ${icon('arrow', 21)}</span></span>
      </button>
      <footer><span class="foot-status"><i class="status-light"></i>${storage.ok ? tr('Offline ready', '支持离线') : tr('Session scores only', '成绩仅本次有效')}</span>
      <span class="foot-hint"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> ${tr('Select', '选择')} <kbd>↵</kbd> ${tr('Relay', '接力')}</span>
      <span class="foot-tools">${button('cards', icon('ghost', 17) + tr('Ghost cards', '战绩卡对决'), 'text-btn card-entry', tr('Open a ghost card or try a demo rival', '导入战绩卡或试玩示范对手'))}
      ${button('screen', icon('watch', 17) + tr('Spectator screen', '观众副屏'), 'text-btn')}</span></footer>
    </section>
  </div>`;
  loadArt(hub);
}
function showBox(which, html, extra = '') {
  dialog = which;
  overlay.hidden = false;
  overlay.className = extra;
  overlay.innerHTML = `<section role="dialog" aria-modal="true" class="panel ${which}">${html}</section>`;
  (stage.hidden ? hub : stage).inert = true;
  loadArt(overlay);
  overlay.querySelector('.primary')?.focus({ preventScroll: true });
}
function hideBox() {
  dialog = '';
  overlay.hidden = true;
  overlay.innerHTML = '';
  hub.inert = false;
  stage.inert = false;
  idleEnd = 0;
}
function closeX() {
  return button('close', icon('close', 20), 'small close', tr('Close', '关闭'));
}
let previewGame = null,
  previewView = null,
  demoClock = 0;
function preview(i, isRelay = false) {
  pending = isRelay ? 3 : i;
  accent(i);
  const best = cardRival || opponent(pending);
  showBox(
    'intro',
    `
    <div class="mini-top">
      <span class="kicker">${icon(keys[i], 19)}${cardRival ? (cardRival.sample ? tr('Demo ghost · Unranked', '示范对手 · 不计入榜单') : tr('Card duel · Unranked', '战绩卡对决 · 不计入榜单')) : isRelay ? tr('Relay  01 / 03', '接力  01 / 03') : skill(i)}</span>
      ${closeX()}
    </div>
    <div class="intro-title"><h2>${titles(i)}</h2><span>${icon('clock', 18)}${isRelay ? '90' : '30'}s</span></div>
    <div class="illustration"><canvas id="demo" aria-hidden="true"></canvas>
      <div class="demo-badge">${tr('Demo', '演示')}</div>
    </div>
    <h3>${brief(i)}</h3>
    <p class="how">${i === 0 ? controls(0) + tr('  /  Arrow keys + space', '  /  方向键 + 空格') : controls(i)}</p>
    ${button('start', icon('play', 20) + (cardRival ? tr('Challenge ', '挑战 ') + best.tag + ' · ' + pretty(best.score) : isRelay ? tr('Start relay', '开始接力') : tr('Start game', '开始游戏')), 'primary')}
    <div class="intro-note">${
      cardRival
        ? icon('ghost', 16) +
          (isRelay ? tr('Triple Relay · 90s', '三项接力 · 90 秒') : titles(i)) +
          ' · ' +
          tr('Private duel', '独立对决')
        : best
          ? icon('ghost', 16) +
            (best.bot ? tr('House ghost', '练习对手') : tr('Race the ghost', '挑战回放对手')) +
            '  ' +
            best.tag +
            ' · ' +
            pretty(best.score)
          : isRelay
            ? tr('Bankshot  →  Ghostline  →  Phase Hunt', '折线突袭  →  逐风竞速  →  幻影追踪')
            : tr('Set the first score of the day', '拿下今天的第一个纪录')
    }</div>`
  );
  previewGame = newGame(i, cardRival?.deck ?? deckIndex(pageDay), false, null, true);
  previewView = viewFor($('demo'));
  demoClock = 0;
  drawGame(previewGame, previewView);
  idleEnd = performance.now() + 45000;
}
function hud() {
  let i = game.id;
  accent(i);
  const route = replaying
    ? tr('Replay', '回放')
    : run.mode === 3
      ? tr('Relay ', '接力 ') + '0' + (i + 1) + '/03'
      : skill(i);
  $('hud').innerHTML = `<div class="hud-left">
     ${button('pause', icon(replaying ? 'close' : 'pause', 18), 'small pause', replaying ? tr('Exit replay', '退出回放') : tr('Pause', '暂停'))}
     ${photo(i, 'portrait')}<div class="gtitle"><div class="mini">${route}</div><strong>${titles(i)}</strong></div>
   </div>
   <div class="timer">${icon('clock', 21)}<b id="secs">30.0</b></div>
   <div class="hud-right">
     <div class="streak" id="streak"></div>
     <div class="scorewrap"><span class="mini">${tr('Score', '得分')}</span><b id="pts">0</b></div>
     ${soundButton()}${fullButton()}
   </div>
   <div class="rail"><i id="bar"></i></div>`;
  loadArt($('hud'));
  $('strip').innerHTML =
    `<div id="liveStat" class="stat"></div><div id="remind">${i === 0 ? tr('Bounce once to break the crystals', '弹墙后击碎水晶') : controls(i)}</div><div id="pace"></div>`;
  $('field').setAttribute('aria-label', titles(i) + ' ' + brief(i));
  field.className = 'game' + i;
  tickHud();
}
function setText(id, s) {
  const el = $(id);
  if (el && el.textContent !== s) el.textContent = s;
}
function tickHud() {
  const g = game;
  setText('secs', (Math.ceil((LENGTH - g.tick) / 12) / 10).toFixed(1));
  setText('pts', pretty(g.score));
  setText('streak', g.streak > 1 ? '×' + g.streak + ' ' + tr('COMBO', '连击') : '');
  $('bar').style.transform = 'scaleX(' + (1 - g.tick / LENGTH) + ')';
  $('hud').classList.toggle('hurry', g.tick > LENGTH - 600);
  const metric =
    g.id === 0
      ? tr('Crystals  ', '水晶  ') + g.hits
      : g.id === 1
        ? tr('Rings  ', '穿环  ') + g.hits + '/26'
        : tr('Wave  ', '追踪  ') + (g.wave + 1) + '/8';
  setText('liveStat', metric);
  const pace = $('pace');
  if (g.ghost) {
    const delta = paceDelta(g);
    const txt = tr('VS ', '对阵 ') + g.ghost.tag + '  ' + (delta >= 0 ? '+' : '') + pretty(delta);
    setText('pace', txt);
    pace.className = delta < 0 ? 'minus' : 'plus';
  } else {
    setText('pace', replaying ? tr('Replay · ', '回放 · ') + run.tag : tr('Player ', '玩家 ') + run.tag);
    pace.className = '';
  }
}
function statLines(l, forceEN = false) {
  const str = (en, cn) => (forceEN ? en : tr(en, cn));
  if (l.id === 0)
    return [
      [str('Crystals', '击碎水晶'), l.hits],
      [str('Clean banks', '一发全中'), l.clean],
      [str('Best combo', '最大连击'), l.peak],
    ];
  if (l.id === 1)
    return [
      [str('Rings', '穿环'), l.hits + '/26'],
      [str('Centers', '正中心'), l.clean],
      [str('Best combo', '最大连击'), l.peak],
    ];
  return [
    [str('Locks', '锁定成功'), l.hits + '/8'],
    [str('Avg. lock', '平均反应'), l.hits ? Math.round((l.response / l.hits / TICKS) * 1000) + ' ms' : '—'],
    [str('Best combo', '最大连击'), l.peak],
  ];
}
function pausePanel() {
  showBox(
    'pause-menu',
    `<div class="kicker">${icon('pause', 16)}${titles(game.id)}</div>
    <h2>${tr('Paused', '已暂停')}</h2>
    <h3>${brief(game.id)}</h3>
    <p>${controls(game.id)}</p>
    ${button('resume', icon('play', 18) + tr('Resume', '继续游戏'), 'primary')}
    ${button('quit', icon('back', 19) + tr('End run & exit', '结束本局并退出'), 'secondary')}
    <div class="intro-note" id="return"></div>`
  );
  idleEnd = performance.now() + 45000;
}
function handoff(i) {
  accent(i);
  const l = run.legs.at(-1);
  showBox(
    'handoff',
    `<div class="kicker">${icon('save', 17)}${titles(l.id)}  +${pretty(l.score)}</div>
    <div class="up-next">${photo(i)}<h2>${titles(i)}</h2></div>
    <h3>${brief(i)}</h3><p>${controls(i)}</p>
    ${button('next', tr('Up next', '下一项') + '  <b id="transfer">5</b>' + icon('arrow', 22), 'primary')}`
  );
}
function finishPanel() {
  const { data: r, rank, record, before } = recent,
    m = r.mode;
  accent(m);
  const info = m === 3 ? r.legs.map((l) => [titles(l.id), pretty(l.score)]) : statLines(r.legs[0]);
  const ribbon = r.duel
    ? r.score === recent.rival.score
      ? tr('Tied the ghost', '对决平分')
      : r.score > recent.rival.score
        ? tr('Ghost beaten', '挑战成功')
        : tr('Ghost wins', '对手领先')
    : record
      ? tr('New daily best', '刷新今日纪录')
      : rank > 0 && rank <= 10
        ? tr('Daily rank #', '今日排名 #') + rank
        : tr('Run complete', '挑战完成');
  const diff = recent.rival ? r.score - recent.rival.score : 0;
  const note = recent.rival
    ? tr('vs ', '对阵 ') + recent.rival.tag + '  ' + (diff > 0 ? '+' : '') + pretty(diff)
    : record
      ? before > 0
        ? '+' + pretty(r.score - before) + tr(' over the previous best', ' 超越上一纪录')
        : tr('First score of the day', '今日首个纪录')
      : before > 0
        ? tr('Top score ', '最高分 ') + pretty(before)
        : '';
  showBox(
    'result',
    `
    <div class="result-banner b${m}">
      ${m === 3 ? [0, 1, 2].map((i) => photo(i)).join('') : photo(m)}
      <div class="result-fade"></div>
      <div class="summary"><div class="kicker">${icon('trophy', 19)}${ribbon}</div>
      <h2>${pretty(r.score)} <small>PTS</small></h2>
      <span>${titles(m)}${r.duel ? tr(' · Unranked', ' · 不上榜') : ''}${note ? '　·　' + note : ''}</span></div>
      ${closeX()}
    </div>
    <div class="breakdown">${info.map(([lab, val]) => `<div><small>${lab}</small><b>${val}</b></div>`).join('')}</div>
    <div class="tagline"><span>${tr('Arcade tag', '玩家代号')}</span>
       <label class="edit">${icon('edit', 15)}<input id="name" maxlength="3" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${tr('Arcade tag, three letters or numbers', '玩家代号，最多三位英文或数字')}" value="${r.tag}"></label>
       ${button('card', icon('down', 17) + tr('Save ghost card', '保存战绩卡'), 'text-btn')}
    </div>
    <div class="actions">
       ${button('again', icon('repeat', 19) + tr('Play again', '再来一局'), 'primary')}
       ${button('home', icon('back', 19) + tr('Next player', '下一位玩家'), 'secondary')}
    </div>
    <div class="actions compact">
      ${button('review', icon('play', 15) + tr('Watch replay', '本局回放'), 'text-btn')}
      ${button('ranks', icon('trophy', 16) + tr('Leaderboard', '排行榜'), 'text-btn')}
    </div>
    <div class="intro-note" id="return"></div>`
  );
  idleEnd = performance.now() + 25000;
  const input = $('name');
  input.onfocus = () => input.select();
  input.oninput = () => {
    input.value = cleanTag(input.value);
    renameRecent(input.value);
    sendLive(true);
  };
  input.onblur = () => {
    input.value = r.tag;
  };
}
function scoreRows(i, limit = maxRows, withReplay = true) {
  const a = table.rows[i].slice(0, limit);
  if (!a.length)
    return `<div class="empty">${icon('trophy', 50)}<strong>${tr('First place is open', '等你来拿第一')}</strong>
    <span>${tr('Finish a run to set the first score.', '完成挑战，留下今天的第一个成绩。')}</span>
    ${withReplay ? button('select-' + i, icon('play', 18) + tr('Play now', '立即挑战'), 'primary') : ''}</div>`;
  return a
    .map(
      (r, j) => `<div class="row place${j} ${r.key === recent?.data.key ? 'active' : ''}">
    <span class="rank">${digits(j + 1)}</span>
    <strong>${r.tag}</strong>
    <span class="row-score">${pretty(r.score)}</span>
    ${withReplay ? button('savecard-' + j, icon('down', 16), 'small', tr('Save ghost card', '保存战绩卡') + ' ' + r.tag) : ''}
    ${withReplay ? button('pin-' + j, icon('ghost', 17), 'small ghostbtn ' + (table.pins[i]?.key === r.key ? 'pinned' : ''), tr('Set or clear rival', '设为对手或取消') + ' ' + r.tag) : ''}
    ${withReplay ? button('replay-' + j, icon('play', 14), 'small', tr('Watch replay', '观看回放') + ' ' + r.tag) : ''}</div>`
    )
    .join('');
}
function ranks(i) {
  tab = i;
  accent(i);
  showBox(
    'ranks',
    `<div class="mini-top"><div class="kicker">${icon('trophy', 19)}${storage.ok ? tr('Local · Today', '本机 · 今日') : tr('Session only', '本次会话')}　${table.day}</div>${closeX()}</div>
    <h2>${tr('Leaderboard', '排行榜')}</h2>
    <div class="tabs">${[0, 1, 2, 3].map((k) => button('tab-' + k, titles(k), i === k ? 'on' : '')).join('')}</div>
    ${table.rows[i].length ? (table.pins[i] ? button('pin-off', icon('ghost', 16) + tr('Pinned rival ', '固定对手 ') + table.pins[i].tag + ' · ' + tr('Unpin', '取消固定'), 'pin-note pinned') : `<div class="pin-note">${icon('ghost', 16)}${tr('Pin a rival to race their run instead of the leader.', '点击幽灵图标，固定挑战一位玩家。')}</div>`) : ''}
    <div class="rows">${scoreRows(i)}</div>
    <div class="rank-actions">${button('screen', icon('watch', 17) + tr('Spectator screen', '观众副屏'), 'text-btn')}
       ${button('csv', icon('down', 16) + 'CSV', 'text-btn')}
       ${button('reset', tr('Clear scores', '清空成绩'), 'text-btn danger')}
    </div>`
  );
  idleEnd = performance.now() + 60000;
}
function resetBox() {
  showBox(
    'reset',
    `<h2>${tr('Clear scores?', '清空成绩？')}</h2>
    <h3>${tr('All four boards and today’s replays on this device will be erased.', '将清空本机今天的四张榜单和所有回放。')}</h3>
    ${button('cancel-reset', tr('Keep scores', '保留成绩'), 'primary')}
    <button type="button" class="secondary danger" data-act="erase" disabled>${tr('Clear everything', '确认清空')}</button>`
  );
  idleEnd = performance.now() + 24000;
  setTimeout(() => {
    const b = overlay.querySelector('[data-act="erase"]');
    if (b) b.disabled = false;
  }, 1500);
}
