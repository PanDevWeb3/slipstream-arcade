// The music is a locally packaged loop. Event sounds are short, non-musical
// envelopes, instantiated on demand and stopped even when a run is aborted.
const sound = (() => {
  let ac, bus, buffer;
  const music = $('track');
  function init() {
    if (spectator || !soundOn) return;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        bus = ac.createGain();
        bus.gain.value = 0.44;
        bus.connect(ac.destination);
        buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.3), ac.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    } catch {
      /* visuals still provide every cue */
    }
  }
  function musicOn() {
    if (spectator || !soundOn || document.hidden) return;
    music.volume = 0.32;
    music.play().catch(() => {});
  }
  function musicOff() {
    music.pause();
  }
  function tone(a, b, d = 0.09, v = 0.22, type = 'sine', delay = 0) {
    if (!ac || !soundOn || spectator || ac.state !== 'running') return;
    const start = ac.currentTime + delay;
    const amp = ac.createGain();
    let src;
    if (type === 'noise') {
      src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(a, start);
      filter.frequency.exponentialRampToValueAtTime(b, start + d);
      src.connect(filter);
      filter.connect(amp);
    } else {
      src = ac.createOscillator();
      src.type = type;
      src.frequency.setValueAtTime(a, start);
      src.frequency.exponentialRampToValueAtTime(b, start + d);
      src.connect(amp);
    }
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.linearRampToValueAtTime(v, start + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + d);
    amp.connect(bus);
    src.start(start);
    src.stop(start + d + 0.01);
  }
  function effect(id, level = 0) {
    switch (id) {
      case 'nav':
        tone(620, 980, 0.09, 0.22, 'triangle');
        break;
      case 'tick':
        tone(580, 480, 0.18, 0.34);
        break;
      case 'start':
        tone(510, 1450, 0.32, 0.42);
        tone(260, 50, 0.35, 0.38);
        break;
      case 'fire':
        tone(680, 68, 0.22, 0.46, 'triangle');
        tone(4100, 340, 0.12, 0.29, 'noise');
        break;
      case 'bank':
        tone(270, 140, 0.1, 0.48);
        tone(1090, 970, 0.12, 0.19, 'triangle');
        break;
      case 'win':
        tone(800, 1600, 0.21, 0.26);
        tone(1660, 1840, 0.28, 0.2, 'sine', 0.035);
        break;
      case 'hit':
        tone(690 + level * 80, 980 + level * 70, 0.2, 0.25);
        tone(2600, 600, 0.12, 0.15, 'noise');
        break;
      case 'miss':
        tone(175, 71, 0.26, 0.37, 'triangle');
        tone(580, 82, 0.21, 0.16, 'noise');
        break;
      case 'lift':
        tone(650, 1850, 0.18, 0.075, 'noise');
        break;
      case 'scan':
        tone(920, 2450, 0.18, 0.13, 'sine');
        break;
      case 'choose':
        tone(460, 640, 0.11, 0.24);
        break;
      case 'done':
        tone(220, 64, 0.56, 0.43);
        tone(380, 1460, 0.43, 0.27, 'triangle');
        tone(4400, 270, 0.3, 0.36, 'noise');
        break;
    }
  }
  function toggle() {
    soundOn = !soundOn;
    storage.set('sound', soundOn ? 'on' : 'off');
    if (!soundOn) {
      musicOff();
      if (ac) ac.suspend().catch(() => {});
    } else {
      init();
      effect('nav');
      if (mode !== 'paused') musicOn();
    }
  }
  return { init, musicOn, musicOff, effect, toggle };
})();
