# Deploy Wars: A Ameaça do Bug

![Deploy Wars](docs/banner.png)

Jogo de nave 2D no navegador, no estilo Space Invaders / Sonic Wings, com tema Star Wars, feito para o desafio **START() WARS — Missão Deploy** (Time ACMS, dupla08). Frontend em JavaScript puro com PixiJS (WebGL) e backend Node.js + Express com placar em SQLite. Construído em cerca de **2h30** orquestrando IA (Kiro), e vencedor do torneio.

**Jogar:** https://deploy-wars.vercel.app/

> 🇺🇸 English version below.

## Funcionalidades

- **Tela inicial:** apelido (obrigatório, 3 a 12 caracteres), escolha de personagem (41), nave (5) e droide (3), além do Top 10 e das instruções.
- **Partida:** a nave anda pela tela toda (setas, `W A S D` ou mouse, com o cursor escondido sobre o jogo; no celular, arrastando o dedo em qualquer ponto da tela, e a nave atira sozinha enquanto o dedo encosta) e atira com Espaço ou clique. Os inimigos entram por todas as bordas, voam reto, em zigue-zague ou perseguindo a nave, e atiram na sua direção. Há asteroides.
- **Modos:** **Campanha** tem 5 chefes, um a cada 3 ondas (ondas 3, 6, 9, 12 e 15). Depois do 5º, o jogo vira modo infinito: só ondas cada vez maiores, para acumular pontos. **Boss Rush** é só chefes, um mais forte que o outro, cada um com cor e padrão de ataque próprios (leque mirado, anel, espiral; a partir do 4º, dois padrões juntos).
- **Progressão:** cada chefe vencido melhora o tiro padrão para sempre (1 → 2 → 3 ... até 6 tiros paralelos, mostrado em "TIRO" no painel) e devolve 1 ♥. Também ganha 1 ♥ a cada 1000 pontos. Começa com 4 vidas, máximo 6.
- **Dificuldade crescente:** cada onda traz 8 inimigos a mais (22, 30, 38...). Eles entram em esquadrões maiores, ficam mais rápidos e atiram mais.
- **Power-ups:** diagonais (tiro em 5 direções), laser (feixe até o topo da tela), lança-chamas (chicote de fogo), flechas teleguiadas (flechas rosa que perseguem o alvo mais próximo) e bomba nuclear (destrói tudo na tela).
- **Painel lateral:** rosto do personagem (recortado automaticamente da pose de frente) que reage ao jogo: respira parado, inclina ao mover, treme com flash vermelho e 💥 no dano, pula com brilho dourado e ⭐ a cada 100 pontos e ao passar de onda. Mostra também score, vidas, onda e controles de som.
- **Droide companheiro:** R2-D2, R4-P17 ou C-3PO no canto inferior da tela, comentando a partida com frases de Star Wars.
- **Idiomas:** português e inglês. O botão no canto da tela inicial troca o idioma, e a escolha fica salva (o padrão segue o idioma do navegador). Telas, mensagens, textos do jogo e falas dos droides estão traduzidos.
- **Pausa:** P ou Esc (ou o botão ⏸ no painel, para o celular) congela o jogo e abre a tela de pausa com Continuar, Reiniciar partida e Menu. Sair pelo Menu encerra a partida e salva o score. O jogo também pausa sozinho ao trocar de aba ou minimizar.
- **Game Over:** mostra o score e tem o botão **Jogar de novo** em destaque (ou Enter / R no teclado), que reinicia na hora com o mesmo piloto, personagem, nave e droide, sem voltar ao menu.
- **Placar:** o score é salvo no servidor a cada onda concluída e ao morrer. O Top 10 mostra o melhor score de cada apelido.

Pontos: caça básico 10, zigue-zague 20, perseguidor 30, asteroide 5, chefe 200, onda concluída +50.

## Tecnologias

PixiJS 7.4 (WebGL) · HTML, CSS e JavaScript puro · Web Audio API · Node.js 22 · Express 4 · SQLite (`node:sqlite`) · `node:test` · systemd · Caddy

