'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const T = (k, v) => window.I18N.t(k, v);
  const el = {
    wrap: $('game-wrap'), stage: $('stage'), panel: $('panel'),
    start: $('screen-start'), over: $('screen-over'), avatar: $('avatar'),
    score: $('score'), lives: $('lives'), wave: $('wave'), name: $('player-name'), save: $('save-status'),
    finalScore: $('final-score'), overName: $('over-name'), msg: $('msg'),
    formStart: $('form-start'), nick: $('nick'), msgStart: $('msg-start'), btnStart: $('btn-start'),
  };
  // ---------- Avatar reativo (3 estados) ----------
  const avatarCfg = window.SPRITES_CONFIG || {};
  const avatarKeys = { normal: 'avatarNormal', damage: 'avatarDamage', yeah: 'avatarYeah' };
  const avatarImgs = {};
  let avatarTimer = null;

  function loadAvatarImg(state) {
    const url = avatarCfg[avatarKeys[state]];
    if (!url) return;
    const img = new Image();
    img.onload = () => { if (img.naturalWidth > 0) { avatarImgs[state] = img; if (current === state) renderAvatar(state); } };
    img.src = url;
  }

  function fallbackAvatar(state) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, state === 'damage' ? '#5a1020' : state === 'yeah' ? '#5a4a10' : '#12205a');
    bg.addColorStop(1, '#05091f');
    g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#e8eefc'; g.beginPath(); g.arc(64, 68, 40, 0, Math.PI * 2); g.fill(); // capacete
    g.fillStyle = '#1b2a66'; g.beginPath(); g.ellipse(64, 66, 30, 24, 0, 0, Math.PI * 2); g.fill(); // visor
    g.strokeStyle = '#7fe8ff'; g.fillStyle = '#7fe8ff'; g.lineWidth = 4; g.lineCap = 'round';
    if (state === 'damage') {
      g.beginPath(); g.moveTo(46, 56); g.lineTo(58, 68); g.moveTo(58, 56); g.lineTo(46, 68);
      g.moveTo(70, 56); g.lineTo(82, 68); g.moveTo(82, 56); g.lineTo(70, 68); g.stroke();
      g.beginPath(); g.moveTo(50, 84); g.quadraticCurveTo(64, 74, 78, 84); g.stroke();
    } else if (state === 'yeah') {
      g.font = '22px sans-serif'; g.textAlign = 'center';
      g.fillText('★', 52, 70); g.fillText('★', 76, 70);
      g.beginPath(); g.arc(64, 76, 12, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
      g.fillStyle = '#ffd23b'; g.font = 'bold 18px sans-serif'; g.fillText('YEAH!', 64, 20);
    } else {
      g.beginPath(); g.arc(52, 62, 4, 0, Math.PI * 2); g.arc(76, 62, 4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(64, 74, 9, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    }
    return c;
  }

  // ---------- Personagem escolhido (4 poses) ----------
  // O avatar mostra so o rosto do personagem, recortado da pose de frente, e reage com efeitos:
  // normal (respira), move (inclina para o lado da nave), damage (treme, flash vermelho, 💥)
  // e yeah (pula com brilho dourado, ⭐; a cada 100 pontos e ao passar de onda).
  const POSE = Object.assign({ normal: 3 }, avatarCfg.characterPoses);
  const charBase = (avatarCfg.charactersManifest || './assets/characters/characters.json').replace(/[^/]*$/, '');
  let characters = [];
  let character = null; // { id, name, role, face: canvas }
  const poseUrl = (id, i) => `${charBase}${encodeURIComponent(id)}/pose${i}.png`;

  // Recorta a cabeca usando a transparencia da imagem: acha o topo, o centro da cabeca
  // e o pescoco (linha mais estreita antes dos ombros) e devolve um canvas quadrado.
  function cropFace(img, size = 160) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const src = document.createElement('canvas');
    src.width = w; src.height = h;
    const sg = src.getContext('2d', { willReadFrequently: true });
    sg.drawImage(img, 0, 0);
    const a = sg.getImageData(0, 0, w, h).data;
    const on = (x, y) => x >= 0 && x < w && a[(y * w + x) * 4 + 3] > 40;
    let top = 0; while (top < h - 1 && ![...Array(w).keys()].some((x) => on(x, top))) top++;
    let bot = h - 1; while (bot > top && ![...Array(w).keys()].some((x) => on(x, bot))) bot--;
    const figH = bot - top + 1;
    // centro horizontal da cabeca: media dos pixels das primeiras linhas
    let sx = 0; let n = 0;
    for (let y = top; y < top + Math.max(3, figH * 0.06); y++) for (let x = 0; x < w; x++) if (on(x, y)) { sx += x; n++; }
    let cx = n ? Math.round(sx / n) : Math.round(w / 2);
    // largura do trecho opaco que contem o centro, em cada linha
    const span = (y) => {
      let x0 = cx; let d = 0;
      while (!on(x0, y) && d < 12) { d++; x0 = cx + (d % 2 ? d : -d); }
      if (!on(x0, y)) return [cx, cx];
      let l = x0; let r = x0;
      while (on(l - 1, y) || on(l - 2, y)) l--;
      while (on(r + 1, y) || on(r + 2, y)) r++;
      return [l, r];
    };
    let headW = 0; let headY = top;
    for (let y = top; y < top + figH * 0.16; y++) { const [l, r] = span(y); if (r - l > headW) { headW = r - l; headY = y; } }
    let neck = Math.round(top + figH * 0.2); let neckW = Infinity;
    for (let y = headY; y < top + figH * 0.32; y++) { const [l, r] = span(y); if (r - l < neckW) { neckW = r - l; neck = y; } }
    // Largura so da parte de cima da cabeca (sem ombros): a altura do rosto nao passa de ~1,45x isso,
    // o que evita pegar golas, armaduras e bracos abertos quando o "pescoco" fica escondido.
    let crownW = 0;
    for (let y = top; y < top + figH * 0.1; y++) {
      const [l, r] = span(y);
      if (y > top + figH * 0.03 && r - l > crownW * 1.5 + 3) break; // comecaram os ombros
      crownW = Math.max(crownW, r - l);
    }
    const ok = (v) => v >= figH * 0.07 && v <= figH * 0.35;
    const faceH = [Math.min(neck - top, crownW * 1.45), neck - top, figH * 0.13].find(ok) || figH * 0.13;
    let faceW = 0;
    for (let y = top; y < top + faceH; y++) { const [l, r] = span(y); faceW = Math.max(faceW, r - l); }
    headW = Math.min(headW, faceW, crownW * 1.6); // ignora ombreiras/golas na largura
    // recentra pelo meio da cabeca
    let mx = 0; let m = 0;
    for (let y = top; y < top + faceH; y++) { const [l, r] = span(y); mx += (l + r) / 2; m++; }
    if (m) cx = mx / m;
    const side = Math.max(faceH * 1.18, headW * 1.15);
    const cy = top + faceH * 0.55;
    const out = document.createElement('canvas');
    out.width = out.height = size;
    const og = out.getContext('2d');
    og.imageSmoothingQuality = 'high';
    og.drawImage(src, cx - side / 2, cy - side / 2, side, side, 0, 0, size, size);
    return out;
  }

  function copyCanvas(c) {
    const d = document.createElement('canvas');
    d.width = c.width; d.height = c.height;
    d.getContext('2d').drawImage(c, 0, 0);
    return d;
  }

  function useCharacter(c) {
    if (!c) { character = null; return; }
    const ch = { ...c, face: null };
    character = ch;
    const im = new Image();
    im.onload = () => {
      ch.face = cropFace(im, 200);
      if (character === ch) renderAvatar(current);
    };
    im.src = poseUrl(c.id, POSE.normal);
  }

  let current = 'normal';
  let moving = 0;
  function renderAvatar(state) {
    current = state;
    if (character) {
      const dir = state === 'normal' && moving ? (moving < 0 ? ' move-l' : ' move-r') : '';
      el.avatar.className = 'face' + (state === 'normal' ? '' : ' ' + state) + dir;
      el.avatar.dataset.badge = state === 'damage' ? '💥' : state === 'yeah' ? '⭐' : '';
      if (character.face && el.avatar.firstChild !== character.face) el.avatar.replaceChildren(character.face);
      return;
    }
    el.avatar.dataset.badge = '';
    el.avatar.className = state === 'normal' ? '' : state;
    el.avatar.replaceChildren(avatarImgs[state] ? avatarImgs[state].cloneNode() : fallbackAvatar(state));
  }
  function avatarReact(state, ms) {
    clearTimeout(avatarTimer);
    renderAvatar(state);
    avatarTimer = setTimeout(() => renderAvatar('normal'), ms);
  }
  function avatarMove(dir) {
    moving = dir;
    if (current === 'normal') renderAvatar('normal');
  }
  Object.keys(avatarKeys).forEach(loadAvatarImg);
  renderAvatar('normal');
  // ---------- API ----------
  async function getJson(path, opts) {
    const res = await fetch(path, opts);
    let data = null;
    try { data = await res.json(); } catch { /* sem corpo */ }
    return { status: res.status, ok: res.ok, data };
  }

  // Placar local (localStorage): guarda os melhores scores deste navegador,
  // como adicional ao placar do servidor (SQLite). Assim o Top 10 nao zera
  // em hospedagens sem disco persistente (ex.: Vercel).
  const LOCAL_SCORES_KEY = 'sw.scores';
  function loadLocalScores() {
    try {
      const rows = JSON.parse(localStorage.getItem(LOCAL_SCORES_KEY) || '[]');
      return Array.isArray(rows) ? rows.filter((r) => r && typeof r.nickname === 'string' && Number.isFinite(r.score)) : [];
    } catch { return []; }
  }
  function saveLocalScore(nickname, score) {
    if (!nickname || !Number.isFinite(score) || score <= 0) return;
    const rows = loadLocalScores();
    const existing = rows.find((r) => r.nickname === nickname);
    if (existing) existing.score = Math.max(existing.score, score);
    else rows.push({ nickname, score });
    rows.sort((a, b) => b.score - a.score);
    try { localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(rows.slice(0, 10))); } catch { /* ignore */ }
  }
  function mergeScores(serverRows) {
    const best = new Map();
    for (const r of [...(serverRows || []), ...loadLocalScores()]) {
      if (!r || typeof r.nickname !== 'string' || !Number.isFinite(r.score)) continue;
      best.set(r.nickname, Math.max(best.get(r.nickname) || 0, r.score));
    }
    return [...best.entries()].map(([nickname, score]) => ({ nickname, score }))
      .sort((a, b) => b.score - a.score).slice(0, 10);
  }

  async function renderTop(listEl) {
    let rows = null;
    try {
      const r = await getJson('./api/scores');
      if (r.ok && Array.isArray(r.data)) rows = r.data;
    } catch { /* offline */ }
    rows = mergeScores(rows);
    listEl.replaceChildren();
    if (rows.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = T('top.empty');
      listEl.appendChild(li);
      return;
    }
    for (const r of rows) {
      const li = document.createElement('li');
      li.append(document.createTextNode(r.nickname));
      const sp = document.createElement('span');
      sp.textContent = String(r.score);
      li.appendChild(sp);
      listEl.appendChild(li);
    }
  }

  // ---------- Layout ----------
  function avail() {
    const narrow = window.innerWidth <= 720;
    const panelH = narrow ? el.panel.offsetHeight + 12 : 0; // 12 = gap entre painel e jogo
    const panelW = narrow ? 0 : el.panel.offsetWidth + 12;
    return [window.innerWidth - 16 - panelW, window.innerHeight - 16 - panelH];
  }
  // Celular em pe: campo vertical com 480 de largura e altura que preenche a tela; senao 16:9.
  function fieldSize() {
    if (window.innerHeight <= window.innerWidth) return [1024, 576];
    const [aw, ah] = avail();
    return [480, Math.max(640, Math.min(1000, (480 * ah) / Math.max(aw, 1)))];
  }
  function fit() {
    const [gw, gh] = game ? game.size() : [16, 9];
    const [availW, availH] = avail();
    const w = Math.max(200, Math.min(availW, (availH * gw) / gh));
    el.stage.style.width = `${w}px`;
    el.stage.style.height = `${(w * gh) / gw}px`;
  }
  window.addEventListener('resize', fit);
  // O painel muda de altura durante o jogo (ex.: texto da reserva); reajusta o palco para nada ficar cortado.
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(el.panel);

  // ---------- Tela inicial: escolha de personagem e nave ----------
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
  };
  let shipId = store.get('sw.ship') || 'blue';
  const NICK_OK = /^[\p{L}\p{N}_\-. ]{3,12}$/u;

  function markSelected(grid, btn) {
    for (const b of grid.children) b.setAttribute('aria-selected', String(b === btn));
  }

  function selectCharacter(c, btn) {
    useCharacter(c);
    markSelected($('char-grid'), btn);
    $('char-label').textContent = c ? `${c.name} (${c.role})` : '';
    store.set('sw.char', c ? c.id : '');
    // Preenche o apelido com o nome do personagem se o campo estiver vazio.
    if (c && !el.nick.value.trim() && NICK_OK.test(c.name)) el.nick.value = c.name;
    renderAvatar('normal');
  }

  async function loadCharacters() {
    const grid = $('char-grid');
    try {
      const r = await getJson(avatarCfg.charactersManifest || './assets/characters/characters.json');
      characters = r.ok && Array.isArray(r.data) ? r.data : [];
    } catch { characters = []; }
    grid.replaceChildren();
    if (!characters.length) {
      grid.textContent = T('chars.none');
      return;
    }
    const saved = store.get('sw.char');
    for (const c of characters) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.title = `${c.name} - ${c.role}`;
      // Miniatura: so o rosto.
      const thumb = document.createElement('canvas');
      thumb.width = thumb.height = 96;
      const im = new Image();
      im.onload = () => thumb.getContext('2d').drawImage(cropFace(im, 96), 0, 0);
      im.src = poseUrl(c.id, POSE.normal);
      const n = document.createElement('span'); n.textContent = c.name;
      const ro = document.createElement('small'); ro.textContent = c.role;
      b.append(thumb, n, ro);
      b.addEventListener('click', () => selectCharacter(c, b));
      grid.appendChild(b);
      if (c.id === saved) selectCharacter(c, b);
    }
    const sel = grid.querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: 'nearest' });
  }

  function buildShips() {
    const grid = $('ship-grid');
    const ships = window.SpaceGame.SHIPS;
    if (!ships[shipId]) shipId = 'blue';
    grid.replaceChildren();
    for (const [id, info] of Object.entries(ships)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.title = T('ship.' + id);
      b.dataset.ship = id;
      b.append(game.shipPreview(id));
      const n = document.createElement('span'); n.textContent = T('ship.' + id); n.dataset.i18n = 'ship.' + id;
      b.append(n);
      b.addEventListener('click', () => {
        shipId = id;
        store.set('sw.ship', id);
        markSelected(grid, b);
        $('ship-label').textContent = T('ship.' + id);
      });
      grid.appendChild(b);
      if (id === shipId) { markSelected(grid, b); $('ship-label').textContent = T('ship.' + id); }
    }
  }
  // ---------- Modo de jogo ----------
  let gameMode = store.get('sw.mode') === 'bossrush' ? 'bossrush' : 'normal';
  function paintMode() {
    for (const b of $('mode-grid').children) b.setAttribute('aria-checked', String(b.dataset.mode === gameMode));
  }
  for (const b of $('mode-grid').children) {
    b.addEventListener('click', () => { gameMode = b.dataset.mode; store.set('sw.mode', gameMode); paintMode(); });
  }
  paintMode();

  // ---------- Droide companheiro ----------
  const droid = new window.Droid.Buddy($('droid'));
  let droidId = store.get('sw.droid') || 'r2d2';
  if (!window.Droid.LIST[droidId]) droidId = 'r2d2';
  droid.setDroid(droidId);

  function buildDroids() {
    const grid = $('droid-grid');
    grid.replaceChildren();
    for (const [id, info] of Object.entries(window.Droid.LIST)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.title = info.name;
      const cv = document.createElement('canvas');
      window.Droid.draw(id, cv);
      const n = document.createElement('span'); n.textContent = info.name;
      b.append(cv, n);
      b.addEventListener('click', () => {
        droidId = id;
        store.set('sw.droid', id);
        droid.setDroid(id);
        markSelected(grid, b);
        $('droid-label').textContent = info.name;
      });
      grid.appendChild(b);
      if (id === droidId) { markSelected(grid, b); $('droid-label').textContent = info.name; }
    }
  }

  // ---------- Jogo ----------
  let game = null;
  let sessionToken = null;
  let nickname = '';
  let currentScore = 0;
  let queue = Promise.resolve();
  let starting = false;

  const setLives = (n) => { el.lives.textContent = '♥'.repeat(Math.max(n, 0)) + '♡'.repeat(Math.max(4 - n, 0)); el.lives.title = String(n); };
  const setSave = (text, err) => { el.save.textContent = text; el.save.className = 'save' + (err ? ' err' : ''); };
  try { el.nick.value = localStorage.getItem('sw.nick') || ''; } catch { /* ignore */ }

  const post = (path, body) => getJson(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  // Envia o score da partida (checkpoint por onda ou final). Requisicoes em fila para manter a ordem.
  function saveScore(score, final) {
    saveLocalScore(nickname, score);
    const token = sessionToken;
    queue = queue.then(async () => {
      if (!token) return { ok: false, error: T('msg.noSession') };
      try {
        const r = await post('./api/scores', { token, score, final });
        if (r.ok) return { ok: true };
        return { ok: false, error: r.status === 429 ? T('msg.tooMany') : T('msg.saveErr') };
      } catch {
        return { ok: false, error: T('msg.netErr') };
      }
    });
    return queue;
  }

  async function beginMatch(name) {
    if (!game || starting) return;
    starting = true;
    el.btnStart.disabled = true;
    el.msgStart.textContent = '';
    try {
      if (document.activeElement) document.activeElement.blur();
      window.GameAudio.unlock();
      // A partida so comeca com apelido valido e sessao criada no servidor.
      let r;
      try { r = await post('./api/session', { nickname: name }); } catch { r = null; }
      if (!r || !r.ok || !r.data || !r.data.token) {
        const msg = !r ? T('msg.serverDown')
          : r.status === 429 ? T('msg.tooMany')
          : r.status === 422 ? T('msg.nickBad')
          : T('msg.startFail');
        el.start.classList.remove('hidden');
        el.over.classList.add('hidden');
        el.msgStart.textContent = msg;
        return;
      }
      sessionToken = r.data.token;
      nickname = r.data.nickname;
      try { localStorage.setItem('sw.nick', nickname); } catch { /* ignore */ }
      el.nick.value = nickname;
      el.name.textContent = nickname;
      el.name.title = nickname;
      setSave('');
      el.start.classList.add('hidden');
      el.over.classList.add('hidden');
      el.wrap.classList.remove('hidden');
      el.panel.classList.remove('hidden');
      game.setSize(...fieldSize());
      fit();
      clearTimeout(avatarTimer);
      moving = 0;
      renderAvatar('normal');
      $('char-name').replaceChildren();
      if (character) {
        const sm = document.createElement('small'); sm.textContent = character.role;
        $('char-name').append(document.createTextNode(character.name), sm);
      }
      game.setShip(shipId);
      onReserve(null);
      game.setMode(gameMode);
      $('wave-label').dataset.i18n = gameMode === 'bossrush' ? 'panel.boss' : 'panel.wave';
      $('wave-label').textContent = T($('wave-label').dataset.i18n);
      $('shot-level').textContent = '1';
      droid.setDroid(droidId);
      droid.show();
      setTimeout(() => droid.say('start'), 600);
      currentScore = 0;
      queue = Promise.resolve();
      paused = false;
      pauseEl.classList.add('hidden');
      game.start();
      document.body.classList.add('playing');
      window.GameAudio.startBgm();
    } finally {
      starting = false;
      el.btnStart.disabled = false;
    }
  }

  // Ao concluir uma onda: salva o score parcial.
  function onWave(n) {
    el.wave.textContent = String(n);
    if (n <= 1) return;
    avatarReact('yeah', 1600);
    droid.say('wave');
    setSave(T('msg.savingShort'));
    saveScore(currentScore, false).then((r) => setSave(r.ok ? T('msg.waveSaved', { n: n - 1 }) : r.error, !r.ok));
  }

  // Ao morrer: salva o score final e mostra o Top 10.
  // ---------- Reserva de poder ----------
  let reserveKind = null;
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function paintReserve() {
    const btn = $('reserve');
    const slot = $('reserve-slot');
    const hint = $('reserve-hint');
    btn.classList.toggle('full', !!reserveKind);
    slot.replaceChildren();
    if (reserveKind) {
      slot.append(game.powerIcon(reserveKind));
      const w = T('w.' + reserveKind);
      hint.dataset.i18n = '';
      hint.textContent = T(isTouch ? 'reserve.useTouch' : 'reserve.use', { w });
    } else {
      hint.dataset.i18n = 'reserve.empty';
      hint.textContent = T('reserve.empty');
    }
  }
  function onReserve(kind) { reserveKind = kind; paintReserve(); }

  // ---------- Pausa (P / Esc / botao) ----------
  const pauseEl = $('screen-pause');
  let paused = false;
  function setPause(on) {
    if (!game || (on && (!game.running || starting))) return;
    if (on === paused) return;
    paused = on;
    game.setPaused(on);
    pauseEl.classList.toggle('hidden', !on);
    document.body.classList.toggle('playing', !on);
    if (on) {
      $('pause-score').textContent = el.score.textContent;
      $('pause-wave').textContent = el.wave.textContent;
      window.GameAudio.stopBgm();
      droid.hide();
    } else {
      window.GameAudio.startBgm();
      droid.show();
      if (document.activeElement) document.activeElement.blur();
    }
  }

  let overAt = 0;
  function onGameOver(score) {
    overAt = Date.now();
    document.body.classList.remove('playing');
    window.GameAudio.setBgmMode('normal');
    window.GameAudio.stopBgm();
    el.finalScore.textContent = String(score);
    el.overName.textContent = nickname;
    droid.say('gameover');
    clearTimeout(avatarTimer);
    moving = 0;
    renderAvatar('damage');
    const oa = $('over-avatar');
    oa.replaceChildren();
    if (character && character.face) oa.append(copyCanvas(character.face));
    el.msg.textContent = T('msg.saving');
    el.msg.className = 'msg';
    el.over.classList.remove('hidden');
    el.over.querySelector('.card').scrollTop = 0;
    saveScore(score, true).then((r) => {
      el.msg.textContent = r.ok ? T('msg.saved') : r.error;
      el.msg.className = 'msg ' + (r.ok ? 'ok' : 'err');
      renderTop($('top-over'));
      renderTop($('top-start'));
    });
  }

  el.formStart.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = el.nick.value.trim();
    if (name.length < 3 || name.length > 12) {
      el.msgStart.textContent = T('msg.nickLen');
      return;
    }
    beginMatch(name);
  });
  function bindAudioUi() {
    const A = window.GameAudio;
    const sfx = $('btn-sfx'); const bgm = $('btn-bgm');
    const paint = () => { sfx.classList.toggle('off', A.state.sfxMuted); bgm.classList.toggle('off', A.state.bgmMuted); };
    sfx.addEventListener('click', () => { A.setSfxMuted(!A.state.sfxMuted); paint(); sfx.blur(); });
    bgm.addEventListener('click', () => { A.setBgmMuted(!A.state.bgmMuted); paint(); bgm.blur(); });
    $('vol-sfx').value = A.state.sfxVol; $('vol-bgm').value = A.state.bgmVol;
    $('vol-sfx').addEventListener('input', (e) => A.setSfxVol(Number(e.target.value)));
    $('vol-bgm').addEventListener('input', (e) => A.setBgmVol(Number(e.target.value)));
    $('vol-sfx').addEventListener('change', (e) => e.target.blur());
    $('vol-bgm').addEventListener('change', (e) => e.target.blur());
    paint();
  }


  function detectStarWarsFont() {
    if (!document.fonts || !document.fonts.load) return;
    document.fonts.load('40px "Star Jedi"').then((faces) => {
      if (faces.length && document.fonts.check('40px "Star Jedi"')) document.body.classList.add('sw-font');
    }).catch(() => {});
  }

  // ---------- Idioma ----------
  function refreshLang() {
    renderTop($('top-start'));
    const sb = $('ship-grid').querySelector('[aria-selected="true"]');
    if (sb) $('ship-label').textContent = T('ship.' + sb.dataset.ship);
    if (!el.over.classList.contains('hidden')) renderTop($('top-over'));
    if (game) paintReserve();
  }

  async function boot() {
    window.I18N.apply();
    window.I18N.onChange(refreshLang);
    const credits = $('screen-credits');
    const closeCredits = () => credits.classList.add('hidden');
    $('btn-credits').addEventListener('click', () => { credits.classList.remove('hidden'); $('btn-credits-close').focus(); });
    $('btn-credits-close').addEventListener('click', closeCredits);
    credits.addEventListener('click', (e) => { if (e.target === credits) closeCredits(); });
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !credits.classList.contains('hidden')) closeCredits(); });
    $('btn-lang').addEventListener('click', () => window.I18N.setLang(window.I18N.lang === 'pt' ? 'en' : 'pt'));
    detectStarWarsFont();
    bindAudioUi();
    setLives(4);
    renderTop($('top-start'));
    loadCharacters();
    el.btnStart.disabled = true;
    try {
      game = new window.SpaceGame(el.stage, {
        onScore: (n) => { currentScore = n; el.score.textContent = String(n); },
        onLives: setLives,
        onWave,
        onDamage: () => { avatarReact('damage', 900); droid.say('damage'); },
        onMilestone: () => { avatarReact('yeah', 1600); droid.say('milestone'); },
        onPowerup: (kind) => droid.say(kind === 'nuke' ? 'nuke' : 'powerup'),
        onBoss: () => { droid.say('boss'); window.GameAudio.setBgmMode('boss'); },
        onUpgrade: (lvl, final) => { $('shot-level').textContent = String(lvl); avatarReact('yeah', 2000); droid.say(final ? 'nuke' : 'milestone'); },
        onReserve,
        onSlug: () => droid.say('boss'),
        onBossDown: () => { if (gameMode !== 'bossrush') window.GameAudio.setBgmMode('normal'); },
        onMove: avatarMove,
        onGameOver,
      });
      el.wrap.classList.remove('hidden');
      el.panel.classList.remove('hidden');
      fit();
      await game.init();
      el.wrap.classList.add('hidden');
      el.panel.classList.add('hidden');
      buildShips();
      buildDroids();
      el.btnStart.disabled = false;
    } catch (e) {
      console.error(e);
      game = null;
      el.btnStart.textContent = 'Erro ao iniciar o PixiJS (WebGL indisponivel?)';
      return;
    }
    $('btn-again').addEventListener('click', () => beginMatch(nickname));
    $('btn-pause').addEventListener('click', () => setPause(true));
    $('reserve').addEventListener('click', (e) => { e.currentTarget.blur(); game.useReserve(); });
    $('btn-resume').addEventListener('click', () => setPause(false));
    $('btn-restart').addEventListener('click', () => { setPause(false); beginMatch(nickname); });
    // Sair pela pausa: encerra a partida e salva o score atual como final.
    $('btn-quit').addEventListener('click', () => {
      setPause(false);
      if (game.running) { game.s.running = false; saveScore(currentScore, true).then(() => renderTop($('top-start'))); }
      window.GameAudio.setLoop(null);
      window.GameAudio.setBgmMode('normal');
      window.GameAudio.stopBgm();
      document.body.classList.remove('playing');
      $('btn-change').click();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyP' && e.code !== 'Escape') return;
      if (e.repeat || e.target === el.nick) return;
      if (paused) { e.preventDefault(); setPause(false); }
      else if (game && game.running && !el.wrap.classList.contains('hidden')) { e.preventDefault(); setPause(true); }
    });
    // Pausa sozinho se o jogador trocar de aba ou minimizar.
    document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });
    // Enter ou R na tela de Game Over reinicia na hora (espera 0,7 s para nao pegar teclas do jogo).
    window.addEventListener('keydown', (e) => {
      if (el.over.classList.contains('hidden') || starting || Date.now() - overAt < 700) return;
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'KeyR') {
        e.preventDefault();
        beginMatch(nickname);
      }
    });
    $('btn-change').addEventListener('click', () => {
      el.over.classList.add('hidden');
      el.wrap.classList.add('hidden');
      el.panel.classList.add('hidden');
      el.start.classList.remove('hidden');
      droid.hide();
      renderTop($('top-start'));
      el.nick.focus();
    });
  }

  boot();
})();
