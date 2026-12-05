'use strict';
// Motor do jogo (PixiJS 7). Expoe window.SpaceGame.
(function () {
  // Tamanho do campo: widescreen 16:9 no PC; vertical no celular em pe (ver setSize).
  let W = 1024;
  let H = 576;
  const POINTS = { enemy1: 10, enemy2: 20, enemy3: 30, mynock: 15, probe: 30, bomber: 40, asteroid: 5, boss: 200, slug: 150, wave: 50 };
  // Vida de cada tipo de inimigo (tiros para destruir).
  const ENEMY_HP = { enemy1: 1, enemy2: 1, enemy3: 1, mynock: 1, probe: 2, bomber: 4 };
  const ENEMY_COLORS = { enemy1: 0x7dff7d, enemy2: 0xffb347, enemy3: 0xff5a8a, mynock: 0xb9d6a8, probe: 0xff6b6b, bomber: 0xffb36b };
  const SIZES = {
    powerup: [30, 30], powerupLaser: [30, 30], powerupFlame: [30, 30], powerupNuke: [32, 32], powerupHoming: [30, 30], powerupShield: [30, 30],
    player: [46, 46], enemy1: [38, 38], enemy2: [38, 38], enemy3: [38, 38], asteroid: [48, 48],
    mynock: [38, 32], probe: [40, 46], bomber: [56, 50],
    boss_vader: [116, 98], boss_boba: [96, 122], boss_maul: [150, 90], boss_destroyer: [230, 144], boss_deathstar: [150, 150],
  };
  // Chefes da campanha (um a cada 3 ondas), inspirados em Star Wars. Cada um tem desenho, movimento e
  // ataques proprios. 'main' e o ataque principal; 'extra' e o segundo, mais espacado.
  // speed = velocidade do vaivem lateral; y = altura em que ele fica.
  const BOSSES = [
    { id: 'vader', main: 'aimed', extra: 'dash', speed: 0.8, y: 110 },
    { id: 'boba', main: 'mines', extra: 'aimed', speed: 0.6, y: 120 },
    { id: 'maul', main: 'spiral', extra: 'aimed', speed: 0.7, y: 110 },
    { id: 'destroyer', main: 'broadside', extra: 'aimed', speed: 0.3, y: 95 },
    { id: 'deathstar', main: 'ring', extra: 'superlaser', speed: 0.35, y: 115 },
  ];
  const SPRITE_KEYS = ['powerup', 'powerupLaser', 'powerupFlame', 'powerupNuke', 'powerupHoming', 'powerupShield', 'enemy1', 'enemy2', 'enemy3', 'asteroid', 'mynock', 'probe', 'bomber',
    ...BOSSES.map((b) => 'boss_' + b.id)];
  // Power-ups: spread (tiro nas diagonais), laser (feixe reto ate o topo), flame (lanca-chamas em chicote),
  // nuke (bomba nuclear instantanea). 'time' = segundos de duracao; 'weight' = chance relativa de aparecer.
  const WEAPONS = {
    spread: { name: 'DIAGONAIS', time: 10, color: 0xffd23b, tex: 'powerup', weight: 30 },
    laser: { name: 'LASER', time: 8, color: 0x6ff3ff, tex: 'powerupLaser', weight: 27 },
    flame: { name: 'LANCA-CHAMAS', time: 8, color: 0xff8a2b, tex: 'powerupFlame', weight: 27 },
    shield: { name: 'ESCUDO', time: 15, color: 0x4fd8ff, tex: 'powerupShield', weight: 20 },
    homing: { name: 'FLECHAS', time: 10, color: 0xff5ad8, tex: 'powerupHoming', weight: 24 },
    nuke: { name: 'BOMBA NUCLEAR', time: 0, color: 0xfff27a, tex: 'powerupNuke', weight: 16 },
  };
  const DROP_CHANCE = 0.1;
  // Naves jogaveis: nome, tamanho em tela (hitbox) e chave da imagem opcional em SPRITES_CONFIG.ships.
  const SHIPS = {
    red: { name: 'Caca Vermelho', size: [46, 46] },
    blue: { name: 'Caca Azul', size: [46, 46] },
    falcon: { name: 'Millennium Falcon', size: [56, 56] },
    xwing: { name: 'X-Wing', size: [52, 52] },
    naboo: { name: 'N-1 Naboo', size: [44, 52] },
  };
  const L = (k, v) => (window.I18N ? window.I18N.t(k, v) : k);
  const wName = (type) => L('w.' + type);
  // Progressao: cada chefe vencido aumenta o tiro padrao (1 a 6 tiros paralelos) e devolve 1 vida.
  const CAMPAIGN_BOSSES = 5;      // chefes da campanha; depois do ultimo, modo infinito
  const BOSS_EVERY = 3;           // um chefe a cada 3 ondas na campanha
  const MAX_SHOT_LEVEL = 5;       // nivel 0 = 1 tiro ... nivel 5 = 6 tiros
  const START_LIVES = 4;
  const MAX_LIVES = 6;
  const HEAL_EVERY = 1000;        // +1 vida a cada 1000 pontos
  let PLAYER_Y = H - 56;
  // Cores dos chefes (um por nivel, repetindo).
  const BOSS_TINTS = [0xffffff, 0xff8a8a, 0x9affc8, 0xffd27a, 0xb39cff, 0x7fe8ff];
  const PLAYER_MIN_Y = 30; // a nave pode ir ate o topo da tela

  // Dificuldade por onda (w = 1, 2, 3...). Ajuste aqui para deixar o jogo mais facil ou dificil.
  function waveConfig(w) {
    return {
      quota: 12 + w * 5,                           // inimigos na onda: 17, 22, 27, 32...
      bossQuota: 6 + w,                            // escolta pequena nas ondas de chefe
      squad: Math.min(3, 1 + Math.floor(w / 3)),   // quantos entram juntos: 1, 1, 2, 2, 2, 3...
      spawnEvery: Math.max(0.8, 1.6 - w * 0.07),   // segundos entre esquadroes
      maxAlive: Math.min(12, 4 + w),               // teto de inimigos vivos ao mesmo tempo: 5, 6, 7... 12
      maxBullets: Math.min(36, 14 + w * 2),        // teto de tiros inimigos na tela (inimigos esperam para atirar)
      speed: Math.min(260, 95 + w * 12),           // velocidade base dos inimigos
      fireEvery: Math.max(1.1, 2.8 - w * 0.15),    // segundos entre tiros de cada inimigo
      bulletSpeed: Math.min(300, 170 + w * 10),
      bossHp: 24 + w * 4,
    };
  }
  let PLAYER_MAX_Y = H - 34;

  function loadImage(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  // Formas planas (mesmo estilo dos sprites originais) usadas pelos inimigos novos.
  function ball(g, x, y, r, c) {
    g.beginFill(c).drawCircle(x, y, r).endFill();
  }
  function panel(g, pts) {
    g.beginFill(0x1a1f3a).drawPolygon(pts).endFill();
  }

  // ---------- Sprites vetoriais de fallback ----------
  function drawFallback(key) {
    const g = new PIXI.Graphics();
    const [w, h] = [64, 64];
    if (key === 'mynock') {
      // Mynock: morcego espacial com asas membranosas.
      g.beginFill(0x2f3a2c).drawPolygon([32, 28, 3, 10, 9, 24, 1, 33, 11, 37, 7, 50, 32, 40]).drawPolygon([32, 28, 61, 10, 55, 24, 63, 33, 53, 37, 57, 50, 32, 40]).endFill();
      ball(g, 32, 34, 9, 0x6f8a62);
      g.beginFill(0xffe08a).drawCircle(28, 31, 1.6).drawCircle(36, 31, 1.6).endFill();
      return { g, w, h };
    }
    if (key === 'probe') {
      // Droide sonda imperial: esfera escura, olhos vermelhos, antenas e bracos pendurados.
      g.lineStyle(2, 0x4a505e);
      g.moveTo(32, 18).lineTo(32, 3).moveTo(27, 20).lineTo(20, 7);
      g.moveTo(32, 42).lineTo(32, 62).moveTo(26, 41).lineTo(15, 59).moveTo(38, 41).lineTo(49, 59).moveTo(29, 43).lineTo(24, 63).moveTo(35, 43).lineTo(41, 63);
      g.lineStyle(0);
      ball(g, 32, 30, 14, 0x2c3240);
      g.beginFill(0xff3b3b).drawCircle(25, 31, 2.6).drawCircle(32, 33, 2.6).drawCircle(39, 31, 2.6).endFill();
      return { g, w, h };
    }
    if (key === 'bomber') {
      // Bombardeiro (estilo TIE Bomber): duas capsulas entre asas dobradas.
      panel(g, [1, 6, 11, 14, 11, 50, 1, 58]);
      panel(g, [63, 6, 53, 14, 53, 50, 63, 58]);
      g.lineStyle(2, 0xffb36b).moveTo(11, 32).lineTo(53, 32).lineStyle(0);
      g.beginFill(0x8a93a8).drawRoundedRect(15, 12, 16, 42, 8).drawRoundedRect(33, 12, 16, 42, 8).endFill();
      g.beginFill(0x05060f).drawCircle(23, 20, 5).endFill();
      g.beginFill(0xffb36b).drawCircle(23, 20, 2).endFill();
      return { g, w, h };
    }
    if (key === 'player') {
      g.beginFill(0x2b6cff).drawPolygon([32, 8, 60, 56, 4, 56]).endFill();
      g.beginFill(0x4fd8ff).drawPolygon([32, 2, 44, 44, 32, 38, 20, 44]).endFill();
      g.beginFill(0xffffff).drawCircle(32, 26, 5).endFill();
      g.beginFill(0xff9a3b).drawPolygon([26, 56, 38, 56, 32, 64]).endFill();
    } else if (key === 'enemy1' || key === 'enemy2' || key === 'enemy3') {
      const c = ENEMY_COLORS[key];
      g.beginFill(0x1a1f3a).drawRect(4, 6, 10, 52).drawRect(50, 6, 10, 52).endFill();
      g.lineStyle(2, c).moveTo(14, 32).lineTo(50, 32);
      g.lineStyle(0);
      g.beginFill(c).drawCircle(32, 32, 14).endFill();
      g.beginFill(0x05060f).drawCircle(32, 32, 7).endFill();
      if (key !== 'enemy1') { g.beginFill(c).drawRect(2, 2, 14, 4).drawRect(48, 2, 14, 4).endFill(); }
      if (key === 'enemy3') { g.beginFill(c).drawRect(2, 58, 14, 4).drawRect(48, 58, 14, 4).endFill(); }
    } else if (key.startsWith('boss_')) {
      return drawBoss(key.slice(5));
    } else if (key === 'powerup') {
      g.beginFill(0xffd23b).drawCircle(32, 32, 28).endFill();
      g.lineStyle(3, 0xffffff).drawCircle(32, 32, 28);
      g.lineStyle(4, 0x7a4a00).moveTo(18, 18).lineTo(46, 46).moveTo(46, 18).lineTo(18, 46).moveTo(32, 12).lineTo(32, 28);
    } else if (key === 'powerupLaser') {
      g.beginFill(0x0b3550).drawCircle(32, 32, 28).endFill();
      g.lineStyle(3, 0x6ff3ff).drawCircle(32, 32, 28);
      g.lineStyle(0);
      g.beginFill(0x6ff3ff, 0.5).drawRect(25, 8, 14, 48).endFill();
      g.beginFill(0xffffff).drawRect(29, 8, 6, 48).endFill();
    } else if (key === 'powerupFlame') {
      g.beginFill(0x4a1a05).drawCircle(32, 32, 28).endFill();
      g.lineStyle(3, 0xff8a2b).drawCircle(32, 32, 28);
      g.lineStyle(0);
      g.beginFill(0xff5a1f).drawPolygon([32, 8, 46, 30, 44, 46, 32, 54, 20, 46, 18, 30, 26, 24]).endFill();
      g.beginFill(0xffd23b).drawPolygon([32, 24, 40, 38, 38, 48, 32, 52, 26, 48, 24, 38]).endFill();
    } else if (key === 'powerupShield') {
      // Item azul com um escudo.
      g.beginFill(0x0b2f50).drawCircle(32, 32, 28).endFill();
      g.lineStyle(3, 0x4fd8ff).drawCircle(32, 32, 28);
      g.lineStyle(0);
      g.beginFill(0x4fd8ff).drawPolygon([32, 12, 48, 18, 46, 36, 32, 52, 18, 36, 16, 18]).endFill();
      g.beginFill(0xbff4ff).drawPolygon([32, 18, 42, 22, 41, 34, 32, 45]).endFill();
    } else if (key === 'powerupHoming') {
      // Item rosa com tres chevrons (>>>) apontando para cima.
      g.beginFill(0x4a0a3a).drawCircle(32, 32, 28).endFill();
      g.lineStyle(3, 0xff5ad8).drawCircle(32, 32, 28);
      for (let i = 0; i < 3; i++) {
        const y = 16 + i * 10;
        g.lineStyle(4, i === 0 ? 0xffffff : i === 1 ? 0xffb3ec : 0xff5ad8, 1, 0.5).moveTo(18, y + 10).lineTo(32, y).lineTo(46, y + 10);
      }
      g.lineStyle(0);
    } else if (key === 'powerupNuke') {
      // Simbolo de radiacao.
      g.beginFill(0xfff27a).drawCircle(32, 32, 29).endFill();
      g.lineStyle(3, 0x111111).drawCircle(32, 32, 29);
      g.lineStyle(0);
      for (let i = 0; i < 3; i++) {
        const a0 = -Math.PI / 2 + i * (2 * Math.PI / 3) - Math.PI / 6;
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const a = a0 + (k / 8) * (Math.PI / 3);
          pts.push(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24);
        }
        for (let k = 8; k >= 0; k--) {
          const a = a0 + (k / 8) * (Math.PI / 3);
          pts.push(32 + Math.cos(a) * 9, 32 + Math.sin(a) * 9);
        }
        g.beginFill(0x111111).drawPolygon(pts).endFill();
      }
      g.beginFill(0x111111).drawCircle(32, 32, 5).endFill();
    } else if (key === 'asteroid') {
      g.beginFill(0x8a7a6a).drawPolygon([10, 22, 24, 6, 44, 8, 58, 24, 56, 46, 40, 58, 20, 56, 6, 40]).endFill();
      g.beginFill(0x5e5348).drawCircle(24, 26, 7).drawCircle(42, 40, 9).drawCircle(40, 20, 4).endFill();
    }
    return { g, w, h };
  }

  // Chefes vetoriais (frente virada para baixo, na direcao do jogador). Cada um tem sua propria area de desenho.
  function drawBoss(id) {
    const g = new PIXI.Graphics();
    if (id === 'vader') {
      // TIE Advanced x1: asas curvas dobradas para dentro, fuselagem traseira e cabine redonda.
      const w = 128; const h = 108;
      g.beginFill(0x2a2f45).drawPolygon([6, 8, 36, 30, 40, 54, 36, 78, 6, 100, 20, 54]).drawPolygon([122, 8, 92, 30, 88, 54, 92, 78, 122, 100, 108, 54]).endFill();
      g.lineStyle(2, 0x6a7290).moveTo(6, 8).lineTo(20, 54).lineTo(6, 100).moveTo(122, 8).lineTo(108, 54).lineTo(122, 100).lineStyle(0);
      g.lineStyle(1, 0x4a5270).moveTo(12, 30).lineTo(32, 40).moveTo(12, 78).lineTo(32, 68).moveTo(116, 30).lineTo(96, 40).moveTo(116, 78).lineTo(96, 68).lineStyle(0);
      g.beginFill(0x5a6278).drawRect(38, 51, 52, 7).endFill();
      g.beginFill(0x6a7080).drawRect(51, 28, 26, 22).endFill();
      g.beginFill(0x8a8f9c).drawCircle(64, 58, 20).endFill();
      g.beginFill(0x111522).drawCircle(64, 60, 10).endFill();
      g.lineStyle(2, 0x8a8f9c).moveTo(64, 50).lineTo(64, 70).moveTo(54, 60).lineTo(74, 60).lineStyle(0);
      return { g, w, h };
    }
    if (id === 'boba') {
      // Slave I: casco oval verde com faixa vermelha, asas baixas e cabine na frente.
      const w = 100; const h = 128;
      g.beginFill(0x4a5e3a).drawPolygon([18, 78, 2, 114, 26, 104]).drawPolygon([82, 78, 98, 114, 74, 104]).endFill();
      g.beginFill(0x5e7a4a).drawEllipse(50, 56, 36, 50).endFill();
      g.beginFill(0x8a3a2a).drawEllipse(50, 42, 22, 28).endFill();
      g.beginFill(0x6f8c58).drawEllipse(50, 70, 18, 14).endFill();
      g.beginFill(0x7a7f88).drawRoundedRect(38, 96, 24, 24, 8).endFill();
      g.beginFill(0x111522).drawCircle(50, 108, 6).endFill();
      g.beginFill(0x2a2a2a).drawRect(30, 100, 5, 14).drawRect(65, 100, 5, 14).endFill();
      g.beginFill(0x7fe8ff).drawRect(34, 6, 10, 4).drawRect(56, 6, 10, 4).endFill();
      return { g, w, h };
    }
    if (id === 'maul') {
      // Sith Infiltrator: esfera escura, asas longas abertas com aletas nas pontas e janela vermelha.
      const w = 140; const h = 84;
      g.beginFill(0x22232b).drawPolygon([4, 34, 56, 30, 56, 54, 4, 50]).drawPolygon([136, 34, 84, 30, 84, 54, 136, 50]).endFill();
      g.lineStyle(2, 0x4a4c58).moveTo(4, 34).lineTo(56, 30).moveTo(84, 30).lineTo(136, 34).lineStyle(0);
      g.beginFill(0x2e2f38).drawPolygon([2, 22, 16, 28, 16, 56, 2, 62]).drawPolygon([138, 22, 124, 28, 124, 56, 138, 62]).endFill();
      g.beginFill(0x3a3c46).drawCircle(70, 42, 24).endFill();
      g.beginFill(0x2a2b33).drawCircle(70, 42, 15).endFill();
      g.beginFill(0xff3b3b).drawCircle(70, 54, 6).endFill();
      g.beginFill(0xff8a5a).drawRect(60, 14, 20, 4).endFill();
      return { g, w, h };
    }
    if (id === 'destroyer') {
      // Destroier Estelar: triangulo com a ponta para baixo, torre de comando e motores atras.
      const w = 128; const h = 80;
      g.beginFill(0x9aa0ab).drawPolygon([64, 78, 4, 8, 124, 8]).endFill();
      g.beginFill(0x868c97).drawPolygon([64, 78, 64, 8, 124, 8]).endFill();
      g.lineStyle(1.5, 0x5a606b).moveTo(64, 74).lineTo(64, 12).moveTo(22, 20).lineTo(106, 20).moveTo(40, 40).lineTo(88, 40).lineStyle(0);
      g.beginFill(0x6a707b).drawRect(48, 8, 32, 16).endFill();
      g.beginFill(0xb8bec8).drawCircle(54, 9, 4).drawCircle(74, 9, 4).endFill();
      g.beginFill(0x7fe8ff).drawRect(20, 2, 18, 5).drawRect(55, 2, 18, 5).drawRect(90, 2, 18, 5).endFill();
      return { g, w, h };
    }
    // Estrela da Morte: esfera com trincheira e o prato do superlaser.
    const w = 128; const h = 128;
    g.beginFill(0x7a8299).drawCircle(64, 64, 60).endFill();
    g.beginFill(0x5a6278).drawRect(5, 61, 118, 6).endFill();
    g.lineStyle(1, 0x5a6278, 0.8).moveTo(12, 38).lineTo(116, 38).moveTo(12, 90).lineTo(116, 90).moveTo(26, 18).lineTo(102, 18).moveTo(26, 110).lineTo(102, 110).lineStyle(0);
    g.beginFill(0x5a6278).drawCircle(44, 40, 17).endFill();
    g.beginFill(0x4a5068).drawCircle(44, 40, 11).endFill();
    g.beginFill(0x7dff7d).drawCircle(44, 40, 3).endFill();
    return { g, w, h };
  }

  // Naves vetoriais (64x64, bico para cima).
  function drawShip(id) {
    const g = new PIXI.Graphics();
    if (id === 'red' || id === 'blue') {
      const body = id === 'red' ? 0xd8323a : 0x2b6cff;
      const glass = id === 'red' ? 0xffb03b : 0x4fd8ff;
      g.beginFill(body).drawPolygon([32, 8, 60, 56, 4, 56]).endFill();
      g.beginFill(glass).drawPolygon([32, 2, 44, 44, 32, 38, 20, 44]).endFill();
      g.beginFill(0xffffff).drawCircle(32, 26, 5).endFill();
      g.beginFill(0xff9a3b).drawPolygon([26, 56, 38, 56, 32, 64]).endFill();
    } else if (id === 'falcon') {
      // Disco com as duas "mandibulas" na frente e a cabine na lateral direita.
      g.beginFill(0x9aa0a8).drawPolygon([18, 22, 20, 2, 29, 2, 29, 22]).drawPolygon([35, 22, 35, 2, 44, 2, 46, 22]).endFill();
      g.beginFill(0xb8bcc4).drawCircle(32, 36, 26).endFill();
      g.lineStyle(1.5, 0x6d727a).drawCircle(32, 36, 26).drawCircle(32, 36, 9).moveTo(32, 12).lineTo(32, 27).moveTo(8, 36).lineTo(23, 36).moveTo(41, 36).lineTo(56, 36);
      g.lineStyle(0);
      g.beginFill(0x8d939b).drawRect(22, 40, 8, 10).drawRect(36, 26, 8, 6).endFill();
      g.beginFill(0xb8bcc4).drawPolygon([52, 22, 62, 16, 64, 22, 56, 30]).endFill();
      g.beginFill(0x2a3550).drawCircle(61, 18, 3).endFill();
      g.beginFill(0x7fe8ff).drawRect(12, 58, 40, 4).endFill();
    } else if (id === 'xwing') {
      // Fuselagem estreita e asas em X com canhoes nas pontas.
      g.beginFill(0xd9dde3).drawPolygon([2, 30, 62, 30, 58, 42, 6, 42]).endFill();
      g.beginFill(0xc8323a).drawRect(10, 32, 12, 4).drawRect(42, 32, 12, 4).endFill();
      g.beginFill(0x8d939b).drawRect(1, 10, 4, 34).drawRect(59, 10, 4, 34).endFill();
      g.beginFill(0xff4b4b).drawRect(1, 8, 4, 3).drawRect(59, 8, 4, 3).endFill();
      g.beginFill(0x9aa0a8).drawRect(14, 40, 8, 14).drawRect(42, 40, 8, 14).endFill();
      g.beginFill(0xf0f2f5).drawPolygon([32, 0, 38, 20, 38, 56, 26, 56, 26, 20]).endFill();
      g.beginFill(0xc8323a).drawRect(26, 24, 12, 3).endFill();
      g.beginFill(0x2a3550).drawPolygon([32, 28, 36, 34, 36, 42, 28, 42, 28, 34]).endFill();
      g.beginFill(0x7fe8ff).drawRect(15, 54, 6, 4).drawRect(43, 54, 6, 4).endFill();
    } else if (id === 'naboo') {
      // Nave amarela com nariz cromado e dois motores longos.
      g.beginFill(0xffd23b).drawEllipse(32, 30, 9, 28).endFill();
      g.beginFill(0xe6e9ee).drawPolygon([32, 0, 37, 14, 27, 14]).endFill();
      g.beginFill(0xffd23b).drawPolygon([23, 26, 4, 46, 4, 54, 24, 44]).drawPolygon([41, 26, 60, 46, 60, 54, 40, 44]).endFill();
      g.beginFill(0xc9ced6).drawRoundedRect(2, 24, 7, 34, 3).drawRoundedRect(55, 24, 7, 34, 3).endFill();
      g.beginFill(0x2a3550).drawEllipse(32, 22, 4, 7).endFill();
      g.beginFill(0x7fe8ff).drawRect(3, 58, 5, 5).drawRect(56, 58, 5, 5).endFill();
    }
    return g;
  }

  async function loadTextures(renderer) {
    const cfg = window.SPRITES_CONFIG || {};
    const tex = {};
    await Promise.all(SPRITE_KEYS.map(async (key) => {
      const img = await loadImage(cfg[key]);
      if (img) { tex[key] = PIXI.Texture.from(img); return; }
      const { g, w, h } = drawFallback(key);
      tex[key] = renderer.generateTexture(g, { region: new PIXI.Rectangle(0, 0, w, h) });
      g.destroy();
    }));
    const shipCfg = cfg.ships || {};
    await Promise.all(Object.keys(SHIPS).map(async (id) => {
      const img = await loadImage(shipCfg[id]);
      if (img) { tex['ship_' + id] = PIXI.Texture.from(img); return; }
      const g = drawShip(id);
      tex['ship_' + id] = renderer.generateTexture(g, { region: new PIXI.Rectangle(0, 0, 64, 64) });
      g.destroy();
    }));
    return tex;
  }

  function makeSprite(tex, key) {
    const s = new PIXI.Sprite(tex[key]);
    s.anchor.set(0.5);
    s.width = SIZES[key][0];
    s.height = SIZES[key][1];
    return s;
  }

  function overlap(a, b, shrink = 0.8) {
    return Math.abs(a.x - b.x) * 2 < (a.width + b.width) * shrink &&
           Math.abs(a.y - b.y) * 2 < (a.height + b.height) * shrink;
  }

  class SpaceGame {
    constructor(host, callbacks = {}) {
      this.host = host;
      this.cb = callbacks;
      this.input = { left: false, right: false, up: false, down: false, fire: false };
      this.s = null;
      this.targetX = null;
      this.targetY = null;
      this.shipId = 'blue';
      this.mode = 'normal'; // 'normal' (campanha) ou 'bossrush'
      this.moveDir = 0;
    }

    async init() {
      const app = new PIXI.Application({
        width: W, height: H, background: 0x05060f, antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true,
      });
      this.app = app;
      this.host.appendChild(app.view);
      this.tex = await loadTextures(app.renderer);

      this.bg = new PIXI.Container();
      this.world = new PIXI.Container();
      this.hud = new PIXI.Container();
      app.stage.addChild(this.bg, this.world, this.hud);

      this.stars = [];
      for (let i = 0; i < 70; i++) {
        const st = new PIXI.Sprite(PIXI.Texture.WHITE);
        const z = Math.random();
        st.width = st.height = 1 + z * 1.5;
        st.alpha = 0.3 + z * 0.7;
        st.x = Math.random() * W; st.y = Math.random() * H;
        st.speed = 15 + z * 60;
        this.bg.addChild(st);
        this.stars.push(st);
      }


      this.banner = new PIXI.Text('', {
        fontFamily: 'Segoe UI, Arial', fontSize: 34, fontWeight: '700', fill: 0xffd23b,
        stroke: 0x000000, strokeThickness: 5, align: 'center',
      });
      this.banner.anchor.set(0.5);
      this.banner.position.set(W / 2, H / 2 - 40);
      this.banner.visible = false;
      this.hud.addChild(this.banner);

      this.powerText = new PIXI.Text('', { fontFamily: 'Segoe UI, Arial', fontSize: 16, fontWeight: '700', fill: 0xffd23b, stroke: 0x000000, strokeThickness: 3 });
      this.powerText.position.set(8, 22); // abaixo da barra de vida do chefe
      this.powerText.visible = false;
      this.hud.addChild(this.powerText);

      // Efeitos das armas especiais (laser, chamas, onda de choque) e clarao da bomba.
      this.fx = new PIXI.Graphics();
      app.stage.addChildAt(this.fx, app.stage.getChildIndex(this.hud));
      this.flash = new PIXI.Sprite(PIXI.Texture.WHITE);
      this.flash.width = W; this.flash.height = H;
      this.flash.alpha = 0;
      this.hud.addChildAt(this.flash, 0);

      // Textura da flecha teleguiada (aponta para cima).
      const ag = new PIXI.Graphics();
      for (let i = 0; i < 3; i++) {
        const y = 1 + i * 7;
        ag.lineStyle(3, i === 0 ? 0xffffff : i === 1 ? 0xff9be6 : 0xff5ad8, 1, 0.5).moveTo(2, y + 7).lineTo(9, y).lineTo(16, y + 7);
      }
      this.arrowTex = app.renderer.generateTexture(ag, { region: new PIXI.Rectangle(0, 0, 18, 24) });
      ag.destroy();

      this.bossBar = new PIXI.Graphics();
      this.hud.addChild(this.bossBar);

      this._bindInput();
      app.ticker.add(() => this._tick(Math.min(app.ticker.deltaMS / 1000, 0.05)));
    }

    _bindInput() {
      const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire' };
      window.addEventListener('keydown', (e) => {
        const k = map[e.code];
        if (!k) return;
        if (this.s && this.s.running) e.preventDefault();
        this.input[k] = true;
        if (k !== 'fire') { this.targetX = null; this.targetY = null; this.mouseCtl = false; }
      });
      window.addEventListener('keydown', (e) => {
        if ((e.code === 'KeyO' || e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && this.useReserve()) e.preventDefault();
      });
      window.addEventListener('keyup', (e) => { const k = map[e.code]; if (k) this.input[k] = false; });
      window.addEventListener('blur', () => { this.input.left = this.input.right = this.input.up = this.input.down = this.input.fire = false; });

      const v = this.app.view;
      const toX = (e) => { const r = v.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
      const toY = (e) => { const r = v.getBoundingClientRect(); return ((e.clientY - r.top) / r.height) * H; };
      // Mouse: a nave segue o cursor; clique atira.
      // Toque (celular): arrastar o dedo em qualquer ponto move a nave junto (movimento relativo,
      // para o dedo nao cobrir a nave) e ela atira sozinha enquanto o dedo estiver na tela.
      const TOUCH_GAIN = 1.4;
      this.touch = null;
      v.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse') { this.mouseCtl = true; this.targetX = toX(e); this.targetY = toY(e); return; }
        const t = this.touch;
        if (!t || t.id !== e.pointerId || !this.s) return;
        e.preventDefault();
        this.targetX = Math.max(0, Math.min(W, t.shipX + (toX(e) - t.x) * TOUCH_GAIN));
        this.targetY = Math.max(0, Math.min(H, t.shipY + (toY(e) - t.y) * TOUCH_GAIN));
      });
      v.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') { this.mouseCtl = true; this.targetX = toX(e); this.targetY = toY(e); this.input.fire = true; return; }
        if (!this.s || this.touch) return;
        e.preventDefault();
        try { v.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        const p = this.s.player;
        this.touch = { id: e.pointerId, x: toX(e), y: toY(e), shipX: p.x, shipY: p.y };
        this.targetX = p.x; this.targetY = p.y;
        this.input.fire = true;
      });
      const endTouch = (e) => {
        if (e.pointerType === 'mouse') { this.input.fire = false; return; }
        if (this.touch && this.touch.id === e.pointerId) { this.touch = null; this.input.fire = false; }
      };
      window.addEventListener('pointerup', endTouch);
      window.addEventListener('pointercancel', endTouch);
      v.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    // Define o tamanho do campo antes de cada partida (1024x576 no PC, 480xN no celular em pe).
    setSize(w, h) {
      W = Math.round(w); H = Math.round(h);
      PLAYER_Y = H - 56; PLAYER_MAX_Y = H - 34;
      if (!this.app) return;
      this.app.renderer.resize(W, H);
      this.flash.width = W; this.flash.height = H;
      this.banner.position.set(W / 2, H / 2 - 40);
      for (const st of this.stars) { st.x = Math.random() * W; st.y = Math.random() * H; }
    }
    size() { return [W, H]; }

    _updateBackground(dt) {
      for (const st of this.stars) {
        st.y += st.speed * dt;
        if (st.y > H) { st.y = -2; st.x = Math.random() * W; }
      }
    }

    // Bater de asas dos mynocks: escala vertical sobre o tamanho original do sprite.
    _applyFlap() {
      for (const e of this.s.enemies) {
        if (e.fy == null) continue;
        if (e.bsy == null) e.bsy = e.scale.y;
        e.scale.y = e.bsy * e.fy;
      }
    }
    // ---------- Ciclo de vida ----------
    start() {
      this._clear();
      this.targetX = this.targetY = null;
      this.touch = null;
      this.paused = false;
      const player = new PIXI.Sprite(this.tex['ship_' + this.shipId]);
      player.anchor.set(0.5);
      [player.width, player.height] = SHIPS[this.shipId].size;
      player.position.set(W / 2, PLAYER_Y);
      this.world.addChild(player);
      this.s = {
        running: true, score: 0, lives: START_LIVES, wave: 1, t: 0,
        shotLevel: 0, bossesKilled: 0, nextHeal: HEAL_EVERY,
        shield: 0, reserve: null, slug: null, slugT: -1,
        player, invuln: 0, fireCd: 0, shake: 0, powerT: 18,
        weapon: null, beam: null, whip: null, whipT: 0, hitTick: 0, sndT: 0, nukeFx: null,
        enemies: [], eBullets: [], pBullets: [], asteroids: [], particles: [], pickups: [], floats: [],
        cfg: waveConfig(1), boss: null, spawned: 0, quota: 0, spawnT: 0, asteroidT: 3, banner: 1.6,
      };
      this._showBanner(this._waveTitle());
      this.cb.onScore && this.cb.onScore(0);
      this.cb.onLives && this.cb.onLives(START_LIVES);
      this.cb.onWave && this.cb.onWave(1);
    }

    _clear() {
      this.world.removeChildren().forEach((c) => c.destroy());
      if (this.s) for (const f of this.s.floats) f.destroy();
      this.bossBar.clear();
      this.banner.visible = false;
      this.powerText.visible = false;
      this.fx.clear();
      this.flash.alpha = 0;
      if (window.GameAudio) window.GameAudio.setLoop(null);
      this.input.left = this.input.right = this.input.up = this.input.down = this.input.fire = false;
    }

    _showBanner(text) { this.banner.text = text; this.banner.visible = true; }

    _startWave() {
      const s = this.s;
      const rush = this.mode === 'bossrush';
      const bossWave = this._isBossWave(s.wave);
      s.cfg = waveConfig(s.wave);
      s.spawned = 0;
      // Boss Rush: so uma escolta pequena junto com o chefe.
      s.quota = rush ? Math.min(3 + s.wave * 2, 16) : bossWave ? s.cfg.bossQuota : s.cfg.quota;
      s.spawnT = rush ? 3 : 0.4;
      // Verme espacial (exogorth): aparece na onda 2 e depois em 60% das ondas comuns.
      const slugChance = s.wave === 2 ? 1 : 0.6;
      s.slugT = !rush && !bossWave && s.wave >= 2 && Math.random() < slugChance ? 5 + Math.random() * 8 : -1;
      if (bossWave) {
        // Nivel do chefe: 1, 2, 3... (no modo normal, um por chefe a cada 5 ondas).
        const level = rush ? s.wave : s.wave / BOSS_EVERY;
        // Os 5 chefes se repetem em ciclo (Boss Rush e modo infinito); a cada volta ganham outra cor.
        const def = BOSSES[(level - 1) % BOSSES.length];
        const b = makeSprite(this.tex, 'boss_' + def.id);
        b.def = def;
        b.level = level;
        b.tint = BOSS_TINTS[Math.floor((level - 1) / BOSSES.length) % BOSS_TINTS.length];
        b.position.set(W / 2, -b.height / 2);
        b.hp = b.maxHp = rush ? 30 + level * 14 : s.cfg.bossHp;
        b.fireT = 1; // primeiro ataque logo depois de entrar na tela
        b.fire2T = 3.5;
        b.t = 0;
        this.world.addChild(b);
        s.boss = b;
        this._floatText(W / 2, H / 2, L('boss.' + def.id), 0xffd23b, 24);
        this.cb.onBoss && this.cb.onBoss();
      }
    }

    // Inimigos entram por qualquer borda (cima, esquerda, direita, baixo) e voam em padroes.
    _spawnEnemy() {
      const s = this.s;
      const w = s.wave;
      // Peso de cada tipo por onda: os tipos novos entram aos poucos (mynocks na 2, sondas na 3, bombardeiros na 4).
      const weights = {
        enemy1: Math.max(0.25, 1 - w * 0.1),
        enemy2: 0.3 + Math.min(0.5, (w - 1) * 0.12),
        enemy3: w > 1 ? Math.min(0.5, (w - 1) * 0.1) : 0,
        mynock: w >= 2 ? 0.3 : 0,
        probe: w >= 3 ? Math.min(0.25, 0.08 * (w - 2)) : 0,
        bomber: w >= 4 ? Math.min(0.25, 0.07 * (w - 3)) : 0,
      };
      let r = Math.random() * Object.values(weights).reduce((a, b) => a + b, 0);
      let type = 'enemy1';
      for (const [k, v] of Object.entries(weights)) { r -= v; if (r <= 0) { type = k; break; } }
      if (type === 'mynock') { this._spawnMynocks(); return; }

      const e = makeSprite(this.tex, type);
      // Entram por cima ou pelas laterais, sempre na metade de cima: nunca nascem em cima do jogador.
      const edges = w >= 2 ? ['top', 'top', 'top', 'left', 'right'] : ['top', 'top', 'left', 'right'];
      const edge = edges[Math.floor(Math.random() * edges.length)];
      const m = 30;
      let x; let y;
      if (edge === 'top') { x = 30 + Math.random() * (W - 60); y = -m; }
      else if (edge === 'left') { x = -m; y = 40 + Math.random() * H * 0.4; }
      else { x = W + m; y = 40 + Math.random() * H * 0.4; }
      const tx = 60 + Math.random() * (W - 120);
      const ty = 100 + Math.random() * (H * 0.4);
      const ang = Math.atan2(ty - y, tx - x);
      const speedK = { enemy3: 1.15, bomber: 0.45, probe: 0.8 }[type] || 1;
      const speed = (s.cfg.speed + Math.random() * 40) * speedK;

      Object.assign(e, {
        type, bx: x, by: y, ang, speed, age: 0, entered: false, hp: ENEMY_HP[type] || 1,
        amp: 40 + Math.random() * 40, freq: 2 + Math.random(), phase: Math.random() * 6.28,
        fireT: 0.8 + Math.random() * 1.5,
        tx, ty, stay: 6 + Math.random() * 2, // sonda: vai ate (tx, ty), paira e depois sobe
      });
      e.position.set(x, y);
      this.world.addChild(e);
      s.enemies.push(e);
      s.spawned += 1;
    }

    // Revoada de mynocks: 3 a 5 morcegos atravessam a tela de lado, ondulando, sem atirar.
    _spawnMynocks() {
      const s = this.s;
      const room = (s.cfg.maxAlive || 99) - s.enemies.length; // respeita o teto de inimigos vivos
      const n = Math.max(1, Math.min(3 + Math.floor(Math.random() * 2), s.quota - s.spawned, room));
      const fromLeft = Math.random() < 0.5;
      const y0 = 50 + Math.random() * H * 0.35;
      const ang = (fromLeft ? 0 : Math.PI) + (Math.random() - 0.5) * 0.5;
      const phase = Math.random() * 6.28;
      for (let i = 0; i < n; i++) {
        const e = makeSprite(this.tex, 'mynock');
        const x = fromLeft ? -30 - i * 42 : W + 30 + i * 42;
        const y = y0 + (i % 2 ? 18 : -18);
        Object.assign(e, {
          type: 'mynock', bx: x, by: y, ang, speed: s.cfg.speed * 1.25 + 30, age: 0, entered: false, hp: 1,
          phase: phase + i * 0.7, fireT: 99,
        });
        e.position.set(x, y);
        this.world.addChild(e);
        s.enemies.push(e);
        s.spawned += 1;
      }
    }

    // ---------- Utilidades ----------
    _rect(x, y, w, h, color, parent) {
      const sp = new PIXI.Sprite(PIXI.Texture.WHITE);
      sp.anchor.set(0.5);
      sp.width = w; sp.height = h; sp.tint = color;
      sp.position.set(x, y);
      (parent || this.world).addChild(sp);
      return sp;
    }

    _burst(x, y, color, n = 10) {
      for (let i = 0; i < n; i++) {
        const p = this._rect(x, y, 3, 3, color);
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 160;
        p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.life = 0.4 + Math.random() * 0.4; p.max = p.life;
        this.s.particles.push(p);
      }
    }

    _remove(list, item) {
      const i = list.indexOf(item);
      if (i >= 0) list.splice(i, 1);
      item.destroy();
    }

    _addScore(n) {
      const s = this.s;
      const before = Math.floor(s.score / 100);
      s.score += n;
      this.cb.onScore && this.cb.onScore(s.score);
      if (Math.floor(s.score / 100) > before) {
        window.GameAudio.play('milestone100');
        this.cb.onMilestone && this.cb.onMilestone(s.score);
      }
      // +1 vida a cada 1000 pontos.
      while (s.score >= s.nextHeal) {
        s.nextHeal += HEAL_EVERY;
        this._heal();
      }
    }

    _heal() {
      const s = this.s;
      if (!s.running || s.lives >= MAX_LIVES) return;
      s.lives += 1;
      this._floatText(s.player.x, s.player.y - 40, L('g.heal'), 0xff5a6e, 24);
      this._burst(s.player.x, s.player.y, 0xff5a6e, 14);
      this.cb.onLives && this.cb.onLives(s.lives);
      this.cb.onHeal && this.cb.onHeal(s.lives);
    }

    _damage() {
      const s = this.s;
      if (!s.running) return;
      if (s.shield > 0) { this._burst(s.player.x, s.player.y, 0x4fd8ff, 10); s.shake = 0.12; return; }
      if (s.invuln > 0) return;
      s.lives -= 1;
      s.invuln = 1.6;
      s.shake = 0.35;
      this._burst(s.player.x, s.player.y, 0xff5a3b, 16);
      window.GameAudio.play('playerDamage');
      this.cb.onLives && this.cb.onLives(s.lives);
      this.cb.onDamage && this.cb.onDamage();
      if (s.lives <= 0) this._gameOver();
    }

    _gameOver() {
      const s = this.s;
      s.running = false;
      this.banner.visible = false;
      this.powerText.visible = false;
      s.weapon = s.beam = s.whip = null;
      window.GameAudio.setLoop(null);
      this._burst(s.player.x, s.player.y, 0xffd23b, 30);
      s.player.visible = false;
      this.cb.onGameOver && this.cb.onGameOver(s.score);
    }

    // ---------- Loop ----------
    _tick(dt) {
      if (this.paused) return; // pausa: congela tudo (o quadro atual continua na tela)
      this._updateBackground(dt);
      const s = this.s;
      if (!s) return;
      this._updateParticles(dt);
      this._updateFloats(dt);
      this._drawFx(dt);
      if (s.shake > 0) {
        s.shake -= dt;
        this.world.position.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      } else this.world.position.set(0, 0);
      if (!s.running) return;

      s.t += dt;
      this._applyFlap();
      this._updatePlayer(dt);
      this._updateBullets(dt);
      this._updatePickups(dt);
      // O verme espacial termina a animacao mesmo durante o letreiro de troca de onda.
      if (s.slug) this._updateSlug(dt);

      if (s.banner > 0) {
        s.banner -= dt;
        if (s.banner <= 0) { this.banner.visible = false; this._startWave(); }
        return;
      }
      this._updateSpawns(dt);
      this._updateEnemies(dt);
      this._updateBoss(dt);
      this._updateAsteroids(dt);
      if (s.slugT > 0 && !s.slug) {
        s.slugT -= dt;
        if (s.slugT <= 0) this._spawnSlug();
      }
      this._collisions();

      if (s.running && s.spawned >= s.quota && s.enemies.length === 0 && !s.boss) this._waveCleared();
    }

    _updateSpawns(dt) {
      const s = this.s;
      if (s.spawned >= s.quota) return;
      s.spawnT -= dt;
      // Tela cheia: espera abrir espaco antes de mandar mais gente.
      if (s.spawnT <= 0 && s.enemies.length >= s.cfg.maxAlive) { s.spawnT = 0.3; return; }
      if (s.spawnT <= 0) {
        s.spawnT = s.cfg.spawnEvery * (0.7 + Math.random() * 0.6);
        // Esquadrao: varios inimigos entram ao mesmo tempo, cada um por uma borda.
        for (let i = 0; i < s.cfg.squad && s.spawned < s.quota && s.enemies.length < s.cfg.maxAlive; i++) this._spawnEnemy();
      }
    }

    _updatePlayer(dt) {
      const s = this.s;
      const p = s.player;
      const speed = 320;
      const dirX = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      const dirY = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);
      const step = (this.mouseCtl ? 4000 : speed * 1.6) * dt;
      if (dirX !== 0) p.x += dirX * speed * dt;
      else if (this.targetX !== null) p.x += Math.max(-step, Math.min(step, this.targetX - p.x));
      if (dirY !== 0) p.y += dirY * speed * 0.8 * dt;
      else if (this.targetY !== null) p.y += Math.max(-step, Math.min(step, this.targetY - p.y));
      p.x = Math.max(24, Math.min(W - 24, p.x));
      p.y = Math.max(PLAYER_MIN_Y, Math.min(PLAYER_MAX_Y, p.y));
      // Avisa a interface quando a nave comeca/para de andar para os lados (avatar anda junto).
      const vx = (p.x - (s.lastX ?? p.x)) / Math.max(dt, 0.001);
      s.lastX = p.x;
      const mv = vx > 60 ? 1 : vx < -60 ? -1 : 0;
      if (mv !== this.moveDir) { this.moveDir = mv; this.cb.onMove && this.cb.onMove(mv); }

      const w = s.weapon;
      if (w) {
        w.time -= dt;
        const info = WEAPONS[w.type];
        if (w.time <= 0) s.weapon = null;
      }
      if (s.shield > 0) s.shield = Math.max(0, s.shield - dt);
      // Contadores no canto: arma ativa e escudo.
      const lines = [];
      if (s.weapon) lines.push(`${wName(s.weapon.type)} ${Math.ceil(s.weapon.time)}s`);
      if (s.shield > 0) lines.push(`${wName('shield')} ${Math.ceil(s.shield)}s`);
      this.powerText.visible = lines.length > 0;
      if (lines.length) {
        this.powerText.text = lines.join('\n');
        this.powerText.style.fill = s.weapon ? WEAPONS[s.weapon.type].color : WEAPONS.shield.color;
      }
      if (s.invuln > 0) {
        s.invuln -= dt;
        p.alpha = Math.floor(s.t * 14) % 2 ? 0.3 : 1;
      } else p.alpha = 1;

      s.fireCd -= dt;
      s.sndT -= dt;
      s.beam = null;
      s.whip = null;
      const type = s.weapon ? s.weapon.type : null;
      if (!(this.input.fire && type === 'laser')) s.laserX = null; // feixe desligado: sem varredura
      if (this.input.fire && type === 'laser') this._fireLaser(dt);
      else if (this.input.fire && type === 'flame') this._fireFlame(dt);
      else if (this.input.fire && s.fireCd <= 0) {
        s.fireCd = 0.32;
        const spread = type === 'spread';
        // Tiro padrao: 1 + nivel tiros paralelos para cima (o nivel sobe a cada chefe vencido).
        const streams = 1 + s.shotLevel;
        const gap = 9;
        for (let i = 0; i < streams; i++) {
          const ox = (i - (streams - 1) / 2) * gap;
          const b = this._rect(p.x + ox, p.y - 20, 4, 16, spread ? 0xffd23b : 0x6ff3ff);
          b.vx = 0; b.vy = -540;
          s.pBullets.push(b);
        }
        // Power-up de diagonais soma 4 tiros diagonais.
        if (spread) {
          for (const [dx, dy] of [[-0.707, -0.707], [0.707, -0.707], [-0.707, 0.707], [0.707, 0.707]]) {
            const b = this._rect(p.x + dx * 20, p.y + dy * 20, 4, 16, 0xffd23b);
            b.rotation = Math.atan2(dx, -dy);
            b.vx = dx * 540; b.vy = dy * 540;
            s.pBullets.push(b);
          }
        }
        // Flechas teleguiadas: 2 flechas rosa que perseguem o alvo mais proximo.
        if (type === 'homing') {
          for (const side of [-1, 1]) {
            const a = this._arrow(p.x + side * 16, p.y - 10, -Math.PI / 2 + side * 0.9);
            s.pBullets.push(a);
          }
        }
        window.GameAudio.play(spread ? 'spreadShoot' : 'playerShoot');
      }
      // Som continuo do laser / lanca-chamas so enquanto o tiro estiver pressionado.
      window.GameAudio.setLoop(this.input.fire && type === 'laser' ? 'laserLoop' : this.input.fire && type === 'flame' ? 'flameLoop' : null);
    }

    // ---------- Armas especiais ----------
    // Laser: feixe reto do bico da nave ate o topo da tela; atravessa tudo no caminho.
    _fireLaser(dt) {
      const s = this.s;
      const p = s.player;
      const x = p.x;
      const bottom = p.y - p.height / 2;
      s.beam = { x, bottom };
      // Faixa varrida pelo feixe desde o frame anterior: se a nave andou rapido, nada fica "entre" dois frames.
      const prevX = s.laserX != null ? s.laserX : x;
      s.laserX = x;
      const minX = Math.min(prevX, x);
      const maxX = Math.max(prevX, x);
      const half = 7;
      const inBeam = (o) => o.x + o.width * 0.45 + half > minX && o.x - o.width * 0.45 - half < maxX && o.y - o.height / 2 < bottom && o.y > -20;
      // Inimigos de 1 de vida morrem no primeiro contato: checa a cada frame.
      for (const e of [...s.enemies]) if ((e.hp || 1) <= 1 && inBeam(e)) this._killEnemy(e);
      // Inimigos resistentes, asteroides, chefe e verme levam dano por tempo (cadencia fixa).
      s.hitTick -= dt;
      if (s.hitTick > 0) return;
      s.hitTick = 0.08;
      for (const e of [...s.enemies]) if (inBeam(e)) this._hitEnemy(e, 1);
      for (const a of [...s.asteroids]) if (inBeam(a)) this._hitAsteroid(a, 1);
      if (s.boss && inBeam(s.boss)) this._hitBoss(1, x, s.boss.y + s.boss.height / 2);
      if (s.slug && s.slug.ext > 0.15 && inBeam(s.slug.head)) this._hitSlug(1);
    }

    // Lanca-chamas: corrente de chamas que balanca como um chicote na frente da nave.
    _fireFlame(dt) {
      const s = this.s;
      const p = s.player;
      s.whipT += dt;
      const N = 14;
      const seg = 13;
      let x = p.x;
      let y = p.y - p.height / 2;
      const pts = [];
      for (let i = 0; i < N; i++) {
        // Cada elo segue o anterior com atraso: a ponta "estala" depois da base.
        const a = Math.sin((s.whipT - i * 0.045) * 5.5) * (0.6 + i * 0.045);
        x += Math.sin(a) * seg;
        y -= Math.cos(a) * seg;
        pts.push({ x, y, r: 6 + i * 0.75 });
      }
      s.whip = pts;
      if (Math.random() < 0.5) {
        const tip = pts[N - 1];
        const f = this._rect(tip.x, tip.y, 4, 4, Math.random() < 0.5 ? 0xff8a2b : 0xffd23b);
        f.vx = (Math.random() - 0.5) * 80; f.vy = -40 - Math.random() * 60; f.life = f.max = 0.35;
        s.particles.push(f);
      }
      s.hitTick -= dt;
      if (s.hitTick > 0) return;
      s.hitTick = 0.09;
      const touch = (o) => pts.some((q) => Math.abs(o.x - q.x) < o.width * 0.4 + q.r && Math.abs(o.y - q.y) < o.height * 0.4 + q.r);
      for (const e of [...s.enemies]) if (touch(e)) this._hitEnemy(e, 1);
      for (const a of [...s.asteroids]) if (touch(a)) this._hitAsteroid(a, 1);
      if (s.boss && touch(s.boss)) this._hitBoss(1, s.boss.x, s.boss.y + s.boss.height / 2);
      if (s.slug && s.slug.ext > 0.15 && touch(s.slug.head)) this._hitSlug(1);
    }

    // Bomba nuclear: clarao + onda de choque; destroi inimigos, asteroides e tiros inimigos,
    // e tira metade da vida maxima do chefe.
    _nuke() {
      const s = this.s;
      const p = s.player;
      s.nukeFx = { t: 0, x: p.x, y: p.y };
      this.flash.alpha = 1;
      s.shake = 0.9;
      window.GameAudio.play('nuke');
      for (const b of s.eBullets.splice(0)) b.destroy();
      for (const e of [...s.enemies]) this._killEnemy(e, true);
      for (const a of [...s.asteroids]) this._hitAsteroid(a, 99, true);
      if (s.boss) this._hitBoss(Math.ceil(s.boss.maxHp / 2), s.boss.x, s.boss.y);
      if (s.slug) this._hitSlug(Math.ceil(s.slug.maxHp / 2), true);
      this._floatText(W / 2, H / 2 - 40, L('g.nuke'), 0xfff27a, 30);
    }

    _drawFx(dt) {
      const s = this.s;
      const g = this.fx;
      g.clear();
      if (this.flash.alpha > 0) this.flash.alpha = Math.max(0, this.flash.alpha - dt * 1.6);
      if (!s) return;
      if (s.weapon && s.running) {
        // Aura da arma ativa em volta da nave (pisca nos ultimos 2s).
        const p = s.player;
        const pulse = 0.5 + Math.sin(s.t * 10) * 0.25;
        const ending = s.weapon.time < 2 && Math.floor(s.t * 8) % 2;
        if (!ending) g.lineStyle(3, WEAPONS[s.weapon.type].color, pulse).drawCircle(p.x, p.y, Math.max(p.width, p.height) * 0.62).lineStyle(0);
      }
      if (s.shield > 0 && s.running) {
        // Bolha de escudo (pisca nos ultimos 3s).
        const p = s.player;
        const blink = s.shield < 3 && Math.floor(s.t * 8) % 2;
        if (!blink) {
          const r = Math.max(p.width, p.height) * 0.78 + Math.sin(s.t * 6) * 2;
          g.beginFill(0x4fd8ff, 0.12).drawCircle(p.x, p.y, r).endFill();
          g.lineStyle(3, 0x9ff0ff, 0.85).drawCircle(p.x, p.y, r).lineStyle(0);
          g.lineStyle(1.5, 0xffffff, 0.5).arc(p.x, p.y, r - 4, s.t * 3, s.t * 3 + 1.2).lineStyle(0);
        }
      }
      if (s.beam) {
        const { x, bottom } = s.beam;
        const wob = 1 + Math.random() * 0.25;
        g.beginFill(0x2bd8ff, 0.25).drawRect(x - 13 * wob, 0, 26 * wob, bottom).endFill();
        g.beginFill(0x6ff3ff, 0.7).drawRect(x - 6 * wob, 0, 12 * wob, bottom).endFill();
        g.beginFill(0xffffff).drawRect(x - 2, 0, 4, bottom).endFill();
        g.beginFill(0xffffff, 0.9).drawCircle(x, bottom, 9 * wob).endFill();
      }
      if (s.whip) {
        for (const q of s.whip) {
          const r = q.r * (0.85 + Math.random() * 0.3);
          g.beginFill(0xff3b1f, 0.35).drawCircle(q.x, q.y, r * 1.5).endFill();
          g.beginFill(0xff8a2b, 0.85).drawCircle(q.x, q.y, r).endFill();
          g.beginFill(0xffe27a, 0.95).drawCircle(q.x, q.y, r * 0.45).endFill();
        }
      }
      const sl = s.boss && s.boss.laser;
      if (sl && sl.phase !== 'done' && sl.ox != null) {
        if (sl.phase === 'charge') {
          // Mira: linha fina piscando + brilho crescendo no prato.
          const k = sl.t / 1.1;
          g.lineStyle(2, 0x7dff7d, 0.35 + 0.45 * (Math.floor(sl.t * 10) % 2)).moveTo(sl.ox, sl.oy).lineTo(sl.x, H + 40).lineStyle(0);
          g.beginFill(0x7dff7d, 0.4 + 0.5 * k).drawCircle(sl.ox, sl.oy, 4 + 10 * k).endFill();
        } else {
          const wob = 1 + Math.random() * 0.2;
          g.lineStyle(44 * wob, 0x2bff5a, 0.35).moveTo(sl.ox, sl.oy).lineTo(sl.x, H + 40);
          g.lineStyle(20 * wob, 0x7dff7d, 0.85).moveTo(sl.ox, sl.oy).lineTo(sl.x, H + 40);
          g.lineStyle(6, 0xffffff, 1).moveTo(sl.ox, sl.oy).lineTo(sl.x, H + 40).lineStyle(0);
          g.beginFill(0xffffff, 0.9).drawCircle(sl.ox, sl.oy, 16 * wob).endFill();
        }
      }
      if (s.nukeFx) {
        const n = s.nukeFx;
        n.t += dt;
        const k = n.t / 0.9;
        if (k >= 1) s.nukeFx = null;
        else {
          g.lineStyle(14 * (1 - k) + 2, 0xfff27a, 1 - k).drawCircle(n.x, n.y, k * 900);
          g.lineStyle(6 * (1 - k) + 1, 0xff8a2b, (1 - k) * 0.8).drawCircle(n.x, n.y, k * 700);
          g.lineStyle(0);
        }
      }
    }

    _updateBullets(dt) {
      const s = this.s;
      for (const b of [...s.pBullets]) {
        if (b.homing) this._steerArrow(b, dt);
        b.x += b.vx * dt; b.y += b.vy * dt;
        const out = b.y < -20 || b.y > H + 20 || b.x < -20 || b.x > W + 20;
        if (out || (b.homing && (b.life -= dt) <= 0)) this._remove(s.pBullets, b);
      }
      for (const b of [...s.eBullets]) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.fuse != null) {
          // Carga sismica: gira, pisca cada vez mais rapido e estoura.
          b.fuse -= dt;
          b.rotation += dt * 3;
          b.alpha = b.fuse < 0.7 ? (Math.floor(b.fuse * 16) % 2 ? 0.35 : 1) : 1;
          if (b.fuse <= 0) { this._explodeMine(b); this._remove(s.eBullets, b); continue; }
        }
        if (b.y > H + 20 || b.y < -20 || b.x < -20 || b.x > W + 20) this._remove(s.eBullets, b);
      }
    }

    // Flecha rosa teleguiada (sprite com rastro de particulas).
    _arrow(x, y, ang) {
      const a = new PIXI.Sprite(this.arrowTex);
      a.anchor.set(0.5);
      a.position.set(x, y);
      a.homing = true;
      a.ang = ang;
      a.speed = 430;
      a.life = 2.6;
      a.vx = Math.cos(ang) * a.speed; a.vy = Math.sin(ang) * a.speed;
      a.rotation = ang + Math.PI / 2;
      this.world.addChild(a);
      return a;
    }

    _steerArrow(a, dt) {
      const s = this.s;
      // Alvo: inimigo, chefe ou asteroide mais perto (prefere o que esta a frente).
      let best = null; let bd = Infinity;
      const consider = (o) => {
        const d = Math.hypot(o.x - a.x, o.y - a.y) + (o.y > a.y + 40 ? 120 : 0);
        if (d < bd) { bd = d; best = o; }
      };
      s.enemies.forEach(consider);
      s.asteroids.forEach(consider);
      if (s.boss) consider(s.boss);
      if (s.slug && !s.slug.dead && s.slug.ext > 0.3) consider(s.slug.head);
      if (best) {
        const want = Math.atan2(best.y - a.y, best.x - a.x);
        let d = want - a.ang;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const turn = 7 * dt;
        a.ang += Math.max(-turn, Math.min(turn, d));
      }
      a.vx = Math.cos(a.ang) * a.speed; a.vy = Math.sin(a.ang) * a.speed;
      a.rotation = a.ang + Math.PI / 2;
      if (Math.random() < 0.5) {
        const t = this._rect(a.x, a.y, 3, 3, 0xff9be6);
        t.vx = -a.vx * 0.05; t.vy = -a.vy * 0.05; t.life = t.max = 0.25;
        s.particles.push(t);
      }
    }

    _enemyShoot(x, y, ang, speed) {
      const b = this._rect(x, y, 5, 14, 0xff4b4b);
      b.vx = Math.cos(ang) * speed; b.vy = Math.sin(ang) * speed;
      b.rotation = ang - Math.PI / 2;
      this.s.eBullets.push(b);
    }

    _updateEnemies(dt) {
      const s = this.s;
      const p = s.player;
      for (const e of [...s.enemies]) {
        e.age += dt;
        if (e.hitT > 0 && (e.hitT -= dt) <= 0) e.tint = 0xffffff; // fim do piscar de dano
        if (e.type === 'mynock') {
          // Voa de lado ondulando e batendo as asas (fy achata o sprite na vertical).
          e.bx += Math.cos(e.ang) * e.speed * dt;
          e.by += Math.sin(e.ang) * e.speed * dt;
          e.x = e.bx;
          e.y = e.by + Math.sin(e.age * 4 + e.phase) * 24;
          e.fy = 0.55 + 0.45 * Math.abs(Math.sin(e.age * 13 + e.phase));
        } else if (e.type === 'probe') {
          // Sonda: vai ate o ponto alvo, paira balancando e depois sobe para fora da tela.
          if (e.age < e.stay) {
            const k = Math.min(1, dt * 1.6);
            e.x += (e.tx - e.x) * k;
            e.y += (e.ty + Math.sin(e.age * 2.5) * 10 - e.y) * k;
          } else e.y -= e.speed * dt;
          e.rotation = Math.sin(e.age * 1.8) * 0.18;
        } else if (e.type === 'enemy3') {
          // Perseguidor: curva em direcao ao jogador por 5s e depois segue reto.
          if (e.age < 5) {
            const want = Math.atan2(p.y - e.y, p.x - e.x);
            let d = want - e.ang;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            e.ang += Math.max(-1.3 * dt, Math.min(1.3 * dt, d));
          }
          e.x += Math.cos(e.ang) * e.speed * dt;
          e.y += Math.sin(e.ang) * e.speed * dt;
        } else {
          e.bx += Math.cos(e.ang) * e.speed * dt;
          e.by += Math.sin(e.ang) * e.speed * dt;
          // enemy2 faz zigue-zague senoidal; enemy1 voa reto.
          const off = e.type === 'enemy2' ? Math.sin(e.age * e.freq + e.phase) * e.amp : 0;
          e.x = e.bx + Math.cos(e.ang + Math.PI / 2) * off;
          e.y = e.by + Math.sin(e.ang + Math.PI / 2) * off;
        }

        const inside = e.x > 0 && e.x < W && e.y > 0 && e.y < H;
        if (inside) e.entered = true;
        const far = e.x < -70 || e.x > W + 70 || e.y < -70 || e.y > H + 70;
        if ((e.entered && far) || e.age > 20) { this._remove(s.enemies, e); continue; }

        if (inside && e.type !== 'enemy3' && e.type !== 'mynock') {
          e.fireT -= dt;
          // Justica: com muitos tiros na tela ou colado no jogador, o inimigo segura o tiro um pouco.
          const tooClose = Math.hypot(p.x - e.x, p.y - e.y) < 140;
          if (e.fireT <= 0 && (s.eBullets.length >= s.cfg.maxBullets || tooClose)) e.fireT = 0.4;
          if (e.fireT <= 0) {
            const aim = Math.atan2(p.y - e.y, p.x - e.x);
            if (e.type === 'probe') {
              // Anel de 6 tiros, girando a cada rajada.
              e.fireT = 3.2;
              for (let i = 0; i < 6; i++) this._enemyShoot(e.x, e.y, e.age + (i / 6) * Math.PI * 2, s.cfg.bulletSpeed * 0.65);
            } else if (e.type === 'bomber') {
              // Leque de 3 tiros mirado no jogador.
              e.fireT = s.cfg.fireEvery * 1.8 * (0.7 + Math.random() * 0.6);
              for (const a of [-0.25, 0, 0.25]) this._enemyShoot(e.x, e.y + 10, aim + a, s.cfg.bulletSpeed * 0.9);
            } else {
              e.fireT = s.cfg.fireEvery * (e.type === 'enemy1' ? 1.3 : 1) * (0.7 + Math.random() * 0.6);
              this._enemyShoot(e.x, e.y, aim, s.cfg.bulletSpeed);
            }
          }
        }
      }
    }

    _updateBoss(dt) {
      const s = this.s;
      const b = s.boss;
      this.bossBar.clear();
      if (!b) return;
      b.t += dt;
      const def = b.def;
      // Vaivem lateral suave (cada chefe tem sua velocidade); a investida do Vader sobrepoe o alvo.
      const amp = Math.max(0, W / 2 - b.width / 2 - 20);
      let tx = W / 2 + Math.sin(b.t * def.speed) * amp;
      // Altura: fica abaixo da barra de vida (topo da tela) e no quarto de cima do campo.
      const ty = Math.max(b.height / 2 + 30, Math.min(def.y, H * 0.25)) + Math.sin(b.t * 1.1) * 20;
      if (b.dash) {
        tx = b.dash.x;
        b.dash.t -= dt;
        if (b.dash.t <= 0) {
          // Fim da investida: rajada curta para baixo.
          for (const a of [-0.15, 0, 0.15]) this._enemyShoot(b.x, b.y + b.height / 2, Math.PI / 2 + a, Math.min(320, 230 + b.level * 10));
          b.dash = null;
        }
      }
      b.x += (tx - b.x) * Math.min(1, dt * (b.dash ? 5 : 2));
      b.y = b.t < 1.5 ? Math.min(ty, b.y + 120 * dt) : ty;
      if (b.t > 1.5) this._bossAttack(b, dt);
      this._updateSuperlaser(b, dt);
      // Barra de vida no topo da tela.
      const bw = W - 80;
      this.bossBar.beginFill(0x331111).drawRect(40, 8, bw, 7).endFill();
      this.bossBar.beginFill(0xff3b3b).drawRect(40, 8, bw * Math.max(0, b.hp / b.maxHp), 7).endFill();
      this.bossBar.lineStyle(1, 0xffffff, 0.6).drawRect(40, 8, bw, 7).lineStyle(0);
    }

    // Ataques dos chefes. Cada padrao devolve o tempo ate o proximo uso. Todos deixam rota de fuga:
    // leques tem espaco entre os tiros, as cargas piscam antes de explodir, as fileiras tem um vao
    // e o superlaser mostra a mira antes de disparar.
    _bossAttack(b, dt) {
      const s = this.s;
      const lv = b.level;
      const sp = Math.min(300, 200 + lv * 10);
      const aim = () => Math.atan2(s.player.y - b.y, s.player.x - b.x);
      const front = b.y + b.height / 2 - 10;
      const shoot = (pattern) => {
        if (pattern === 'aimed') {
          // Leque mirado no jogador (3 tiros; 5 a partir do nivel 3).
          const spread = lv >= 3 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0, 0.3];
          for (const a of spread) this._enemyShoot(b.x, front, aim() + a, sp);
          return Math.max(0.9, 1.4 - lv * 0.05);
        }
        if (pattern === 'dash') {
          // Vader: avanca ate ficar em cima do jogador e dispara para baixo no fim.
          b.dash = { x: Math.max(b.width / 2, Math.min(W - b.width / 2, s.player.x)), t: 0.8 };
          return 3.4;
        }
        if (pattern === 'mines') {
          // Boba Fett: cargas sismicas que descem devagar, piscam e explodem em anel.
          const n = lv >= 4 ? 3 : 2;
          for (let i = 0; i < n; i++) this._dropMine(b.x + (i - (n - 1) / 2) * 70, front, 1.5 + i * 0.25);
          return Math.max(2.2, 3 - lv * 0.08);
        }
        if (pattern === 'spiral') {
          // Darth Maul: dois bracos de tiros girando.
          const a = b.t * (2.2 + lv * 0.08);
          this._enemyShoot(b.x, b.y, a, sp * 0.75);
          this._enemyShoot(b.x, b.y, a + Math.PI, sp * 0.75);
          return Math.max(0.13, 0.2 - lv * 0.006);
        }
        if (pattern === 'broadside') {
          // Destroier: fileira de canhoes atirando para baixo, com um vao de 2 canhoes para passar.
          const n = 8;
          const gap = Math.floor(Math.random() * (n - 1));
          for (let i = 0; i < n; i++) {
            if (i === gap || i === gap + 1) continue;
            const x = b.x - b.width * 0.42 + (i / (n - 1)) * b.width * 0.84;
            this._enemyShoot(x, b.y, Math.PI / 2, sp * 0.65);
          }
          return Math.max(1.4, 2 - lv * 0.05);
        }
        if (pattern === 'superlaser') {
          // Estrela da Morte: mira 1,1s (linha fina) e dispara 0,6s (feixe largo).
          b.laser = { x: s.player.x, t: 0, phase: 'charge' };
          return 5;
        }
        // 'ring': anel de tiros em todas as direcoes, girando a cada rajada.
        const nShots = Math.min(16, 8 + lv);
        b.ringOff = (b.ringOff || 0) + 0.25;
        for (let i = 0; i < nShots; i++) this._enemyShoot(b.x, b.y, b.ringOff + (i / nShots) * Math.PI * 2, sp * 0.7);
        return Math.max(1.3, 2.1 - lv * 0.06);
      };
      if (b.dash || (b.laser && b.laser.phase !== 'done')) return; // durante a investida/superlaser, so isso
      b.fireT -= dt;
      if (b.fireT <= 0) b.fireT = shoot(b.def.main);
      b.fire2T -= dt;
      if (b.fire2T <= 0) b.fire2T = shoot(b.def.extra) * (b.def.extra === 'aimed' ? 2 : 1);
    }

    // Carga sismica: tiro inimigo especial com pavio; ao estourar vira um anel de 8 tiros.
    _dropMine(x, y, fuse) {
      const m = this._rect(x, y, 14, 14, 0x9fe8ff);
      m.rotation = Math.PI / 4;
      m.vx = 0; m.vy = 70;
      m.fuse = fuse;
      this.s.eBullets.push(m);
    }

    _explodeMine(m) {
      const s = this.s;
      this._burst(m.x, m.y, 0x9fe8ff, 14);
      window.GameAudio.play('asteroidExplode');
      const sp = Math.min(220, 150 + s.wave * 4);
      for (let i = 0; i < 8; i++) this._enemyShoot(m.x, m.y, (i / 8) * Math.PI * 2 + Math.PI / 8, sp);
    }

    // Superlaser da Estrela da Morte: do prato ate o ponto mirado na parte de baixo da tela.
    _updateSuperlaser(b, dt) {
      const L2 = b.laser;
      if (!L2 || L2.phase === 'done') return;
      L2.t += dt;
      // Prato fica no quadrante de cima/esquerda do desenho (44,40 de 128x128).
      L2.ox = b.x + (44 / 128 - 0.5) * b.width;
      L2.oy = b.y + (40 / 128 - 0.5) * b.height;
      if (L2.phase === 'charge' && L2.t >= 1.1) { L2.phase = 'fire'; L2.t = 0; window.GameAudio.play('nuke'); this.s.shake = 0.3; }
      else if (L2.phase === 'fire') {
        const p = this.s.player;
        // Distancia da nave ate o segmento do feixe.
        const ax = L2.ox; const ay = L2.oy; const bx = L2.x; const by = H + 40;
        const k = Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
        const d = Math.hypot(p.x - (ax + (bx - ax) * k), p.y - (ay + (by - ay) * k));
        if (d < 24) this._damage();
        if (L2.t >= 0.6) L2.phase = 'done';
      }
    }

    _updateAsteroids(dt) {
      const s = this.s;
      s.asteroidT -= dt;
      if (s.asteroidT <= 0) {
        s.asteroidT = Math.max(1.1, 4 - s.wave * 0.3) * (0.7 + Math.random() * 0.6);
        const a = makeSprite(this.tex, 'asteroid');
        const k = 0.7 + Math.random() * 0.7;
        a.width = SIZES.asteroid[0] * k; a.height = SIZES.asteroid[1] * k;
        a.position.set(30 + Math.random() * (W - 60), -30);
        a.vy = 70 + s.wave * 8 + Math.random() * 40;
        a.vx = (Math.random() - 0.5) * 40;
        a.spin = (Math.random() - 0.5) * 3;
        a.hp = k > 1.1 ? 2 : 1;
        this.world.addChild(a);
        s.asteroids.push(a);
      }
      for (const a of [...s.asteroids]) {
        a.y += a.vy * dt; a.x += a.vx * dt; a.rotation += a.spin * dt;
        if (a.y > H + 40) this._remove(s.asteroids, a);
      }
    }

    // ---------- Verme espacial (exogorth) ----------
    // Uma rocha gigante desce pela lateral; de dentro dela o verme da 3 botes na direcao do jogador.
    // So a cabeca leva dano; corpo e rocha absorvem os tiros. Encostar no verme ou na rocha tira vida.
    _spawnSlug() {
      const s = this.s;
      const left = Math.random() < 0.5;
      const rock = makeSprite(this.tex, 'asteroid');
      const size = Math.min(150, W * 0.28);
      rock.width = rock.height = size;
      rock.tint = 0x9a8f84;
      rock.position.set(left ? W * 0.2 : W * 0.8, -size / 2);
      const g = new PIXI.Graphics();
      this.world.addChild(rock, g);
      const hp = 14 + s.wave * 2;
      s.slug = {
        rock, g, phase: 'enter', t: 0, cycles: 0, ext: 0, mouth: 0.3, flash: 0, dead: false,
        hp, maxHp: hp, baseX: rock.x, stopY: Math.min(150, H * 0.26),
        tx: rock.x, ty: H, dir: Math.PI / 2, head: { x: rock.x, y: rock.y, width: 56, height: 56 }, segs: [],
      };
      this._floatText(W / 2, H / 2 - 60, L('g.slug'), 0xff7a5a, 26);
      window.GameAudio.play('asteroidExplode');
      this.cb.onSlug && this.cb.onSlug();
    }

    _updateSlug(dt) {
      const s = this.s;
      const sl = s.slug;
      const rock = sl.rock;
      const p = s.player;
      const ease = (k) => 1 - (1 - k) * (1 - k);
      sl.t += dt;
      sl.flash = Math.max(0, sl.flash - dt);
      rock.rotation += dt * 0.15;
      if (sl.phase === 'enter') {
        rock.y += 70 * dt;
        if (rock.y >= sl.stopY) { rock.y = sl.stopY; sl.phase = 'wait'; sl.t = 0; }
      } else if (sl.phase === 'wait') {
        // A rocha treme: aviso de que o verme vai sair.
        rock.x = sl.baseX + Math.sin(sl.t * 55) * (sl.t > 0.6 ? 3 : 1);
        if (sl.t > 1.3) { rock.x = sl.baseX; sl.tx = p.x; sl.ty = p.y; sl.phase = 'lunge'; sl.t = 0; }
      } else if (sl.phase === 'lunge') {
        sl.ext = ease(Math.min(1, sl.t / 0.5));
        sl.mouth = 1;
        if (sl.t >= 0.5) { sl.phase = 'bite'; sl.t = 0; }
      } else if (sl.phase === 'bite') {
        // Morde o ar e acompanha o jogador devagar.
        sl.mouth = 0.35 + 0.65 * Math.abs(Math.sin(sl.t * 9));
        sl.tx += (p.x - sl.tx) * Math.min(1, dt * 1.2);
        sl.ty += (p.y - sl.ty) * Math.min(1, dt * 1.2);
        if (sl.t >= 0.9) { sl.phase = 'retract'; sl.t = 0; }
      } else if (sl.phase === 'retract') {
        sl.ext = 1 - ease(Math.min(1, sl.t / 0.7));
        sl.mouth = Math.max(0.3, sl.mouth - dt * 2);
        if (sl.t >= 0.7) { sl.ext = 0; sl.cycles += 1; sl.phase = sl.cycles >= 3 ? 'leave' : 'wait'; sl.t = 0; }
      } else {
        // 'leave': recolhe o verme e a rocha segue descendo ate sair da tela.
        sl.ext = Math.max(0, sl.ext - dt * 2.5);
        if (sl.ext === 0) rock.y += 90 * dt;
        if (rock.y - rock.height / 2 > H) { this._removeSlug(); return; }
      }
      this._layoutSlug();
      this._drawSlug();
    }

    // Posiciona os aneis do corpo entre a rocha e o alvo, com uma ondulacao lateral.
    _layoutSlug() {
      const sl = this.s.slug;
      const bx = sl.rock.x; const by = sl.rock.y;
      let dx = sl.tx - bx; let dy = sl.ty - by;
      const dist = Math.max(1, Math.hypot(dx, dy));
      dx /= dist; dy /= dist;
      const len = Math.min(dist + 30, H * 0.95) * sl.ext;
      const N = 16;
      sl.segs.length = 0;
      for (let i = 1; i <= N; i++) {
        const u = i / N;
        const wob = Math.sin(u * Math.PI) * Math.sin(sl.t * 6 + u * 5) * 16 * sl.ext;
        sl.segs.push({ x: bx + dx * len * u - dy * wob, y: by + dy * len * u + dx * wob, r: 13 + 11 * u });
      }
      const h = sl.segs[N - 1];
      sl.head.x = h.x; sl.head.y = h.y;
      sl.dir = Math.atan2(dy, dx);
    }

    _drawSlug() {
      const sl = this.s.slug;
      const g = sl.g;
      g.clear();
      // Boca da caverna na rocha.
      g.beginFill(0x140c0a, 0.9).drawEllipse(sl.rock.x, sl.rock.y, sl.rock.width * 0.2, sl.rock.height * 0.16).endFill();
      if (sl.dead || sl.ext <= 0.02) return;
      // Corpo: aneis da base para a cabeca.
      const N = sl.segs.length;
      for (let i = 0; i < N - 1; i++) {
        const q = sl.segs[i];
        g.beginFill(0x6b5246).drawCircle(q.x, q.y, q.r).endFill();
        g.lineStyle(2, 0x3a2a24).drawCircle(q.x, q.y, q.r).lineStyle(0);
      }
      // Cabeca: esfera grande com a boca cheia de dentes virada para o alvo.
      const h = sl.segs[N - 1];
      const R = 28;
      ball(g, h.x, h.y, R, sl.flash > 0 ? 0xffb0a0 : 0x7d5e50);
      const m = sl.mouth;
      const mx = h.x + Math.cos(sl.dir) * 6;
      const my = h.y + Math.sin(sl.dir) * 6;
      const mr = 6 + 14 * m;
      g.beginFill(0x3a0808).drawCircle(mx, my, mr).endFill();
      g.beginFill(0xf2ead8);
      const nT = 12;
      const tl = 4 + 3 * m;
      for (let i = 0; i < nT; i++) {
        const a = (i / nT) * Math.PI * 2;
        const ca = Math.cos(a); const sa = Math.sin(a);
        g.drawPolygon([mx + ca * mr - sa * 2.5, my + sa * mr + ca * 2.5, mx + ca * mr + sa * 2.5, my + sa * mr - ca * 2.5, mx + ca * (mr - tl), my + sa * (mr - tl)]);
      }
      g.endFill();
      // Barra de vida curta acima da cabeca.
      const bw = 60;
      g.beginFill(0x331111).drawRect(h.x - bw / 2, h.y - R - 12, bw, 5).endFill();
      g.beginFill(0xff7a5a).drawRect(h.x - bw / 2, h.y - R - 12, bw * Math.max(0, sl.hp / sl.maxHp), 5).endFill();
    }

    // Tiro do jogador contra o verme: cabeca leva dano; rocha e corpo absorvem. Devolve true se o tiro foi usado.
    _slugBullet(b) {
      const sl = this.s.slug;
      const near = (x, y, r) => Math.hypot(b.x - x, b.y - y) < r;
      if (!sl.dead && sl.ext > 0.15 && near(sl.head.x, sl.head.y, 30)) { this._hitSlug(1); return true; }
      if (near(sl.rock.x, sl.rock.y, sl.rock.width * 0.42)) { this._burst(b.x, b.y, 0xc9b79c, 2); return true; }
      if (!sl.dead && sl.ext > 0.02 && sl.segs.some((q) => near(q.x, q.y, q.r))) { this._burst(b.x, b.y, 0xa88a74, 2); return true; }
      return false;
    }

    _slugTouches(x, y, r) {
      const sl = this.s.slug;
      const near = (qx, qy, qr) => Math.hypot(x - qx, y - qy) < qr + r;
      if (near(sl.rock.x, sl.rock.y, sl.rock.width * 0.4)) return true;
      if (sl.dead || sl.ext <= 0.02) return false;
      return sl.segs.some((q, i) => i > 2 && near(q.x, q.y, q.r * 0.85));
    }

    _hitSlug(dmg, nuke) {
      const sl = this.s.slug;
      if (!sl || sl.dead) return;
      if (!nuke && sl.ext <= 0.15) return; // escondido na rocha
      sl.hp -= dmg;
      sl.flash = 0.08;
      this._burst(sl.head.x, sl.head.y, 0xffb0a0, 4);
      if (sl.hp <= 0) this._killSlug();
    }

    _killSlug() {
      const sl = this.s.slug;
      sl.dead = true;
      for (const q of sl.segs) this._burst(q.x, q.y, 0xa88a74, 5);
      this._burst(sl.head.x, sl.head.y, 0xff7a3b, 30);
      window.GameAudio.play('asteroidExplode');
      this._floatText(sl.head.x, sl.head.y, '+' + POINTS.slug, 0xff7a5a, 26);
      this._addScore(POINTS.slug);
      this._spawnPickup(sl.head.x, sl.head.y);
      sl.ext = 0; sl.phase = 'leave'; sl.t = 0;
      this._drawSlug();
    }

    _removeSlug() {
      const sl = this.s.slug;
      sl.rock.destroy();
      sl.g.destroy();
      this.s.slug = null;
    }

    // ---------- Power-ups ----------
    _randomWeapon() {
      const list = Object.entries(WEAPONS);
      let r = Math.random() * list.reduce((n, [, w]) => n + w.weight, 0);
      for (const [type, w] of list) { r -= w.weight; if (r <= 0) return type; }
      return 'spread';
    }

    _spawnPickup(x, y, type) {
      const s = this.s;
      if (s.pickups.length >= 2) return;
      const kind = type || this._randomWeapon();
      const pk = makeSprite(this.tex, WEAPONS[kind].tex);
      pk.kind = kind;
      pk.position.set(Math.max(24, Math.min(W - 24, x)), y);
      pk.t = 0; pk.bx = pk.x;
      this.world.addChild(pk);
      s.pickups.push(pk);
    }

    _collect(pk) {
      const s = this.s;
      const info = WEAPONS[pk.kind];
      this._burst(pk.x, pk.y, info.color, 20);
      this._floatText(pk.x, pk.y - 20, wName(pk.kind), info.color, 16);
      // Reserva: se ja ha um poder ativo e a reserva esta vazia, o novo poder fica guardado.
      const busy = !!s.weapon || s.shield > 0;
      if (busy && !s.reserve) {
        s.reserve = pk.kind;
        this._floatText(s.player.x, s.player.y - 46, L('g.reserved'), info.color, 15);
        window.GameAudio.play('pickup');
        this.cb.onReserve && this.cb.onReserve(s.reserve);
        return;
      }
      this._activate(pk.kind);
    }

    _activate(kind) {
      const s = this.s;
      const info = WEAPONS[kind];
      this.cb.onPowerup && this.cb.onPowerup(kind);
      if (kind === 'nuke') { this._nuke(); return; }
      if (kind === 'shield') {
        s.shield = info.time;
        window.GameAudio.play('pickupLaser');
        return;
      }
      s.weapon = { type: kind, time: info.time };
      s.hitTick = 0;
      window.GameAudio.play({ laser: 'pickupLaser', flame: 'pickupFlame' }[kind] || 'pickup');
    }

    // Usa o poder guardado (teclas O/E/Q/Shift ou botao da reserva).
    useReserve() {
      const s = this.s;
      if (!s || !s.running || this.paused || !s.reserve) return false;
      const kind = s.reserve;
      s.reserve = null;
      this.cb.onReserve && this.cb.onReserve(null);
      this._burst(s.player.x, s.player.y, WEAPONS[kind].color, 18);
      this._floatText(s.player.x, s.player.y - 46, wName(kind), WEAPONS[kind].color, 16);
      this._activate(kind);
      return true;
    }

    // Icone de um power-up (para o painel da reserva).
    powerIcon(kind) {
      const sp = new PIXI.Sprite(this.tex[WEAPONS[kind].tex]);
      const c = this.app.renderer.extract.canvas(sp);
      sp.destroy();
      return c;
    }

    _updatePickups(dt) {
      const s = this.s;
      s.powerT -= dt;
      if (s.powerT <= 0 && s.banner <= 0) {
        s.powerT = 18 + Math.random() * 12;
        this._spawnPickup(40 + Math.random() * (W - 80), -20);
      }
      for (const pk of [...s.pickups]) {
        pk.t += dt;
        pk.y += 90 * dt;
        pk.x = pk.bx + Math.sin(pk.t * 2) * 30;
        pk.rotation = Math.sin(pk.t * 3) * 0.3;
        pk.alpha = 0.75 + Math.sin(pk.t * 8) * 0.25;
        if (overlap(pk, s.player, 1)) {
          const k = { kind: pk.kind, x: pk.x, y: pk.y };
          this._remove(s.pickups, pk);
          this._collect(k);
        } else if (pk.y > H + 30) this._remove(s.pickups, pk);
      }
    }

    // ---------- Dano compartilhado por tiros, laser, chamas e bomba ----------
    _killEnemy(e, fromNuke) {
      const s = this.s;
      if (!s.enemies.includes(e)) return;
      this._burst(e.x, e.y, 0xffb347, fromNuke ? 12 : 8);
      if (!fromNuke) window.GameAudio.play('asteroidExplode');
      if (!fromNuke && Math.random() < DROP_CHANCE) this._spawnPickup(e.x, e.y);
      this._floatText(e.x, e.y, '+' + POINTS[e.type], ENEMY_COLORS[e.type]);
      this._addScore(POINTS[e.type]);
      this._remove(s.enemies, e);
    }

    // Dano em inimigos com mais de 1 de vida: pisca e solta faiscas ate morrer.
    _hitEnemy(e, dmg) {
      if (!this.s.enemies.includes(e)) return;
      e.hp = (e.hp || 1) - dmg;
      if (e.hp > 0) {
        this._burst(e.x, e.y, 0xffffff, 3);
        e.tint = 0xff8080; e.hitT = 0.08;
        return;
      }
      this._killEnemy(e);
    }

    _hitAsteroid(a, dmg, quiet) {
      const s = this.s;
      if (!s.asteroids.includes(a)) return;
      a.hp -= dmg;
      if (a.hp > 0) { this._burst(a.x, a.y + a.height / 3, 0xc9b79c, 4); return; }
      this._burst(a.x, a.y, 0xc9b79c, 14);
      if (!quiet) window.GameAudio.play('asteroidExplode');
      this._floatText(a.x, a.y, '+' + POINTS.asteroid, 0xc9b79c, 15);
      this._addScore(POINTS.asteroid);
      this._remove(s.asteroids, a);
    }

    _hitBoss(dmg, x, y) {
      const s = this.s;
      const b = s.boss;
      if (!b) return;
      b.hp -= dmg;
      this._burst(x, y, 0xffffff, 4);
      if (b.hp > 0) return;
      this._burst(b.x, b.y, 0xff7a3b, 40);
      window.GameAudio.play('asteroidExplode');
      this._floatText(b.x, b.y, '+' + POINTS.boss, 0xff3b3b, 30);
      this._remove([], b);
      s.boss = null;
      this.bossBar.clear();
      this._addScore(POINTS.boss);
      // Recompensa permanente: tiro padrao +1 nivel e +1 vida.
      s.bossesKilled += 1;
      if (s.shotLevel < MAX_SHOT_LEVEL) {
        s.shotLevel += 1;
        this._floatText(W / 2, H / 2 - 70, L('g.upgrade', { n: s.shotLevel + 1 }), 0x6ff3ff, 26);
      }
      this._heal();
      const finalBoss = this.mode === 'normal' && s.bossesKilled === CAMPAIGN_BOSSES;
      if (finalBoss) this._floatText(W / 2, H / 2 - 120, L('g.lastBossDown'), 0xffd23b, 24);
      this.cb.onUpgrade && this.cb.onUpgrade(s.shotLevel + 1, finalBoss);
      this.cb.onBossDown && this.cb.onBossDown();
    }

    // Texto "+N" que sobe e some no ponto onde o inimigo foi destruido.
    _floatText(x, y, text, color = 0xffd23b, size = 18) {
      const ft = new PIXI.Text(text, {
        fontFamily: 'Segoe UI, Arial', fontSize: size, fontWeight: '800', fill: color,
        stroke: 0x000000, strokeThickness: 4,
      });
      ft.anchor.set(0.5);
      ft.position.set(Math.max(24, Math.min(W - 24, x)), Math.max(16, Math.min(H - 16, y)));
      ft.life = ft.max = 0.9;
      this.hud.addChild(ft);
      this.s.floats.push(ft);
    }

    _updateFloats(dt) {
      const s = this.s;
      for (const f of [...s.floats]) {
        f.life -= dt;
        if (f.life <= 0) { this._remove(s.floats, f); continue; }
        f.y -= 45 * dt;
        f.alpha = Math.min(1, f.life / (f.max * 0.5));
        f.scale.set(1 + (1 - f.life / f.max) * 0.3);
      }
    }

    _updateParticles(dt) {
      const s = this.s;
      for (const p of [...s.particles]) {
        p.life -= dt;
        if (p.life <= 0) { this._remove(s.particles, p); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.alpha = p.life / p.max;
      }
    }

    _collisions() {
      const s = this.s;
      for (const b of [...s.pBullets]) {
        let used = false;
        const e = s.enemies.find((o) => overlap(b, o, 1));
        if (e) { this._hitEnemy(e, 1); used = true; }
        if (!used && s.slug) used = this._slugBullet(b);
        if (!used && s.boss && overlap(b, s.boss, 0.9)) { this._hitBoss(1, b.x, b.y); used = true; }
        if (!used) {
          const a = s.asteroids.find((o) => overlap(b, o, 1));
          if (a) { this._hitAsteroid(a, 1); used = true; }
        }
        if (used) this._remove(s.pBullets, b);
      }
      if (!s.running) return;
      for (const b of [...s.eBullets]) {
        // Hitbox justa: o tiro so acerta o miolo da nave (as pontas das asas podem raspar).
        if (overlap(b, s.player, 0.55)) { this._remove(s.eBullets, b); this._damage(); if (!s.running) return; }
      }
      for (const e of [...s.enemies]) {
        if (overlap(e, s.player, 0.7)) {
          if (s.shield > 0) { this._killEnemy(e); continue; }
          this._burst(e.x, e.y, 0xffb347, 12);
          window.GameAudio.play('asteroidExplode');
          this._remove(s.enemies, e);
          this._damage();
          if (!s.running) return;
        }
      }
      if (s.boss && overlap(s.boss, s.player, 0.7)) { this._damage(); if (!s.running) return; }
      if (s.slug && this._slugTouches(s.player.x, s.player.y, 14)) { this._damage(); if (!s.running) return; }
      for (const a of [...s.asteroids]) {
        if (overlap(a, s.player, 0.75)) {
          this._burst(a.x, a.y, 0xc9b79c, 14);
          window.GameAudio.play('asteroidExplode');
          this._remove(s.asteroids, a);
          this._damage();
          if (!s.running) return;
        }
      }
    }

    _waveCleared() {
      const s = this.s;
      window.GameAudio.play('waveClear');
      this._addScore(POINTS.wave);
      this._floatText(W / 2, H / 2 + 20, L('g.waveDone', { n: POINTS.wave }), 0x6ff3ff, 22);
      s.wave += 1;
      s.banner = 1.8;
      if (s.slug && s.slug.phase !== 'leave') { s.slug.phase = 'leave'; s.slug.t = 0; }
      for (const b of s.eBullets.splice(0)) b.destroy();
      this._showBanner(this._waveTitle());
      this.cb.onWave && this.cb.onWave(s.wave);
    }

    setShip(id) { if (SHIPS[id]) this.shipId = id; }

    setMode(m) { this.mode = m === 'bossrush' ? 'bossrush' : 'normal'; }

    _isBossWave(w) {
      if (this.mode === 'bossrush') return true;
      return w % BOSS_EVERY === 0 && w / BOSS_EVERY <= CAMPAIGN_BOSSES;
    }

    _waveTitle() {
      const w = this.s.wave;
      if (this.mode === 'bossrush') return L('g.rushBoss', { n: w });
      if (this._isBossWave(w)) return L('g.bossWave', { n: w, b: w / BOSS_EVERY });
      if (this.s.bossesKilled >= CAMPAIGN_BOSSES) return L('g.endless', { n: w });
      return L('g.wave', { n: w });
    }

    get running() { return !!(this.s && this.s.running); }

    setPaused(v) {
      this.paused = !!v;
      // Solta teclas e toque para a nave nao "andar sozinha" ao voltar.
      this.input.left = this.input.right = this.input.up = this.input.down = this.input.fire = false;
      this.touch = null;
      if (this.paused) window.GameAudio.setLoop(null);
    }

    // Imagem da nave para os botoes de escolha.
    shipPreview(id) {
      const sp = new PIXI.Sprite(this.tex['ship_' + id]);
      const c = this.app.renderer.extract.canvas(sp);
      sp.destroy();
      return c;
    }

    setInput(name, value) { this.input[name] = value; if (value && name !== 'fire') { this.targetX = null; this.targetY = null; } }
  }

  SpaceGame.SHIPS = SHIPS;
  window.SpaceGame = SpaceGame;
})();