| Camada | Tecnologia | Para quê |
|---|---|---|
| Gráficos | **PixiJS 7.4** (WebGL) | Renderização do jogo: naves, inimigos, partículas, laser, chamas e explosões |
| Frontend | HTML, CSS e JavaScript puro (sem framework e sem build) | Telas, painel, escolha de personagem, nave e droide, placar |
| Áudio | **Web Audio API** | Efeitos e trilha sintetizados quando não há arquivo de áudio; bipes dos droides |
| Backend | **Node.js 22** + **Express 4.22** | Serve o frontend e a API do placar |
| Banco | **SQLite** via `node:sqlite` (nativo do Node, sem compilação) em modo WAL | Persistência das partidas em disco |
| Testes | `node:test` (nativo do Node) | 10 testes de API: validações, várias partidas do mesmo apelido, Top 10, persistência, rate limit |
| Imagens | PowerShell + System.Drawing (`tools/build-characters.ps1`) | Recorte das 4 poses de cada personagem a partir de `Sprite Personagens/` |
| Servidor | Ubuntu 24.04, `systemd --user`, Caddy (HTTPS, fornecido pelo evento) | Hospedagem, reinício automático e certificado |

Dependências de produção: apenas `express` e `pixi.js`. O PixiJS vem do npm e é servido pelo próprio Express em `./vendor/pixi.min.js`, sem CDN.

## Como rodar

Requisitos: Node.js 22.13 ou mais novo.

```bash
npm install
npm start          # http://localhost:3000/
npm test           # 10 testes
```

O banco local fica em `data/scores.db`.

## Configuração

Todas as variáveis são opcionais. Há um modelo em `.env.example`:

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `3000` | Porta HTTP |
| `HOST` | `0.0.0.0` | Interface de escuta |
| `BASE_PATH` | `/` | Prefixo da aplicação (ex.: `/dupla08/` atrás de um Nginx) |
| `DATA_DIR` | `./data` | Pasta do banco SQLite |
| `DB_PATH` | `<DATA_DIR>/scores.db` | Caminho completo do banco (tem prioridade sobre `DATA_DIR`) |

O servidor não carrega o `.env` sozinho. Para usá-lo: `node --env-file=.env server/index.js`.

## Arquitetura

```
navegador ──HTTPS──> Caddy (evento) ──HTTP──> Node/Express :3008 ──> SQLite ~/data/scores.db
                                               ├── /            arquivos de public/
                                               ├── /vendor/     PixiJS do node_modules
                                               └── /api/...     placar
```

```
server/
  index.js        sobe o servidor (PORT, HOST)
  app.js          rotas, validação, rate limit, sessão de partida
  db.js           abre o SQLite (WAL) e cria/migra as tabelas
  rateLimit.js    limite de requisições por IP
public/
  index.html, style.css
  js/game.js      motor do jogo em PixiJS (ondas, inimigos, chefe, power-ups)
  js/main.js      telas, avatar reativo, escolhas, placar, controles
  js/droid.js     droide companheiro (desenho e frases)
  js/audio.js     áudio: arquivos ou síntese Web Audio
  js/i18n.js      textos em português e inglês
  assets/sprites/sprites-config.js   caminhos dos sprites (todos opcionais)
  assets/audio/audio-config.js       caminhos dos áudios (todos opcionais)
  assets/characters/                 poses dos 41 personagens + characters.json
test/scores.test.js
tools/build-characters.ps1           gera assets/characters a partir de Sprite Personagens/
start.sh                             comando de início usado no servidor
deploy/                              exemplos de systemd, PM2 e Nginx para outra EC2
```

### API do placar

| Método | Rota | Corpo | Resposta |
|---|---|---|---|
| POST | `/api/session` | `{nickname}` | `201 {token, nickname}`: inicia a partida |
| POST | `/api/scores` | `{token, score, final?}` | `201`: grava o score da partida |
| GET | `/api/scores` | — | Top 10 `[{rank, nickname, score}]` |
| GET | `/api/health` | — | `{ok: true}` |

- Cada partida é uma linha na tabela `scores`. Os checkpoints de onda atualizam a mesma linha, e `final: true` encerra a sessão. Várias partidas do mesmo apelido ficam guardadas.
- O Top 10 usa o melhor score de cada apelido, sem diferenciar maiúsculas.
- Validações: apelido após `trim()` com 3 a 12 caracteres (letras, números, espaço, `_ - .`), score inteiro e não negativo, token aleatório de uso único que expira em 2 h, e score limitado pelo tempo da partida (200 pontos/s + 100).
- Respostas: `400` (JSON ou tipos inválidos), `422` (valores inválidos), `429` (rate limit, com `Retry-After`).

## Decisões

