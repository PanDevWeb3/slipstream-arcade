// A Ghost Card is an ordinary PNG with one uncompressed, versioned tEXt
// chunk. Read only this chunk. Never display uploaded image bytes or HTML.
const CARD_KEY = 'Slipstream\0';
const CARD_LIMIT = 384 * 1024;
const PNG_HEADER = [137, 80, 78, 71, 13, 10, 26, 10];
let cardRival = null;

function cardData(r) {
  return {
    v: 1,
    tag: r.tag,
    deck: r.deck,
    game: r.mode,
    score: r.score,
    legs: r.legs.map((l) => [l.tall, l.mirror, l.events]),
  };
}
// PNG's standard CRC-32 covers the chunk type and bytes. It detects damaged
// files. A card is never trusted as evidence of an event leaderboard score.
function chunkCRC(bytes) {
  let value = 0xffffffff;
  for (const c of bytes) {
    value ^= c;
    for (let i = 0; i < 8; i++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}
function cardChunk(run) {
  const encoded = new TextEncoder().encode('tEXt' + CARD_KEY + JSON.stringify(cardData(run)));
  if (encoded.length > CARD_LIMIT) throw new Error('Recording too long');
  const bytes = new Uint8Array(encoded.length + 8);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, encoded.length - 4);
  bytes.set(encoded, 4);
  view.setUint32(bytes.length - 4, chunkCRC(encoded));
  return bytes;
}
function saveCard(cv, r) {
  const err = () => notify(tr('Could not save this card.', '未能保存战绩卡。'));
  let info;
  try {
    info = cardChunk(r);
  } catch {
    err();
    return;
  }
  cv.toBlob((blob) => {
    if (!blob) {
      err();
      return;
    }
    // Insert the ancillary chunk immediately after PNG's 33-byte header.
    const file = new Blob([blob.slice(0, 33), info, blob.slice(33)], { type: 'image/png' });
    const url = URL.createObjectURL(file);
    download(url, 'Slipstream-' + slug[r.mode] + '-' + r.tag + '.png');
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    notify(tr('Drop this PNG on the home screen to race it.', '将这张 PNG 拖到首页，就能挑战本局。'));
  }, 'image/png');
}
function inspectPNG(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  if (
    buffer.byteLength < 57 ||
    !PNG_HEADER.every((v, i) => bytes[i] === v) ||
    view.getUint32(8) !== 13 ||
    view.getUint32(12) !== 0x49484452 ||
    view.getUint32(16) !== 1080 ||
    view.getUint32(20) !== 1350
  )
    return null;
  const decoder = new TextDecoder();
  let result = null,
    hasRaster = false;
  for (let pos = 33, i = 0; i < 4096 && pos + 12 <= bytes.length; i++) {
    const n = view.getUint32(pos),
      end = pos + n + 8;
    if (end + 4 > bytes.length) return null;
    const type = view.getUint32(pos + 4);
    if (
      type === 0x74455874 &&
      n <= CARD_LIMIT &&
      n > CARD_KEY.length &&
      decoder.decode(bytes.subarray(pos + 8, pos + 8 + CARD_KEY.length)) === CARD_KEY
    ) {
      if (result || view.getUint32(end) !== chunkCRC(bytes.subarray(pos + 4, end))) return null;
      result = JSON.parse(decoder.decode(bytes.subarray(pos + 8 + CARD_KEY.length, end)));
    }
    if (type === 0x49444154 && n > 0) hasRaster = true;
    if (type === 0x49454e44) return hasRaster && !n ? result : null;
    pos = end + 4;
  }
  return null;
}
function decodeRival(data) {
  if (
    !data ||
    data.v !== 1 ||
    typeof data.tag !== 'string' ||
    !/^[A-Z0-9]{1,3}$/.test(data.tag) ||
    data.tag === 'CPU' ||
    !Number.isInteger(data.deck) ||
    !DECKS[data.deck] ||
    ![0, 1, 2, 3].includes(data.game) ||
    !Number.isSafeInteger(data.score) ||
    data.score < 0 ||
    !Array.isArray(data.legs) ||
    data.legs.length !== (data.game === 3 ? 3 : 1)
  )
    return null;
  const r = { tag: data.tag, deck: data.deck, mode: data.game, legs: [], score: 0 };
  for (const raw of data.legs) {
    if (!Array.isArray(raw) || raw.length !== 3) return null;
    const [tall, mirror, events] = raw,
      id = r.mode === 3 ? r.legs.length : r.mode;
    if (
      typeof tall !== 'boolean' ||
      !Number.isInteger(mirror) ||
      mirror < 0 ||
      mirror > 255 ||
      !Array.isArray(events) ||
      events.length > 7500
    )
      return null;
    let t = -1;
    for (const e of events) {
      if (
        !Array.isArray(e) ||
        e.length !== 2 ||
        !Number.isInteger(e[0]) ||
        e[0] < 0 ||
        e[0] < t ||
        e[0] >= LENGTH
      )
        return null;
      t = e[0];
      const v = e[1];
      if (
        !Number.isFinite(v) ||
        (id === 0
          ? Math.abs(v) > 128
          : id === 1
            ? v !== 0 && v !== 1
            : !Number.isInteger(v) || v < 0 || v >= 6)
      )
        return null;
    }
    // Evaluate all input using the shipping engine. Invalid actions are
    // rejected rather than passing a partial replay through to the user.
    const { g } = simulate(id, r.deck, { events, tall, mirror });
    if (g.events.length !== events.length) return null;
    r.legs.push(saveLeg(g));
    r.score += g.score;
  }
  return r.score === data.score ? r : null;
}
function ghostMenu() {
  if (spectator || mode !== 'home') return;
  accent(3);
  showBox(
    'cards',
    `<div class="mini-top"><span class="kicker">${icon('ghost', 18)}${tr('Ghost cards', '战绩卡对决')}</span>${closeX()}</div>
    <h2>${tr('Race a scorecard', '挑战一张战绩卡')}</h2>
    <div class="card-art">${photo(1)}<div><small>GHOSTLINE</small><b>${DEMO_CARD.tag} · ${pretty(DEMO_CARD.score)}</b></div></div>
    <h3>${tr('Drop a Slipstream PNG here or open it below.', '拖入战绩卡，或点下方按钮打开。')}</h3>
    <p>${tr('Save a card after any run. It carries the controls and course so a friend can race you offline.', '结束后保存战绩卡，好友就能在另一台设备上离线挑战同一局。')}</p>
    ${button('browse', icon('down', 19) + tr('Open a PNG card', '打开 PNG 战绩卡'), 'primary')}
    ${button('sample', icon('ghost', 19) + tr('Try the demo ghost · ACE', '试玩示范对手 · ACE'), 'secondary')}
    <div class="intro-note" id="return"></div>`
  );
  idleEnd = performance.now() + 45000;
}
function launchCard(r, sample = false) {
  if (!r || spectator || mode !== 'home' || (dialog && dialog !== 'cards')) return;
  r.sample = sample;
  selectGame(r.mode, r);
}
function mayLoadCard() {
  return !spectator && mode === 'home' && (!dialog || dialog === 'cards');
}
async function loadCard(file) {
  if (!mayLoadCard() || !file) return;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('File too large');
    const ghost = decodeRival(inspectPNG(await file.arrayBuffer()));
    if (!ghost) throw new Error('Invalid card');
    launchCard(ghost);
  } catch {
    notify(
      tr(
        'Use an original Slipstream PNG card. Screenshots lose the replay.',
        '请使用游戏保存的 PNG 战绩卡原图，截图不含回放。'
      )
    );
  }
}
$('cardfile').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  loadCard(file);
});
let dropTimeout;
function stopDrop() {
  document.body.removeAttribute('data-drop');
}
window.addEventListener('dragover', (e) => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = mayLoadCard() ? 'copy' : 'none';
  if (mayLoadCard()) {
    document.body.dataset.drop = tr('Drop a ghost card to race', '松开以挑战这张战绩卡');
    clearTimeout(dropTimeout);
    dropTimeout = setTimeout(stopDrop, 300);
  }
});
window.addEventListener('drop', (e) => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  stopDrop();
  loadCard(e.dataTransfer.files[0]);
});
