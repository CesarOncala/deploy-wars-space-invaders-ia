'use strict';
// Droide companheiro: fica no canto inferior da tela e comenta a partida com frases de Star Wars.
// Expoe window.Droid = { LIST, draw(id, canvas), Buddy }.
(function () {
  const LIST = {
    r2d2: { name: 'R2-D2', beeps: true },
    r4: { name: 'R4-P17', beeps: true },
    c3po: { name: 'C-3PO', beeps: false },
  };

  // Frases por evento. Astromecs falam em bipes, com a "traducao" entre parenteses.
  const LINES = {
    r2d2: {
      start: ['Que a Forca esteja com voce!', 'Pronto para decolar! Escudos no maximo.'],
      idle: [
        'Ajude-me, Obi-Wan Kenobi. Voce e minha unica esperanca.',
        'Relaxa, eu cuido dos escudos.',
        'Mantenha o foco no alvo!',
        'Use a Forca!',
        'Nao escute o C-3PO, eu sei o que estou fazendo.',
        'Os perseguidores rosas vem atras de voce. Cuidado!',
      ],
      damage: ['Escudos danificados!', 'Ai! Essa doeu nos meus circuitos!', 'Estou vendo fumaca... ok, era sua.'],
      milestone: ['Uhuuu! Isso ai!', 'Mais 100 pontos! Voce e o melhor piloto da galaxia!'],
      wave: ['Setor limpo! Proxima onda chegando.', 'Esquadrao inimigo destruido!'],
      boss: ['E uma armadilha!', 'Nave gigante a frente! Mire no centro!'],
      powerup: ['Arma nova instalada!', 'Equipamento carregado. Manda ver!'],
      nuke: ['BOOOOM!', 'Ninguem sobreviveu a isso!'],
      gameover: ['Tenho um mau pressentimento sobre isso...', 'Ainda ha esperanca. Tenta de novo!'],
    },
    r4: {
      start: ['Faca ou nao faca. Tentativa nao ha.', 'Sistemas online. Vamos nessa, piloto.'],
      idle: [
        'Ja vi pilotos melhores... mas voce ta indo bem.',
        'Nao e a nave, e o piloto.',
        'Cuidado com os asteroides!',
        'O medo leva a raiva. A raiva leva ao game over.',
        'Rebeldes nunca desistem.',
        'Eu calculo... muitos inimigos.',
      ],
      damage: ['Isso vai sair do seu salario.', 'Casco perfurado!', 'Foca no desvio, piloto!'],
      milestone: ['Nada mal. Nada mal mesmo.', '100 pontos! Ate o Han ficaria impressionado.'],
      wave: ['Onda eliminada. Proxima.', 'Mais uma vitoria para a Rebeliao!'],
      boss: ['Isso nao e uma lua. E uma estacao espacial!', 'Alvo grande detectado!'],
      powerup: ['Power-up coletado!', 'Agora sim estamos armados.'],
      nuke: ['Isso foi... excessivo. Gostei.', 'Explosao total!'],
      gameover: ['Ainda ha esperanca. Bora de novo!', 'Eu avisei sobre aquele tiro...'],
    },
    c3po: {
      start: ['Que a Forca esteja com voce, senhor!', 'Oh, ceus. La vamos nos de novo.'],
      idle: [
        'As chances de sobreviver a esta batalha sao de aproximadamente 3.720 para 1!',
        'Sou fluente em mais de seis milhoes de formas de comunicacao.',
        'Eu nao fui feito para isso! Sou um droide de protocolo!',
        'R2, onde voce se meteu?',
        'Acho que meus circuitos nao aguentam tanta emocao.',
        'Senhor, posso sugerir que desviemos dos tiros?',
      ],
      damage: ['Estamos condenados!', 'Oh, nao! Fomos atingidos!', 'Desligue-me, por favor, nao quero ver!'],
      milestone: ['Maravilha! Eu sabia que conseguiria, senhor.', 'Impressionante! Muito impressionante.'],
      wave: ['Gracas ao Criador! Sobrevivemos mais uma onda.', 'Que alivio! Quase perdi um parafuso.'],
      boss: ['Senhor, detecto uma nave enorme! Sugiro fugir!', 'Oh, ceus. Isso e muito, muito grande.'],
      powerup: ['Um equipamento novo! Use com cuidado, senhor.', 'Que tecnologia fascinante!'],
      nuke: ['Pelos circuitos do Criador! Que explosao!', 'Minha nossa! Nao sobrou nada!'],
      gameover: ['Nao diga que eu nao avisei...', 'Eu odeio quando isso acontece.'],
    },
  };
  // Falas em ingles (mesmos eventos).
  const LINES_EN = {
    r2d2: {
      start: ['May the Force be with you!', 'Ready for takeoff! Shields at maximum.'],
      idle: [
        'Help me, Obi-Wan Kenobi. You\'re my only hope.',
        'Relax, I\'ve got the shields.',
        'Stay on target!',
        'Use the Force!',
        'Don\'t listen to C-3PO, I know what I\'m doing.',
        'The pink chasers are coming for you. Careful!',
      ],
      damage: ['Shields damaged!', 'Ouch! That one hurt my circuits!', 'I see smoke... oh, it\'s yours.'],
      milestone: ['Woohoo! That\'s it!', '100 more points! Best pilot in the galaxy!'],
      wave: ['Sector clear! Next wave incoming.', 'Enemy squadron destroyed!'],
      boss: ['It\'s a trap!', 'Huge ship ahead! Aim for the center!'],
      powerup: ['New weapon installed!', 'Gear loaded. Let them have it!'],
      nuke: ['BOOOOM!', 'Nobody survived that!'],
      gameover: ['I have a bad feeling about this...', 'There is still hope. Try again!'],
    },
    r4: {
      start: ['Do or do not. There is no try.', 'Systems online. Let\'s go, pilot.'],
      idle: [
        'I\'ve seen better pilots... but you\'re doing fine.',
        'It\'s not the ship, it\'s the pilot.',
        'Watch out for the asteroids!',
        'Fear leads to anger. Anger leads to game over.',
        'Rebels never give up.',
        'I calculate... a lot of enemies.',
      ],
      damage: ['That\'s coming out of your paycheck.', 'Hull breach!', 'Focus on dodging, pilot!'],
      milestone: ['Not bad. Not bad at all.', '100 points! Even Han would be impressed.'],
      wave: ['Wave eliminated. Next.', 'Another victory for the Rebellion!'],
      boss: ['That\'s no moon. It\'s a space station!', 'Large target detected!'],
      powerup: ['Power-up collected!', 'Now we\'re armed.'],
      nuke: ['That was... excessive. I liked it.', 'Total explosion!'],
      gameover: ['There is still hope. Again!', 'I warned you about that shot...'],
    },
    c3po: {
      start: ['May the Force be with you, sir!', 'Oh, my. Here we go again.'],
      idle: [
        'The odds of surviving this battle are approximately 3,720 to 1!',
        'I am fluent in over six million forms of communication.',
        'I wasn\'t made for this! I\'m a protocol droid!',
        'R2, where are you?',
        'I don\'t think my circuits can take this much excitement.',
        'Sir, may I suggest we avoid the blaster fire?',
      ],
      damage: ['We\'re doomed!', 'Oh, no! We\'ve been hit!', 'Shut me down, please, I can\'t watch!'],
      milestone: ['Wonderful! I knew you could do it, sir.', 'Impressive! Most impressive.'],
      wave: ['Thank the Maker! We survived another wave.', 'What a relief! I nearly lost a bolt.'],
      boss: ['Sir, I detect an enormous ship! I suggest we run!', 'Oh, my. That is very, very big.'],
      powerup: ['New equipment! Use it carefully, sir.', 'What fascinating technology!'],
      nuke: ['By the Maker\'s circuits! What an explosion!', 'Goodness! There\'s nothing left!'],
      gameover: ['Don\'t say I didn\'t warn you...', 'I do hate it when this happens.'],
    },
  };
  const BEEPS = ['Bip-bup!', 'Biiip bop!', 'Vrrr bip-bip!', 'Bwiii-oop!', 'Bip bip bwooo!', 'Dwiii-dup!'];
  const PRIORITY = { gameover: 5, boss: 4, nuke: 4, damage: 3, wave: 3, milestone: 2, powerup: 2, start: 2, idle: 1 };

  // ---------- Desenho em canvas (120x150) ----------
  function astromech(g, dome, panel, eye, coneDome) {
    // pernas laterais
    g.fillStyle = '#e8ecf2';
    g.fillRect(10, 70, 16, 62); g.fillRect(94, 70, 16, 62);
    g.fillStyle = panel; g.fillRect(13, 78, 10, 24); g.fillRect(97, 78, 10, 24);
    g.fillStyle = '#9aa0a8'; g.fillRect(6, 128, 24, 12); g.fillRect(90, 128, 24, 12);
    // corpo
    g.fillStyle = '#f4f6fa'; g.fillRect(28, 56, 64, 74);
    g.strokeStyle = '#b8bec8'; g.lineWidth = 2; g.strokeRect(28, 56, 64, 74);
    g.fillStyle = panel;
    g.fillRect(34, 66, 22, 10); g.fillRect(62, 66, 24, 6); g.fillRect(62, 76, 10, 20);
    g.fillRect(34, 84, 6, 34); g.fillRect(44, 84, 12, 18); g.fillRect(76, 102, 10, 18);
    g.fillStyle = '#9aa0a8'; g.fillRect(50, 130, 20, 12);
    // cupula
    g.fillStyle = dome;
    g.beginPath();
    if (coneDome) { g.moveTo(28, 58); g.lineTo(36, 22); g.lineTo(84, 22); g.lineTo(92, 58); g.closePath(); }
    else g.arc(60, 58, 32, Math.PI, 0);
    g.fill();
    g.strokeStyle = '#8d939b'; g.stroke();
    g.fillStyle = panel; g.fillRect(40, 38, 10, 8); g.fillRect(70, 40, 12, 6); g.fillRect(52, 28, 16, 5);
    // olho
    g.fillStyle = '#111'; g.beginPath(); g.arc(60, 44, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = eye; g.beginPath(); g.arc(58, 42, 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(78, 50, 2.5, 0, Math.PI * 2); g.fill();
  }

  function protocol(g) {
    const gold = g.createLinearGradient(20, 0, 100, 0);
    gold.addColorStop(0, '#9a6b12'); gold.addColorStop(0.45, '#ffd56b'); gold.addColorStop(1, '#a8761a');
    g.fillStyle = gold; g.strokeStyle = '#6b4a0c'; g.lineWidth = 1.5;
    // cabeca
    g.beginPath(); g.ellipse(60, 26, 17, 20, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#6b4a0c'; g.fillRect(52, 36, 16, 3);
    g.fillStyle = '#fff27a'; g.beginPath(); g.arc(53, 24, 4, 0, Math.PI * 2); g.arc(67, 24, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff9a3b'; g.beginPath(); g.arc(53, 24, 1.8, 0, Math.PI * 2); g.arc(67, 24, 1.8, 0, Math.PI * 2); g.fill();
    // pescoco e tronco
    g.fillStyle = '#6d727a'; g.fillRect(54, 44, 12, 8);
    g.fillStyle = gold;
    g.beginPath(); g.moveTo(32, 54); g.lineTo(88, 54); g.lineTo(82, 98); g.lineTo(38, 98); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6d727a'; g.fillRect(46, 70, 28, 14);
    g.fillStyle = '#ff3b3b'; g.fillRect(50, 74, 4, 4); g.fillStyle = '#3bb0ff'; g.fillRect(58, 74, 4, 4); g.fillStyle = '#7dff7d'; g.fillRect(66, 74, 4, 4);
    // bracos
    g.fillStyle = gold;
    g.save(); g.translate(30, 58); g.rotate(0.25); g.fillRect(-6, 0, 11, 44); g.strokeRect(-6, 0, 11, 44); g.restore();
    g.save(); g.translate(90, 58); g.rotate(-0.25); g.fillRect(-5, 0, 11, 44); g.strokeRect(-5, 0, 11, 44); g.restore();
    // quadril e pernas
    g.fillStyle = '#6d727a'; g.fillRect(44, 98, 32, 8);
    g.fillStyle = gold;
    g.fillRect(44, 106, 13, 36); g.strokeRect(44, 106, 13, 36);
    g.fillRect(63, 106, 13, 36); g.strokeRect(63, 106, 13, 36);
  }

  const imgCache = {};
  function draw(id, canvas) {
    canvas.width = 120; canvas.height = 150;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, 120, 150);
    const url = ((window.SPRITES_CONFIG || {}).droids || {})[id];
    const img = imgCache[id];
    if (img && img.ok) { // imagem opcional configurada em sprites-config.js
      const k = Math.min(120 / img.el.width, 150 / img.el.height);
      g.drawImage(img.el, (120 - img.el.width * k) / 2, 150 - img.el.height * k, img.el.width * k, img.el.height * k);
      return;
    }
    if (url && !img) {
      const el = new Image();
      imgCache[id] = { el, ok: false };
      el.onload = () => { if (el.naturalWidth) { imgCache[id].ok = true; draw(id, canvas); } };
      el.src = url;
    }
    if (id === 'c3po') protocol(g);
    else if (id === 'r4') astromech(g, '#c8323a', '#c8323a', '#7fe8ff', true);
    else astromech(g, '#cfd4dc', '#2b5fd8', '#7fe8ff', false);
  }

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ---------- Controlador ----------
  class Buddy {
    constructor(root) {
      this.root = root;
      this.canvas = root.querySelector('canvas');
      this.bubble = root.querySelector('.droid-bubble');
      this.label = root.querySelector('.droid-name');
      this.id = 'r2d2';
      this.busyUntil = 0;
      this.busyPrio = 0;
      this.nextIdle = 0;
      this.hideT = null;
      this.active = false;
      setInterval(() => this._idle(), 1000);
    }

    setDroid(id) {
      this.id = LIST[id] ? id : 'r2d2';
      draw(this.id, this.canvas);
      this.label.textContent = LIST[this.id].name;
      this.root.dataset.droid = this.id;
    }

    show() {
      // Nova partida: descarta a fala anterior (ex.: a de Game Over) para a de inicio aparecer.
      clearTimeout(this.hideT);
      this._close();
      this.busyUntil = 0;
      this.active = true;
      this.root.classList.remove('hidden');
      this.nextIdle = Date.now() + 9000;
    }
    hide() { this.active = false; this.root.classList.add('hidden'); this._close(); }

    // Fala a frase do evento. Eventos mais importantes interrompem os menos importantes.
    say(event) {
      if (!this.active) return;
      const now = Date.now();
      const prio = PRIORITY[event] || 1;
      if (now < this.busyUntil && prio <= this.busyPrio) return;
      const book = window.I18N && window.I18N.lang === 'en' ? LINES_EN : LINES;
      const lines = (book[this.id] || book.r2d2)[event];
      if (!lines) return;
      const text = pick(lines);
      const info = LIST[this.id];
      this.bubble.replaceChildren();
      if (info.beeps) {
        const b = document.createElement('b'); b.textContent = pick(BEEPS);
        const i = document.createElement('i'); i.textContent = `(${text})`;
        this.bubble.append(b, document.createElement('br'), i);
        if (window.GameAudio && window.GameAudio.beep) window.GameAudio.beep(this.id);
      } else {
        this.bubble.textContent = text;
      }
      const ms = Math.min(6000, 2200 + text.length * 45);
      this.busyUntil = now + ms;
      this.busyPrio = prio;
      this.nextIdle = now + ms + 7000 + Math.random() * 6000;
      this.root.classList.add('talking');
      clearTimeout(this.hideT);
      this.hideT = setTimeout(() => this._close(), ms);
    }

    _close() {
      this.root.classList.remove('talking');
      this.busyPrio = 0;
    }

    _idle() {
      if (this.active && Date.now() > this.nextIdle && Date.now() > this.busyUntil) this.say('idle');
    }
  }

  window.Droid = { LIST, draw, Buddy };
})();
