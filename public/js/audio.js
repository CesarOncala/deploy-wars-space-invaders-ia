'use strict';
// Gerenciador de audio: usa arquivos de AUDIO_CONFIG e cai para sintese Web Audio se falharem.
(function () {
  const cfg = window.AUDIO_CONFIG || {};
  const SFX = ['playerShoot', 'asteroidExplode', 'playerDamage', 'milestone100',
    'spreadShoot', 'nuke', 'pickup', 'pickupLaser', 'pickupFlame', 'waveClear'];
  const LOOPS = ['laserLoop', 'flameLoop']; // sons continuos (laser e lanca-chamas)
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  const state = {
    sfxMuted: store.get('sw.sfxMuted', false),
    bgmMuted: store.get('sw.bgmMuted', false),
    sfxVol: store.get('sw.sfxVol', 0.7),
    bgmVol: store.get('sw.bgmVol', 0.4),
  };
  const files = {}; // nome -> HTMLAudioElement valido
  let ctx = null;
  let master = null;
  let bgmBus = null;
  let bgmEl = null;
  let bgmWanted = false;
  let synthTimer = null;
  let step = 0;

  function loadFile(name) {
    const url = cfg[name];
    if (!url) return;
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('canplaythrough', () => { files[name] = a; }, { once: true });
    a.addEventListener('error', () => { delete files[name]; }, { once: true });
    a.src = url;
    a.load();
  }
  SFX.forEach(loadFile);

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      bgmBus = ctx.createGain();
      bgmBus.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(type, f0, f1, dur, vol, when, bus) {
    const c = ensureCtx();
    if (!c) return;
    const t = when ?? c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    const c = ensureCtx();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(100, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start();
  }

  const synth = {
    playerShoot() { tone('square', 900, 200, 0.12, 0.25); },
    asteroidExplode() { noise(0.35, 0.8, 2500); tone('sawtooth', 120, 40, 0.3, 0.3); },
    playerDamage() { tone('sawtooth', 260, 50, 0.45, 0.5); noise(0.25, 0.5, 1200); },
    milestone100() {
      const c = ensureCtx();
      if (!c) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone('triangle', f, f, 0.18, 0.4, c.currentTime + i * 0.09));
    },
  };

  // Sons sem arquivo proprio caem no som sintetizado mais parecido.
  const SYNTH_ALIAS = { spreadShoot: 'playerShoot', nuke: 'asteroidExplode', pickup: 'milestone100', pickupLaser: 'milestone100', pickupFlame: 'milestone100', waveClear: 'milestone100' };
  const VOL = { playerShoot: 0.55, spreadShoot: 0.6, nuke: 1, waveClear: 0.7 }; // mixagem relativa

  function playSfx(name) {
    if (state.sfxMuted || state.sfxVol <= 0) return;
    const f = files[name];
    const fallback = synth[name] || synth[SYNTH_ALIAS[name]] || (() => {});
    if (f) {
      const n = f.cloneNode();
      n.volume = Math.min(1, state.sfxVol * (VOL[name] ?? 1));
      n.play().catch(() => { delete files[name]; fallback(); });
      return;
    }
    if (master) master.gain.value = state.sfxVol;
    fallback();
  }

  // ---------- Sons em loop (laser / lanca-chamas) ----------
  const loops = {};
  for (const name of LOOPS) {
    if (!cfg[name]) continue;
    const a = new Audio();
    a.loop = true;
    a.preload = 'auto';
    a.addEventListener('error', () => { loops[name] = null; }, { once: true });
    a.src = cfg[name];
    loops[name] = a;
  }
  let loopOn = null;
  let loopSynthT = 0;

  // Chamado a cada quadro com o loop desejado (ou null). Sem arquivo, repete o blaster sintetizado.
  function setLoop(name) {
    const muted = state.sfxMuted || state.sfxVol <= 0;
    if (loopOn && (loopOn !== name || muted)) {
      const cur = loops[loopOn];
      if (cur) { cur.pause(); cur.currentTime = 0; }
      loopOn = null;
    }
    if (!name || muted) return;
    const a = loops[name];
    if (a) {
      a.volume = Math.min(1, state.sfxVol * 0.6);
      if (loopOn !== name) { loopOn = name; a.play().catch(() => { loops[name] = null; }); }
      return;
    }
    const now = performance.now();
    if (now > loopSynthT) { loopSynthT = now + (name === 'laserLoop' ? 160 : 220); playSfx('playerShoot'); }
  }

  // Trilha sintetizada: baixo + arpejo em La menor.
  const BASS = [110, 110, 130.8, 110, 98, 98, 123.5, 98];
  const ARP = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88];
  function startSynthBgm() {
    const c = ensureCtx();
    if (!c || synthTimer) return;
    synthTimer = setInterval(() => {
      if (state.bgmMuted || state.bgmVol <= 0) return;
      const v = state.bgmVol * 0.35;
      const t = c.currentTime;
      tone('triangle', BASS[step % 8], BASS[step % 8], 0.22, v, t, bgmBus);
      tone('square', ARP[step % 8], ARP[step % 8], 0.12, v * 0.35, t, bgmBus);
      step++;
    }, 240);
  }
  function stopSynthBgm() { clearInterval(synthTimer); synthTimer = null; }

  // ---------- Trilha: playlist da pasta soundtrack ----------
  // Toca as faixas de AUDIO_CONFIG.bgmPlaylist em sequencia (e repete a lista). Na onda de chefe
  // toca AUDIO_CONFIG.bgmBoss em loop. Faixa com erro e pulada; sem nenhuma faixa valida, usa o
  // arquivo 'bgm' e, por ultimo, a trilha sintetizada.
  const playlist = (Array.isArray(cfg.bgmPlaylist) && cfg.bgmPlaylist.length ? cfg.bgmPlaylist : [cfg.bgm]).filter(Boolean);
  const broken = new Set();
  let trackIdx = 0;
  let mode = 'normal'; // 'normal' | 'boss'
  bgmEl = new Audio();
  bgmEl.preload = 'auto';
  bgmEl.addEventListener('ended', () => { if (mode === 'normal') { trackIdx = (trackIdx + 1) % playlist.length; loadTrack(); applyBgm(); } });
  bgmEl.addEventListener('error', () => {
    if (!bgmEl.src) return;
    broken.add(bgmEl.dataset.url);
    if (mode === 'boss') mode = 'normal';
    if (playlist.every((u) => broken.has(u))) { bgmEl.removeAttribute('src'); applyBgm(); return; }
    trackIdx = (trackIdx + 1) % playlist.length;
    loadTrack();
    applyBgm();
  });

  function wantedUrl() {
    if (mode === 'boss' && cfg.bgmBoss && !broken.has(cfg.bgmBoss)) return cfg.bgmBoss;
    for (let i = 0; i < playlist.length; i++) {
      const u = playlist[(trackIdx + i) % playlist.length];
      if (!broken.has(u)) { trackIdx = (trackIdx + i) % playlist.length; return u; }
    }
    return null;
  }

  function loadTrack() {
    const url = wantedUrl();
    if (!url) return false;
    if (bgmEl.dataset.url !== url) {
      bgmEl.dataset.url = url;
      bgmEl.src = url;
      bgmEl.loop = mode === 'boss';
    }
    return true;
  }

  function applyBgm() {
    if (!bgmWanted || state.bgmMuted) {
      bgmEl.pause();
      stopSynthBgm();
      return;
    }
    if (loadTrack()) {
      stopSynthBgm();
      bgmEl.volume = state.bgmVol;
      bgmEl.play().catch(() => { /* autoplay bloqueado: toca na proxima interacao */ });
    } else {
      startSynthBgm();
    }
  }

  function setMode(m) {
    if (m === mode) return;
    mode = m;
    if (m === 'normal') trackIdx = (trackIdx + 1) % playlist.length; // volta para a proxima faixa
    bgmEl.loop = m === 'boss';
    loadTrack();
    applyBgm();
  }

  window.GameAudio = {
    state,
    unlock() { ensureCtx(); },
    play: playSfx,
    setLoop,
    startBgm() { bgmWanted = true; ensureCtx(); applyBgm(); },
    stopBgm() { bgmWanted = false; applyBgm(); },
    // 'boss' toca a faixa do chefe; 'normal' volta para a playlist.
    setBgmMode: setMode,
    nextTrack() { if (mode === 'normal') { trackIdx = (trackIdx + 1) % playlist.length; loadTrack(); applyBgm(); } },
    // Bipes de astromec (R2-D2 / R4) quando o droide fala.
    beep(id) {
      if (state.sfxMuted || state.sfxVol <= 0) return;
      const c = ensureCtx();
      if (!c) return;
      master.gain.value = state.sfxVol;
      const base = id === 'r4' ? 900 : 1400;
      let t = c.currentTime;
      const n = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const f0 = base * (0.6 + Math.random() * 0.9);
        const f1 = base * (0.6 + Math.random() * 0.9);
        const d = 0.05 + Math.random() * 0.08;
        tone('sine', f0, f1, d, 0.12, t);
        t += d + 0.02;
      }
    },
    setSfxMuted(m) { state.sfxMuted = m; store.set('sw.sfxMuted', m); },
    setBgmMuted(m) { state.bgmMuted = m; store.set('sw.bgmMuted', m); applyBgm(); },
    setSfxVol(v) { state.sfxVol = v; store.set('sw.sfxVol', v); if (master) master.gain.value = v; },
    setBgmVol(v) { state.bgmVol = v; store.set('sw.bgmVol', v); if (bgmEl) bgmEl.volume = v; },
  };
})();
