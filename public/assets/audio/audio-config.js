// Configuracao de audio. Troque os caminhos (ou substitua os arquivos na mesma pasta).
// Se um arquivo nao existir ou falhar ao carregar, o jogo sintetiza o som via Web Audio API.
window.AUDIO_CONFIG = {
  // Tiro padrao: blaster de Star Wars (pasta sfx, copiada de "atack sounds").
  playerShoot: './assets/audio/sfx/blaster.mp3',
  // Power-ups
  spreadShoot: './assets/audio/sfx/blaster-spread.mp3', // diagonais: blaster mais grave
  laserLoop: './assets/audio/sfx/laser-beam-loop.mp3', // laser: canhao continuo enquanto segura o tiro
  flameLoop: './assets/audio/sfx/flame-loop.mp3', // lanca-chamas: zumbido de sabre de luz enquanto segura
  nuke: './assets/audio/sfx/nuke.mp3', // bomba nuclear
  pickup: './assets/audio/sfx/pickup.mp3', // pegou o power-up de diagonais
  pickupLaser: './assets/audio/sfx/pickup-laser.mp3', // pegou o laser
  pickupFlame: './assets/audio/sfx/pickup-flame.mp3', // pegou o lanca-chamas (sabre ligando)
  waveClear: './assets/audio/sfx/wave-clear.mp3', // onda concluida
  asteroidExplode: './assets/audio/asteroid-explode.wav',
  playerDamage: './assets/audio/player-damage.wav',
  milestone100: './assets/audio/milestone-100.wav',
  // Trilha de reserva (usada se nenhuma faixa da playlist carregar).
  bgm: './assets/audio/bgm.mp3',
  // Soundtrack: faixas tocadas em sequencia durante a partida (a lista repete).
  bgmPlaylist: [
    './assets/audio/soundtrack/01-star-wars-main-theme.mp3',
    './assets/audio/soundtrack/02-the-force-theme-scandroid.mp3',
  ],
  // Faixa das ondas de chefe (a cada 5 ondas), em loop ate o chefe cair.
  bgmBoss: './assets/audio/soundtrack/03-imperial-march.mp3',
};