- **Sem framework e sem build no frontend:** os arquivos de `public/` são servidos como estão, o que simplifica o deploy (copiar a pasta e reiniciar).
- **SQLite nativo (`node:sqlite`) em vez de um banco separado:** o Node 22 já vinha instalado na máquina do evento, e assim não há serviço extra nem módulo nativo para compilar.
- **Assets opcionais:** se um sprite ou áudio não existir, o jogo desenha a forma em vetor ou sintetiza o som com a Web Audio API, então ele roda sem nenhum asset.
- **Score amarrado a uma sessão:** o servidor só aceita score de um token válido e coerente com o tempo de jogo, para dificultar fraude pelo navegador.

## Deploy

O evento entrega para cada dupla uma máquina compartilhada (Ubuntu 24.04, sem sudo), uma porta (3008) e um endereço HTTPS. O Caddy do evento recebe o tráfego em `https://deploy-wars.vercel.app/` e repassa para `127.0.0.1:3008`. As regras são responder HTTP na porta, voltar sozinho após reboot e guardar os dados em disco.

Escolhemos o **jeito "sem Docker"** do guia do evento, porque o Node 22 já vem instalado e o SQLite nativo dispensa banco separado:

1. **Acesso SSH:** a chave da dupla ficou em `~/.ssh/startwars-dupla08`, com o atalho `startwars` no `~/.ssh/config`:
   ```
   Host startwars
     HostName <IP-DA-VM>
     User dupla08
     IdentityFile ~/.ssh/startwars-dupla08
   ```
2. **Ajustes no código para o ambiente:** o servidor escuta em `HOST`/`PORT` e grava o banco em `DATA_DIR`. Essas são as variáveis que o serviço da máquina fornece (`PORT=3008`, `HOST=127.0.0.1`, `DATA_DIR=~/data`). A aplicação responde na raiz `/`, sem prefixo.
3. **Comando de início:** `start.sh` roda o Node em primeiro plano com `exec`:
   ```bash
   #!/usr/bin/env bash
   set -e
   cd "$(dirname "$0")"
   export NODE_ENV=production
   exec node server/index.js
   ```
4. **Envio e instalação** (rodado do notebook a cada publicação):
   ```bash
   npm test
   tar -czf sw08.tgz --exclude=node_modules --exclude="*.db*" package.json package-lock.json start.sh server public deploy README.md
   scp sw08.tgz startwars:/tmp/startwars-dupla08.tgz
   ssh startwars "cd ~/app && tar -xzf /tmp/startwars-dupla08.tgz && rm /tmp/startwars-dupla08.tgz \
     && sed -i 's/\r$//' start.sh && chmod +x start.sh \
     && npm ci --omit=dev && systemctl --user restart app"
   ```
   O código vai para `~/app` e as dependências são instaladas no próprio servidor (`npm ci`). O banco em `~/data` nunca é tocado pelo deploy.
5. **Processo sempre no ar:** o serviço `app` do `systemd --user` já existe na máquina. Ele executa `~/app/start.sh` com `Restart=always` e está habilitado no boot (`enabled`), então a aplicação volta sozinha depois de um reboot ou de uma queda.
6. **Verificação:** depois de cada publicação conferimos `systemctl --user is-active app`, `curl http://127.0.0.1:3008/` e o endereço público (página, scripts, personagens e `/api/scores` com 200). Também gravamos e listamos um score pelo endereço público e simulamos o reinício com `systemctl --user restart app`, confirmando que o score continuava lá.

Comandos úteis no servidor:

```bash
ssh startwars "systemctl --user status app"          # estado
ssh startwars "journalctl --user -u app -f"          # logs
ssh startwars "systemctl --user restart app"         # reiniciar / simular reboot
```

Consultar ou limpar o placar (`~/data/scores.db`):

```bash
ssh startwars "cd ~/app && node -e \"const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.env.HOME+'/data/scores.db');console.log(d.prepare('SELECT nickname, MAX(score) s FROM scores GROUP BY lower(nickname) ORDER BY s DESC LIMIT 10').all())\""
ssh startwars "cd ~/app && node -e \"const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.env.HOME+'/data/scores.db');d.exec('DELETE FROM scores; DELETE FROM sessions;')\""
```

> `tools/deploy.ps1` automatiza os passos 4 e 6, mas o antivírus corporativo acusou o script como suspeito por causa do `-ExecutionPolicy Bypass` com `scp`/`ssh`. Por isso, as publicações foram feitas com os comandos acima.

### Outra EC2 com Nginx (alternativa)

A pasta `deploy/` traz `start-wars.service` (systemd), `ecosystem.config.js` (PM2) e `nginx-dupla08.conf` (proxy em `/dupla08/`). Nesse cenário, rode o Node com `BASE_PATH=/dupla08/`: os caminhos do frontend são relativos (`./assets`, `./api`) e funcionam com prefixo.

