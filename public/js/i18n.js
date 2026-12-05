'use strict';
// Textos do jogo em portugues e ingles. window.I18N.t('chave', { n: 1 }) devolve o texto no idioma atual.
// Elementos com data-i18n (texto), data-i18n-html (HTML fixo deste arquivo), data-i18n-ph (placeholder)
// e data-i18n-title (title/aria-label) sao atualizados ao trocar de idioma.
(function () {
  const DICT = {
    pt: {
      'doc.title': 'Deploy Wars: A Ameaça do Bug',
      'logo.sub': 'A Ameaça do Bug',
      'logo.tag': 'Desafio START() WARS — Missão Deploy · Time ACMS',
      'lang.switch': 'English',
      'btn.credits': 'Créditos',
      'credits.title': 'Créditos',
      'credits.by': 'Criado por',
      'btn.close': 'Fechar',
      'nick.label': 'Apelido do piloto (3 a 12 caracteres)',
      'nick.ph': 'Seu apelido',
      'pick.char': 'Seu personagem',
      'pick.ship': 'Sua nave',
      'pick.droid': 'Seu droide',
      'pick.mode': 'Modo de jogo',
      'mode.normal': 'Campanha',
      'mode.normal.d': '5 chefes, um a cada 3 ondas; depois, modo infinito',
      'mode.rush': '☠ Boss Rush',
      'mode.rush.d': 'Só chefes, um mais forte que o outro',
      'btn.play': 'JOGAR',
      'top.title': '🏆 Top 10',
      'howto.title': 'Como jogar',
      'howto.html':
        '<li><b>Mover:</b> setas ou W A S D, mouse, ou no celular arrastando o dedo na tela</li>' +
        '<li><b>Atirar:</b> Espaço ou clique; no celular a nave atira sozinha enquanto o dedo estiver na tela</li>' +
        '<li><b>Pausar:</b> P ou Esc (ou o botão ⏸ no painel)</li>' +
        '<li><b>Pontos:</b> caça básico 10, zigue-zague 20, perseguidor 30, mynock 15, droide sonda 30 (2 tiros), bombardeiro 40 (4 tiros), asteroide 5, chefe 200, onda concluída +50</li>' +
      '<li><b>Verme espacial:</b> uma rocha gigante desce pela lateral e o verme sai dela dando botes. Só a cabeça leva dano: acerte a boca para ganhar 150 pontos.</li>' +
        '<li><b>Chefes:</b> um a cada 3 ondas. Cada chefe vencido melhora seu tiro para sempre (2, 3, 4... tiros paralelos) e devolve 1 ♥. Depois do 5º chefe, o jogo vira modo infinito: sobreviva e acumule pontos.</li>' +
        '<li><b>Vidas:</b> começa com 4 (máximo 6). Ganha 1 ♥ a cada chefe vencido e a cada 1000 pontos.</li>' +
        '<li><b>Power-ups:</b> <b style="color:#ffd23b">dourado</b> = diagonais (10s); <b style="color:#6ff3ff">azul</b> = laser até o topo (8s, segure o tiro); <b style="color:#ff8a2b">laranja</b> = lança-chamas em chicote (8s, segure o tiro); <b style="color:#ff5ad8">rosa</b> = flechas teleguiadas que perseguem os inimigos (10s); <b style="color:#4fd8ff">escudo</b> = barreira que bloqueia todo dano por 15s; <b style="color:#fff27a">radiação</b> = bomba nuclear.</li>' +
        '<li><b>Reserva:</b> se você pegar um poder com outro já ativo, ele fica guardado. Use quando quiser com O, E, Q ou Shift (ou tocando na reserva no painel).</li>' +
        '<li>O score é salvo automaticamente a cada onda concluída e quando você morre.</li>',
      'panel.pilot': 'PILOTO',
      'panel.score': 'SCORE',
      'panel.lives': 'VIDAS',
      'panel.wave': 'ONDA',
      'panel.boss': 'CHEFE',
      'panel.shot': 'TIRO',
      'btn.pause': '⏸ Pausa',
      'btn.pause.title': 'Pausar (P ou Esc)',
      'btn.sfx': '🔊 SFX',
      'btn.bgm': '🎵 Trilha',
      'pause.title': 'Pausa',
      'pause.wave': 'Onda',
      'btn.resume': '▶ CONTINUAR',
      'btn.restart': '↻ Reiniciar partida',
      'btn.menu': 'Menu',
      'pause.hint': 'P ou Esc para continuar',
      'over.final': 'Score final:',
      'over.pilot': 'Piloto:',
      'btn.again': '▶ JOGAR DE NOVO',
      'btn.change': 'Menu / trocar piloto',
      'over.hint': 'Enter ou R para jogar de novo',
      'msg.nickLen': 'O apelido deve ter de 3 a 12 caracteres.',
      'msg.nickBad': 'Apelido inválido: use 3 a 12 letras, números, espaço, "_", "-" ou ".".',
      'msg.serverDown': 'Servidor indisponível. Tente novamente.',
      'msg.tooMany': 'Muitas tentativas. Aguarde um pouco.',
      'msg.startFail': 'Não foi possível iniciar a partida.',
      'msg.saving': 'Salvando score...',
      'msg.saved': 'Score salvo no placar!',
      'msg.saveErr': 'O servidor não aceitou o score.',
      'msg.netErr': 'Falha de rede ao salvar o score.',
      'msg.noSession': 'Partida sem sessão: score não salvo.',
      'msg.waveSaved': '✔ Onda {n} salva',
      'msg.savingShort': 'Salvando...',
      'top.empty': 'Ninguém no placar ainda. Seja o primeiro!',
      'top.down': 'Placar indisponível (servidor fora do ar?).',
      'chars.none': 'Nenhum personagem disponível: o avatar padrão será usado.',
      'g.wave': 'ONDA {n}',
      'g.bossWave': 'ONDA {n}\nCHEFE {b}/5!',
      'g.rushBoss': 'CHEFE {n}',
      'g.endless': 'ONDA {n}\nMODO INFINITO',
      'g.waveDone': 'ONDA COMPLETA +{n}',
      'g.upgrade': 'TIRO NÍVEL {n}!',
      'g.heal': '+1 ♥',
      'g.lastBossDown': 'TODOS OS CHEFES VENCIDOS!\nMODO INFINITO',
      'g.nuke': 'BOMBA NUCLEAR!',
    'g.slug': 'CUIDADO: VERME ESPACIAL!',
    'boss.vader': 'TIE ADVANCED DE DARTH VADER',
    'boss.boba': 'SLAVE I DE BOBA FETT',
    'boss.maul': 'SITH INFILTRATOR DE DARTH MAUL',
    'boss.destroyer': 'DESTRÓIER ESTELAR IMPERIAL',
    'boss.deathstar': 'ESTRELA DA MORTE',
      'w.spread': 'DIAGONAIS',
      'w.laser': 'LASER',
      'w.flame': 'LANÇA-CHAMAS',
      'w.homing': 'FLECHAS TELEGUIADAS',
      'w.shield': 'ESCUDO',
      'g.reserved': 'GUARDADO NA RESERVA',
      'panel.reserve': 'RESERVA',
      'reserve.empty': 'vazia',
      'reserve.use': '{w} · O ou E para usar',
      'reserve.useTouch': '{w} · toque para usar',
      'reserve.title': 'Poder guardado (O, E, Q ou Shift para usar)',
      'w.nuke': 'BOMBA NUCLEAR',
      'ship.red': 'Caça Vermelho',
      'ship.blue': 'Caça Azul',
      'ship.falcon': 'Millennium Falcon',
      'ship.xwing': 'X-Wing',
      'ship.naboo': 'N-1 Naboo',
    },
    en: {
      'doc.title': 'Deploy Wars: The Bug Menace',
      'logo.sub': 'The Bug Menace',
      'logo.tag': 'START() WARS Challenge — Mission Deploy · Team ACMS',
      'lang.switch': 'Português',
      'btn.credits': 'Credits',
      'credits.title': 'Credits',
      'credits.by': 'Created by',
      'btn.close': 'Close',
      'nick.label': 'Pilot nickname (3 to 12 characters)',
      'nick.ph': 'Your nickname',
      'pick.char': 'Your character',
      'pick.ship': 'Your ship',
      'pick.droid': 'Your droid',
      'pick.mode': 'Game mode',
      'mode.normal': 'Campaign',
      'mode.normal.d': '5 bosses, one every 3 waves; then endless mode',
      'mode.rush': '☠ Boss Rush',
      'mode.rush.d': 'Bosses only, each one tougher than the last',
      'btn.play': 'PLAY',
      'top.title': '🏆 Top 10',
      'howto.title': 'How to play',
      'howto.html':
        '<li><b>Move:</b> arrow keys or W A S D, mouse, or drag your finger on mobile</li>' +
        '<li><b>Shoot:</b> Space or click; on mobile the ship fires by itself while your finger is on the screen</li>' +
        '<li><b>Pause:</b> P or Esc (or the ⏸ button on the panel)</li>' +
        '<li><b>Points:</b> basic fighter 10, zigzag 20, chaser 30, mynock 15, probe droid 30 (2 hits), bomber 40 (4 hits), asteroid 5, boss 200, wave cleared +50</li>' +
      '<li><b>Space slug:</b> a giant rock drifts down the side and the slug lunges out of it. Only the head takes damage: hit the mouth for 150 points.</li>' +
        '<li><b>Bosses:</b> one every 3 waves. Each boss defeated permanently upgrades your shot (2, 3, 4... parallel shots) and restores 1 ♥. After the 5th boss the game turns endless: survive and rack up points.</li>' +
        '<li><b>Lives:</b> start with 4 (max 6). Gain 1 ♥ for each boss defeated and every 1000 points.</li>' +
        '<li><b>Power-ups:</b> <b style="color:#ffd23b">gold</b> = diagonals (10s); <b style="color:#6ff3ff">blue</b> = laser to the top (8s, hold fire); <b style="color:#ff8a2b">orange</b> = flamethrower whip (8s, hold fire); <b style="color:#ff5ad8">pink</b> = homing arrows that chase enemies (10s); <b style="color:#4fd8ff">shield</b> = barrier that blocks all damage for 15s; <b style="color:#fff27a">radiation</b> = nuke.</li>' +
        '<li><b>Reserve:</b> if you pick up a power while another is active, it is stored. Use it whenever you want with O, E, Q or Shift (or tap the reserve on the panel).</li>' +
        '<li>Your score is saved automatically after each wave and when you die.</li>',
      'panel.pilot': 'PILOT',
      'panel.score': 'SCORE',
      'panel.lives': 'LIVES',
      'panel.wave': 'WAVE',
      'panel.boss': 'BOSS',
      'panel.shot': 'SHOT',
      'btn.pause': '⏸ Pause',
      'btn.pause.title': 'Pause (P or Esc)',
      'btn.sfx': '🔊 SFX',
      'btn.bgm': '🎵 Music',
      'pause.title': 'Paused',
      'pause.wave': 'Wave',
      'btn.resume': '▶ RESUME',
      'btn.restart': '↻ Restart',
      'btn.menu': 'Menu',
      'pause.hint': 'P or Esc to resume',
      'over.final': 'Final score:',
      'over.pilot': 'Pilot:',
      'btn.again': '▶ PLAY AGAIN',
      'btn.change': 'Menu / change pilot',
      'over.hint': 'Enter or R to play again',
      'msg.nickLen': 'Nickname must be 3 to 12 characters.',
      'msg.nickBad': 'Invalid nickname: use 3 to 12 letters, numbers, space, "_", "-" or ".".',
      'msg.serverDown': 'Server unavailable. Please try again.',
      'msg.tooMany': 'Too many attempts. Please wait a moment.',
      'msg.startFail': 'Could not start the game.',
      'msg.saving': 'Saving score...',
      'msg.saved': 'Score saved to the leaderboard!',
      'msg.saveErr': 'The server did not accept the score.',
      'msg.netErr': 'Network error while saving the score.',
      'msg.noSession': 'No game session: score not saved.',
      'msg.waveSaved': '✔ Wave {n} saved',
      'msg.savingShort': 'Saving...',
      'top.empty': 'No one on the board yet. Be the first!',
      'top.down': 'Leaderboard unavailable (server down?).',
      'chars.none': 'No characters available: the default avatar will be used.',
      'g.wave': 'WAVE {n}',
      'g.bossWave': 'WAVE {n}\nBOSS {b}/5!',
      'g.rushBoss': 'BOSS {n}',
      'g.endless': 'WAVE {n}\nENDLESS MODE',
      'g.waveDone': 'WAVE CLEARED +{n}',
      'g.upgrade': 'SHOT LEVEL {n}!',
      'g.heal': '+1 ♥',
      'g.lastBossDown': 'ALL BOSSES DEFEATED!\nENDLESS MODE',
      'g.nuke': 'NUKE!',
    'g.slug': 'WATCH OUT: SPACE SLUG!',
    'boss.vader': "DARTH VADER'S TIE ADVANCED",
    'boss.boba': "BOBA FETT'S SLAVE I",
    'boss.maul': "DARTH MAUL'S SITH INFILTRATOR",
    'boss.destroyer': 'IMPERIAL STAR DESTROYER',
    'boss.deathstar': 'DEATH STAR',
      'w.spread': 'DIAGONALS',
      'w.laser': 'LASER',
      'w.flame': 'FLAMETHROWER',
      'w.homing': 'HOMING ARROWS',
      'w.shield': 'SHIELD',
      'g.reserved': 'STORED IN RESERVE',
      'panel.reserve': 'RESERVE',
      'reserve.empty': 'empty',
      'reserve.use': '{w} · O or E to use',
      'reserve.useTouch': '{w} · tap to use',
      'reserve.title': 'Stored power (O, E, Q or Shift to use)',
      'w.nuke': 'NUKE',
      'ship.red': 'Red Fighter',
      'ship.blue': 'Blue Fighter',
      'ship.falcon': 'Millennium Falcon',
      'ship.xwing': 'X-Wing',
      'ship.naboo': 'N-1 Naboo',
    },
  };

  const read = () => { try { return localStorage.getItem('sw.lang'); } catch { return null; } };
  let lang = read() || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
  if (!DICT[lang]) lang = 'pt';
  const listeners = [];

  function t(key, vars) {
    let s = (DICT[lang] && DICT[lang][key]) ?? DICT.pt[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  }

  function apply(root = document) {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.title = t('doc.title');
    root.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    root.querySelectorAll('[data-i18n-html]').forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
    root.querySelectorAll('[data-i18n-ph]').forEach((e) => { e.placeholder = t(e.dataset.i18nPh); });
    root.querySelectorAll('[data-i18n-title]').forEach((e) => { e.title = t(e.dataset.i18nTitle); e.setAttribute('aria-label', e.title); });
  }

  function setLang(l) {
    if (!DICT[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem('sw.lang', l); } catch { /* ignore */ }
    apply();
    listeners.forEach((fn) => fn(lang));
  }

  window.I18N = {
    t, apply, setLang,
    get lang() { return lang; },
    onChange(fn) { listeners.push(fn); },
  };
})();
