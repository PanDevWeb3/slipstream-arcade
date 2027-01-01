let countdownTime = 0,
  transferTime = 0,
  tickSound = 0,
  simIndex = 0;
let returnTo = '',
  boardCycle = 0,
  prevDim = 0,
  pauseOrigin = 'play';
function clearControls() {
  holdKey = false;
  aimKeys = 0;
  fineAim = false;
  touchId = null;
  if (game?.id === 1 && game.held && !replaying && game.tick < LENGTH) act(game, 0);
}
function home() {
  cardRival = null;
  hideBox();
  mode = 'home';
  clearControls();
  rival = null;
  game = null;
  replaying = false;
  run = null;
  recent = null;
  previewGame = null;
  pageDay = DAY();
  table = loadTable(pageDay);
  lastInput = performance.now();
  stage.hidden = true;
  hub.hidden = false;
  $('countdown').hidden = true;
  renderHub();
  sendLive(true);
  sound.musicOff();
}
function exitReplay() {
  const was = returnTo;
  replaying = false;
  run = null;
  game = null;
  mode = 'home';
  hideBox();
  stage.hidden = true;
  hub.hidden = false;
  renderHub();
  sound.musicOff();
  if (was === 'results') {
    mode = 'results';
    finishPanel();
  } else {
    if (recent) mode = 'results';
    ranks(tab);
  }
}
function selectGame(id, guest = null) {
  if (mode !== 'home') home();
  cardRival = guest;
  pending = id;
  preview(id === 3 ? 0 : id, id === 3);
}
function startRun(id) {
  hideBox();
  recent = null;
  replaying = false;
  run = makeRun(id);
  if (cardRival?.mode === id) {
    run.deck = cardRival.deck;
    run.duel = true;
    rival = cardRival;
  } else {
    cardRival = null;
    rival = opponent(id);
  }
  simIndex = 0;
  prepareLeg(id === 3 ? 0 : id);
}
function playBack(r, from) {
  if (!r) return;
  hideBox();
  returnTo = from;
  replaying = true;
  run = r;
  simIndex = 0;
  prepareLeg(r.legs[0].id);
}
function prepareLeg(id) {
  hideBox();
  clearControls();
  mode = 'count';
  stage.hidden = false;
  hub.hidden = true;
  previewGame = null;
  const rec = replaying ? run.legs[simIndex] : null;
  const tall = rec?.tall ?? innerHeight > innerWidth;
  const mirror = rec?.mirror ?? (id === 2 ? Math.floor(Math.random() * 256) : 0);
  game = newGame(id, run.deck, tall, rec?.events || null, false, mirror);
  if (!rec) targetFor(game, run.legs);
  hud();
  view = viewFor(field);
  field.focus({ preventScroll: true });
  drawGame(game, view);
  sound.init();
  sound.musicOn();
  if (replaying) {
    mode = 'play';
    lag = 0;
    lastFrame = performance.now();
    $('countdown').hidden = true;
  } else beginCount(2.1);
  sendLive(true);
}
function beginCount(seconds) {
  mode = 'count';
  lag = 0;
  tickSound = 0;
  lastFrame = performance.now();
  countdownTime = seconds;
  $('countdown').hidden = false;
  updateCount();
}
function updateCount() {
  let f = Math.ceil(countdownTime / 0.7 - 0.00001);
  if (countdownTime <= 0) {
    mode = 'play';
    $('countdown').hidden = true;
    sound.effect('start');
    lag = 0;
    if (game.id === 1 && (touchId !== null || holdKey)) act(game, 1);
    return;
  }
  if (f !== tickSound) {
    tickSound = f;
    sound.effect('tick');
    $('countdown').innerHTML =
      `<b>${f}</b><span>${game.id === 0 ? tr('Bounce off a rail', '先弹墙，再击碎水晶') : game.id === 1 ? tr('Hold to rise', '按住上升') : tr('Track the gold drone', '盯住金色无人机')}</span>`;
  }
}
function endLeg() {
  clearControls();
  if (replaying) {
    simIndex++;
    if (simIndex < run.legs.length) prepareLeg(run.legs[simIndex].id);
    else exitReplay();
    return;
  }
  sound.effect('done');
  run.legs.push(saveLeg(game));
  run.score += game.score;
  if (run.mode === 3 && run.legs.length < 3) {
    mode = 'transfer';
    transferTime = 5;
    handoff(game.id + 1);
    sendLive(true);
  } else {
    mode = 'results';
    const notes = finishScores(run);
    recent = { ...notes, data: run, rival: rival ? { tag: rival.tag, score: rival.score } : null };
    run = null;
    finishPanel();
    sendLive(true);
  }
}
function pause() {
  if (replaying) {
    exitReplay();
    return;
  }
  if (!['count', 'play'].includes(mode)) return;
  pauseOrigin = mode;
  mode = 'paused';
  clearControls();
  $('countdown').hidden = true;
  sound.musicOff();
  pausePanel();
  sendLive(true);
}
function resume() {
  hideBox();
  sound.init();
  sound.musicOn();
  beginCount(pauseOrigin === 'count' ? 2.1 : 1.4);
  field.focus({ preventScroll: true });
}
function exitDialog() {
  if (dialog === 'ranks' && recent) {
    finishPanel();
    return;
  }
  if (dialog === 'pause-menu') {
    resume();
    return;
  }
  if (dialog === 'reset') {
    ranks(tab);
    return;
  }
  if (dialog === 'handoff') {
    home();
    return;
  }
  if (dialog === 'intro' || dialog === 'ranks' || dialog === 'cards') {
    cardRival = null;
    hideBox();
    accent(3);
    previewGame = null;
    return;
  }
  if (dialog === 'result') home();
}
function updateToggles() {
  document.querySelectorAll('.small.sound').forEach((b) => (b.outerHTML = soundButton()));
  document.querySelectorAll('.small.fullscreen').forEach((b) => (b.outerHTML = fullButton()));
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else if (document.documentElement.webkitRequestFullscreen)
      document.documentElement.webkitRequestFullscreen();
    else throw new Error('fullscreen');
  } catch {
    notify(tr('Fullscreen is unavailable in this browser.', '当前浏览器不支持全屏。'));
  }
}
document.addEventListener('fullscreenchange', updateToggles);
function operate(action) {
  lastInput = performance.now();
  if (dialog === 'result') idleEnd = lastInput + 25000;
  if (action !== 'sound' && !spectator) {
    sound.init();
    sound.effect('nav');
  }
  const [kind, str] = action.split('-'),
    i = Number(str);
  switch (kind) {
    case 'select':
      selectGame(i);
      break;
    case 'home':
    case 'quit':
      home();
      break;
    case 'close':
      exitDialog();
      break;
    case 'start':
      startRun(pending);
      break;
    case 'again':
      startRun(recent.data.mode);
      break;
    case 'next':
      if (mode === 'transfer') prepareLeg(game.id + 1);
      break;
    case 'screen':
      if (spectator) {
        tab = i;
        boardCycle = performance.now();
        renderScreen();
      } else openScreen();
      break;
    case 'pause':
      pause();
      break;
    case 'resume':
      resume();
      break;
    case 'ranks':
      ranks(recent?.data.mode ?? 3);
      break;
    case 'tab':
      ranks(i);
      break;
    case 'reset':
      resetBox();
      break;
    case 'pin':
      togglePin(i);
      break;
    case 'cancel':
      ranks(tab);
      break;
    case 'erase':
      cardRival = null;
      table = emptyTable(DAY());
      commitTable();
      recent = null;
      mode = 'home';
      game = null;
      hub.hidden = false;
      stage.hidden = true;
      renderHub();
      ranks(tab);
      sendLive(true);
      break;
    case 'replay':
      playBack(table.rows[tab][i], 'ranks');
      break;
    case 'review':
      playBack(recent.data, 'results');
      break;
    case 'cards':
      ghostMenu();
      break;
    case 'browse':
      idleEnd = performance.now() + 60000;
      $('cardfile').click();
      break;
    case 'sample':
      launchCard(decodeRival(DEMO_CARD), true);
      break;
    case 'savecard':
      makeCard(table.rows[tab][i]);
      break;
    case 'card':
      makeCard();
      break;
    case 'csv':
      downloadCSV();
      break;
    case 'lang':
      zh = !zh;
      storage.set('lang', zh ? 'zh' : 'en');
      renderHub();
      broadcast({ type: 'table', table, zh });
      break;
    case 'sound':
      sound.toggle();
      updateToggles();
      break;
    case 'full':
      fullscreen();
      break;
  }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (b && !b.disabled) operate(b.dataset.act);
  else if (ev.target === overlay && ['intro', 'ranks', 'reset', 'cards'].includes(dialog)) exitDialog();
});
document.addEventListener('keydown', (ev) => {
  lastInput = performance.now();
  if (dialog === 'result') idleEnd = lastInput + 25000;
  const key = ev.key.toLowerCase();
  if (ev.target.tagName === 'INPUT') {
    if (key === 'enter' || key === 'escape') {
      ev.preventDefault();
      ev.target.blur();
    }
    return;
  }
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (key === 'shift') fineAim = true;
  if (ev.repeat) {
    if ([' ', 'enter', 'arrowleft', 'arrowright'].includes(key)) ev.preventDefault();
    return;
  }
  if (key === 'f') {
    fullscreen();
    return;
  }
  if (key === 'm' && !spectator) {
    operate('sound');
    return;
  }
  if (spectator) return;
  if (key === 'g' && mode === 'home' && !dialog) {
    ghostMenu();
    return;
  }
  if (key === 'escape' || key === 'p') {
    ev.preventDefault();
    if (dialog) {
      if (key === 'escape' || mode === 'paused') exitDialog();
    } else pause();
    return;
  }
  if (key === 'tab' && dialog) {
    const bs = [...overlay.querySelectorAll('input,button:not(:disabled)')];
    if (
      (ev.shiftKey && (document.activeElement === bs[0] || !overlay.contains(document.activeElement))) ||
      (!ev.shiftKey && document.activeElement === bs.at(-1))
    ) {
      ev.preventDefault();
      bs[ev.shiftKey ? bs.length - 1 : 0]?.focus();
    }
  }
  if (
    (key === ' ' || key === 'enter') &&
    ev.target.closest('button') &&
    ((mode !== 'play' && mode !== 'count') || ev.target.matches(':focus-visible'))
  )
    return;
  if (key === ' ' || key === 'enter') {
    ev.preventDefault();
    if (dialog === 'intro') operate('start');
    else if (dialog === 'result') operate('again');
    else if (dialog === 'pause-menu') operate('resume');
    else if (dialog === 'handoff') operate('next');
    else if (!dialog && mode === 'home') operate('select-3');
    else if (game && !replaying && ['play', 'count'].includes(mode)) {
      if (game.id === 0 && mode === 'play') act(game, game.aim);
      if (game.id === 1) {
        holdKey = true;
        if (mode === 'play') act(game, 1);
      }
    }
    return;
  }
  if (!dialog && mode === 'home' && ['1', '2', '3'].includes(key)) operate('select-' + (Number(key) - 1));
  if (!game || replaying || !['play', 'count'].includes(mode)) return;
  if (game.id === 0 && ['arrowleft', 'arrowright'].includes(key)) {
    ev.preventDefault();
    aimKeys = key === 'arrowleft' ? -1 : 1;
  }
  if (game.id === 2 && mode === 'play' && /^[1-6]$/.test(key)) act(game, Number(key) - 1);
});
window.addEventListener('keyup', (ev) => {
  if (ev.key === 'Shift') fineAim = false;
  if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') aimKeys = 0;
  if (ev.key === ' ' || ev.key === 'Enter') {
    holdKey = false;
    if (!replaying && mode === 'play' && game?.id === 1 && touchId === null) act(game, 0);
  }
});
function pointer(e) {
  const b = field.getBoundingClientRect();
  return [((e.clientX - b.left) * view.w) / b.width, ((e.clientY - b.top) * view.h) / b.height];
}
function pointMove(e) {
  if (!game || replaying || !['play', 'count'].includes(mode)) return;
  if (touchId !== null && e.pointerId !== touchId) return;
  const [x, y] = pointer(e);
  if (game.id === 0 && !game.ball) game.aim = bankAngle(game, view, x, y);
  if (game.id === 2) game.hover = pickAt(game, x, y, view);
}
field.addEventListener('pointermove', pointMove);
field.addEventListener('pointerdown', (e) => {
  if (replaying || !game || !['play', 'count'].includes(mode) || e.button !== 0 || touchId !== null) return;
  e.preventDefault();
  field.focus({ preventScroll: true });
  lastInput = performance.now();
  touchId = e.pointerId;
  field.setPointerCapture(touchId);
  pointMove(e);
  if (mode !== 'play') return;
  if (game.id === 1) act(game, 1);
  if (game.id === 2 && game.hover !== -1) act(game, game.hover);
});
function release(e) {
  if (e.pointerId !== touchId) return;
  touchId = null;
  if (!game || mode !== 'play' || replaying) return;
  if (game.id === 0 && e.type === 'pointerup') {
    pointMove(e);
    act(game, game.aim);
  }
  if (game.id === 1 && !holdKey) act(game, 0);
}
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  field.addEventListener(event, release);
field.addEventListener('contextmenu', (e) => e.preventDefault());
field.addEventListener('dragstart', (e) => e.preventDefault());
window.addEventListener('blur', () => {
  if (!spectator && ['play', 'count'].includes(mode) && !replaying) pause();
  else clearControls();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (!replaying && ['play', 'count'].includes(mode)) pause();
    sound.musicOff();
  } else {
    lastFrame = performance.now();
    if (!spectator && ['play', 'count', 'transfer'].includes(mode)) sound.musicOn();
    if (spectator) broadcast({ type: 'request' });
  }
});
function resize() {
  if (game && !stage.hidden) {
    view = viewFor(field);
    drawGame(game, view);
  }
  if (dialog === 'intro') previewView = viewFor($('demo'));
}
new ResizeObserver(resize).observe($('viewport'));
window.addEventListener('resize', resize);
function frame(now) {
  const elapsed = lastFrame ? Math.max(0, (now - lastFrame) / 1000) : 0;
  lastFrame = now;
  if (now > messageUntil && !$('toast').hidden) $('toast').hidden = true;
  if (now >= prevDim) {
    prevDim = now + 1500;
    refreshDay();
  }
  if (spectator) {
    showMirror(now);
    if (boardLive && now - lastBoardMsg > 4800) {
      boardLive = null;
      boardCache = '';
      renderScreen();
    }
    if (!boardLive && now - boardCycle > 9000) {
      boardCycle = now;
      tab = (tab + 1) % 4;
      renderScreen();
    }
    return;
  }
  if (idleEnd && mode !== 'play') {
    if (now > idleEnd) {
      home();
      return;
    }
    if ($('return'))
      setText('return', tr('Game select in ', '返回选关倒计时 ') + Math.ceil((idleEnd - now) / 1000) + 's');
  }
  if (dialog === 'intro' && previewGame) {
    demoClock += Math.min(elapsed, 0.15) * TICKS;
    if (demoClock > 1400) {
      previewGame = newGame(previewGame.id, previewGame.deck, false, null, true);
      demoClock = 0;
    }
    while (previewGame.tick < Math.floor(demoClock)) demoStep(previewGame);
    drawGame(previewGame, previewView);
  }
  if (mode === 'home') return;
  if (mode === 'count') {
    countdownTime -= Math.min(elapsed, 0.15);
    if (game.id === 0 && aimKeys) game.aim += aimKeys * elapsed * (fineAim ? 0.47 : 2.3);
    drawGame(game, view);
    updateCount();
  } else if (mode === 'play') {
    if (elapsed > 0.9 && !replaying) {
      pause();
      return;
    }
    lag += Math.min(0.8, elapsed) * TICKS;
    while (lag >= 1 && game.tick < LENGTH) {
      if (!replaying && aimKeys && game.id === 0 && !game.ball)
        game.aim += (aimKeys * (fineAim ? 0.47 : 2.3)) / TICKS;
      step(game);
      lag--;
    }
    drawGame(game, view);
    tickHud();
    if (game.tick >= LENGTH) endLeg();
  } else if (mode === 'transfer' && !document.hidden) {
    transferTime -= Math.min(0.3, elapsed);
    setText('transfer', String(Math.ceil(transferTime)));
    if (transferTime <= 0) prepareLeg(game.id + 1);
  }
  sendLive();
}
function loop(now) {
  frame(now);
  requestAnimationFrame(loop);
}
function boot() {
  if (spectator) {
    mode = 'screen';
    tab = 3;
    renderScreen();
    broadcast({ type: 'request' });
  } else {
    home();
    const id = slug.indexOf(urlMode);
    if (id >= 0) selectGame(id);
    else if (urlMode === 'duel') launchCard(decodeRival(DEMO_CARD), true);
    else if (urlMode === 'cards') ghostMenu();
  }
  requestAnimationFrame(loop);
}
boot();