## Personalizar

- **Regras do jogo:** `CAMPAIGN_BOSSES`, `BOSS_EVERY`, `MAX_SHOT_LEVEL`, `MAX_LIVES` e `HEAL_EVERY` ficam no início de `public/js/game.js`.
- **Dificuldade:** `waveConfig()` no início de `public/js/game.js`.
- **Power-ups:** `WEAPONS` (duração, cor, chance) no início de `public/js/game.js`.
- **Textos e idiomas:** `public/js/i18n.js`. **Frases dos droides:** `LINES` em `public/js/droid.js`.
- **Sprites e áudios:** edite `public/assets/sprites/sprites-config.js` e `public/assets/audio/audio-config.js`, ou substitua os arquivos mantendo os nomes. Se um arquivo não existir, o jogo desenha a forma em vetor ou sintetiza o som.
  - Sprites: `ships.*` (a nave azul usa `player.png`), `powerup`, `powerupLaser`, `powerupFlame`, `powerupNuke`, `enemy1..3`, `boss`, `asteroid`, `droids.*`, `avatarNormal/Damage/Yeah` (usados quando não há personagem).
  - Áudio: `playerShoot`, `asteroidExplode`, `playerDamage`, `milestone100` (WAV) e `bgm` (MP3 de reserva).
- **Efeitos de ataque:** ficam em `public/assets/audio/sfx/`, copiados da pasta `atack sounds/`. O tiro padrão é o blaster de Star Wars (`blaster.mp3`). Diagonais usam outro blaster (`blaster-spread.mp3`). O laser toca um canhão contínuo (`laser-beam-loop.mp3`) e o lança-chamas, o zumbido de sabre de luz (`flame-loop.mp3`), os dois só enquanto o tiro está pressionado. A bomba tem explosão própria (`nuke.mp3`). Cada power-up tem som ao ser coletado (`pickup*.mp3`), e a onda concluída também (`wave-clear.mp3`). Os caminhos ficam no `audio-config.js`.
- **Soundtrack:** as músicas ficam em `public/assets/audio/soundtrack/`, copiadas da pasta `soundtrack/` do projeto. `bgmPlaylist` no `audio-config.js` lista as faixas tocadas em sequência na partida (Star Wars Main Theme e The Force Theme, que repetem). `bgmBoss` é a faixa das ondas de chefe (The Imperial March), em loop até o chefe cair. Para trocar ou adicionar músicas, coloque o MP3 nessa pasta e edite as duas listas. O botão "Trilha" e o volume no painel controlam a música.
- **Personagens:** coloque `Nome - Papel.png` (4 poses lado a lado: andando, pulando, de lado, de frente; fundo transparente) em `Sprite Personagens/` e rode `tools/build-characters.ps1`.
- **Fonte do título:** o logo usa a fonte "Star Jedi" se existir o arquivo `public/assets/fonts/starjedi.woff2` (ou `.ttf`), ou se ela estiver instalada no computador. A fonte não vem no projeto por causa da licença, então confira antes de publicar. Sem ela, o título usa Arial Black/Impact no mesmo estilo amarelo e preto.

## Segurança

Não há segredos no código. A API valida e sanitiza toda entrada, limita requisições por IP e só aceita scores de uma sessão válida e coerentes com o tempo de jogo. Como o jogo roda no navegador, isso reduz fraude, mas não a elimina.

---

## 🇺🇸 English

**Deploy Wars: The Bug Menace** is a Star Wars-themed 2D browser shooter (Space Invaders / Sonic Wings style) built for the START() WARS deploy challenge. It has a Campaign mode with 5 bosses that turns into endless waves, a Boss Rush mode, permanent shot upgrades, five power-ups, 41 playable characters with a reactive avatar, a commentating droid, Portuguese/English UI, pause and instant restart, and a server-side Top 10. The frontend is plain JavaScript with PixiJS (WebGL) and the Web Audio API, with no framework and no build step. The backend is Node.js 22 + Express with SQLite through the built-in `node:sqlite`, a session-token scoreboard API with validation and per-IP rate limiting, and 10 API tests on `node:test`. It is deployed on Ubuntu with `systemd --user` behind Caddy.

**Play:** https://deploy-wars.vercel.app/

**Run locally (Node.js 22.13+):**

```bash
npm install
npm start          # http://localhost:3000/
npm test
```

Optional environment variables: `PORT`, `HOST`, `BASE_PATH`, `DATA_DIR`, `DB_PATH` (see `.env.example`; load it with `node --env-file=.env server/index.js`).
