// Configuracao de sprites. Troque os caminhos (ou substitua os arquivos PNG na mesma pasta).
// Se um arquivo nao existir ou falhar ao carregar, o jogo desenha uma forma vetorial no lugar.
window.SPRITES_CONFIG = {
  player: './assets/sprites/player.png',
  enemy1: './assets/sprites/enemy1.png',
  enemy2: './assets/sprites/enemy2.png',
  enemy3: './assets/sprites/enemy3.png',
  boss: './assets/sprites/boss.png',
  asteroid: './assets/sprites/asteroid.png',
  // Power-ups (itens que caem na tela)
  powerup: './assets/sprites/powerup.png', // tiros em todas as diagonais
  powerupLaser: './assets/sprites/powerup-laser.png', // laser reto ate o topo da tela
  powerupFlame: './assets/sprites/powerup-flame.png', // lanca-chamas em chicote
  powerupNuke: './assets/sprites/powerup-nuke.png', // bomba nuclear
  powerupHoming: './assets/sprites/powerup-homing.png', // flechas rosa teleguiadas
  powerupShield: './assets/sprites/powerup-shield.png', // escudo de 15s
  // Naves escolhidas na tela inicial. Sem arquivo, o jogo desenha a nave em vetor.
  ships: {
    red: './assets/sprites/ship-red.png',
    blue: './assets/sprites/player.png',
    falcon: './assets/sprites/ship-falcon.png',
    xwing: './assets/sprites/ship-xwing.png',
    naboo: './assets/sprites/ship-naboo.png',
  },
  // Personagens: gerados por tools/build-characters.ps1 a partir de "Sprite Personagens/".
  // Cada um tem pose0 (andando), pose1 (pulando), pose2 (de lado) e pose3 (de frente).
  charactersManifest: './assets/characters/characters.json',
  characterPoses: { normal: 3, move: 0, damage: 2, yeah: 1 },
  // Avatar usado quando nenhum personagem e escolhido.
  avatarNormal: './assets/sprites/avatar-normal.png',
  avatarDamage: './assets/sprites/avatar-damage.png',
  avatarYeah: './assets/sprites/avatar-yeah.png',
};
