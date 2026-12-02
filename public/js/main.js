// =====================================================================
//  ARQUIVO PRINCIPAL DO NAVEGADOR
//  Liga tudo: tela inicial, conexão com o servidor, câmera em
//  terceira pessoa, movimento, tiros de tinta e a interface (HUD).
// =====================================================================
import * as THREE from 'three';
import { construirMapa } from '../shared/mapa.js';
import { MundoColisao, JOGADOR } from '../shared/colisao.js';
import { criarMundo3D } from './mundo.js';
import { Personagem } from './personagem.js';
import { Controles } from './controles.js';
import { Bolinhas, Manchas, Som } from './efeitos.js';

const $ = (id) => document.getElementById(id);
const ehToque = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ---------------- 3D ----------------
const canvas = $('tela');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !ehToque, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, ehToque ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 220);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

let mapa = null, mundo = null, bolinhas = null, manchas = null;
const som = new Som();
const controles = new Controles(canvas, ehToque);

// ---------------- estado do jogo ----------------
let socket = null;
let cfg = null;
let meuId = null;
let meuTime = 'espera';
let fase = 'lobby';
let fimDaFase = 0;            // performance.now() em que a fase acaba
let escondidosRestantes = 0;
let jogadoresInfo = [];       // lista vinda do servidor (nome, time, placar...)
const outros = new Map();     // id -> { boneco, alvo:{x,y,z,ry}, anim }
let eu = null;                // { x,y,z, vy, noChao, boneco, ry }
let ultimoEnvio = 0;
let ultimoTiro = 0;
let seqTiro = 0;
let ultimoBip = -1;
let nomeDigitado = '';
let rodando = false;

try { $('apelido').value = localStorage.getItem('apelido') || ''; } catch { /* sem localStorage */ }

// ---------------- tela inicial ----------------
$('entrar').addEventListener('click', entrar);
$('apelido').addEventListener('keydown', (e) => { if (e.key === 'Enter') entrar(); });

function entrar() {
  nomeDigitado = $('apelido').value.trim();
  if (!nomeDigitado) { $('erro').textContent = 'Digite um apelido 🙂'; return; }
  try { localStorage.setItem('apelido', nomeDigitado); } catch { /* ok */ }
  som.ligar();
  if (ehToque) document.documentElement.requestFullscreen?.().catch(() => {});
  $('erro').textContent = 'Conectando...';
  conectar();
}

function conectar() {
  if (socket) { socket.emit('entrar', { nome: nomeDigitado }); return; }
  socket = io({ transports: ['websocket', 'polling'] });
  socket.on('connect', () => socket.emit('entrar', { nome: nomeDigitado }));
  socket.on('disconnect', () => anunciar('Conexão perdida...', 'tentando reconectar', '#ffcc00', 4000));
  socket.on('cheio', () => { $('erro').textContent = 'O jogo está cheio. Tente daqui a pouco!'; });
  socket.on('bemvindo', aoEntrar);
  socket.on('lista', aoReceberLista);
  socket.on('estado', aoReceberEstado);
  socket.on('fase', (d) => definirFase(d.fase, d.restanteMs));
  socket.on('teleporte', (d) => {
    if (!eu) return;
    eu.x = d.x; eu.y = d.y; eu.z = d.z; eu.vy = 0;
    controles.yaw = d.ry; controles.pitch = -0.15;
    camY = null;
  });
  socket.on('corrigir', (d) => { if (eu) { eu.x = d.x; eu.y = d.y; eu.z = d.z; eu.vy = 0; } });
  socket.on('saiu', (d) => removerOutro(d.id));
  socket.on('aviso', (d) => feed(d.texto));
  socket.on('rodada', (d) => {
    manchas?.limpar();
    bolinhas?.limpar();
    if (d.pegador === meuId) anunciar('Você é o PEGADOR! 🎯', 'Espere os outros se esconderem', '#ff4d4d', 3500);
    else anunciar('Se esconda! 🙈', `O pegador é ${d.nomePegador}`, '#7fd3ff', 3500);
  });
  socket.on('liberado', () => {
    som.liberado();
    const cacando = meuTime === 'pegador' || meuTime === 'ajudante';
    anunciar(cacando ? 'VAI! Pinte todo mundo! 🎨' : 'O PEGADOR FOI LIBERADO!', cacando ? '' : 'Fique escondido...', '#ff4d4d', 3000);
  });
  socket.on('tiro', (d) => {
    if (d.dono === meuId) return; // a minha bolinha já foi criada na hora do clique
    bolinhas?.criar('S' + d.id, d.o, d.v);
  });
  socket.on('impacto', (d) => {
    bolinhas?.remover(d.dono === meuId ? 'L' + d.seq : 'S' + d.id);
    manchas?.adicionar(d);
    if (eu && Math.hypot(d.p[0] - eu.x, d.p[2] - eu.z) < 25) som.splat();
  });
  socket.on('limparManchas', () => manchas?.limpar());
  socket.on('pintado', (d) => {
    bolinhas?.remover(d.dono === meuId ? 'L' + d.seq : 'S' + d.id);
    som.pintado();
    if (d.vitima === meuId) anunciar('VOCÊ FOI PINTADO! 🎨', 'Agora você é AJUDANTE: pegue os outros!', cfg.corDaTinta, 3500);
    else if (d.atirador === meuId) anunciar(`Você pintou ${d.nomeVitima}! 🎯`, `Faltam ${d.restantes}`, cfg.corDaTinta, 2500);
    else anunciar(`${d.nomeVitima} foi pintado!`, `por ${d.nomeAtirador} · faltam ${d.restantes}`, cfg.corDaTinta, 2500);
    feed(`🎨 ${d.nomeAtirador} pintou ${d.nomeVitima}`);
  });
  socket.on('fimRodada', (d) => {
    const venceram = d.vencedor === 'cacadores' ? 'CAÇADORES VENCERAM! 🎨' : 'ESCONDIDOS VENCERAM! 🙈';
    let sub = d.vencedor === 'escondidos' && d.sobreviventes.length ? `Sobreviveram: ${d.sobreviventes.join(', ')}` : 'Todo mundo foi pintado!';
    if (d.destaque) sub += ` · Quem mais pintou: ${d.destaque.nome} (${d.destaque.pinturas})`;
    anunciar(venceram, sub, d.vencedor === 'cacadores' ? cfg.corDaTinta : '#7fd3ff', 7000);
    som.vitoria();
    mostrarPlacar(true);
    setTimeout(() => mostrarPlacar(false), 6500);
  });
}

// ---------------- entrou no jogo ----------------
function aoEntrar(d) {
  meuId = d.id;
  cfg = d.config;
  document.title = cfg.nomeDoJogo;
  $('titulo').textContent = cfg.nomeDoJogo;
  if (!mapa) {
    mapa = construirMapa({ titulo: cfg.nomeDoJogo });
    mundo = new MundoColisao(mapa.caixas);
    criarMundo3D(cena, mapa);
    bolinhas = new Bolinhas(cena, mundo, cfg.corDaTinta, cfg.gravidadeBolinha, cfg.vidaBolinha);
    manchas = new Manchas(cena, cfg.corDaTinta, cfg.maximoManchas);
    $('mira').style.borderColor = cfg.corDaTinta;
  }
  // limpa tudo (pode ser uma reconexão)
  for (const id of [...outros.keys()]) removerOutro(id);
  eu?.boneco.destruir();
  manchas.limpar();
  bolinhas.limpar();
  for (const m of d.manchas) manchas.adicionar(m);

  const minhaInfo = d.jogadores.find((j) => j.id === meuId);
  eu = { x: d.spawn.x, y: d.spawn.y, z: d.spawn.z, vy: 0, noChao: false, ry: 0, boneco: new Personagem(minhaInfo.nome, minhaInfo.cor, cfg.corDaTinta) };
  eu.boneco.tag.visible = false;
  cena.add(eu.boneco.grupo);
  controles.yaw = Math.PI; // de frente para a fachada de vidro
  camY = null;

  $('inicio').classList.add('oculto');
  $('hud').classList.remove('oculto');
  if (ehToque) $('toque').classList.remove('oculto');
  else $('dicaMouse').classList.remove('oculto');
  controles.ativo = true;
  aoReceberLista(d.jogadores);
  definirFase(d.fase, d.restanteMs);
  anunciar(`Bem-vindo, ${minhaInfo.nome}!`, 'Explore a escola enquanto espera a rodada', '#ffffff', 3000);
  if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
}

function removerOutro(id) {
  const o = outros.get(id);
  if (!o) return;
  o.boneco.destruir();
  outros.delete(id);
}

function aoReceberLista(lista) {
  if (!cfg) return;
  jogadoresInfo = lista;
  const ids = new Set();
  for (const j of lista) {
    ids.add(j.id);
    if (j.id === meuId) {
      meuTime = j.time;
      eu?.boneco.definirTime(j.time);
      if (eu) eu.boneco.tag.visible = false;
      continue;
    }
    let o = outros.get(j.id);
    if (!o) {
      o = { boneco: new Personagem(j.nome, j.cor, cfg.corDaTinta), alvo: null, anim: 0, time: null, fantasma: null };
      o.boneco.grupo.visible = false; // só aparece quando chegar a posição
      cena.add(o.boneco.grupo);
      outros.set(j.id, o);
    }
    const fantasma = j.time === 'espera' && (fase === 'escondendo' || fase === 'cacando');
    if (o.time !== j.time || o.fantasma !== fantasma) {
      o.boneco.definirTime(j.time, fantasma);
      o.time = j.time; o.fantasma = fantasma;
    }
  }
  for (const id of [...outros.keys()]) if (!ids.has(id)) removerOutro(id);
  atualizarPapel();
  if (!$('placar').classList.contains('oculto')) preencherPlacar();
}

function aoReceberEstado(s) {
  if (!eu) return;
  if (s.f !== fase) definirFase(s.f, s.t);
  fimDaFase = performance.now() + s.t;
  escondidosRestantes = s.n;
  for (const [id, x, y, z, ry, anim] of s.j) {
    if (id === meuId) continue;
    const o = outros.get(id);
    if (!o) continue;
    if (!o.alvo) {
      o.boneco.grupo.position.set(x, y, z);
      o.boneco.grupo.rotation.y = ry;
      o.boneco.grupo.visible = true;
    }
    o.alvo = { x, y, z, ry };
    o.anim = anim;
  }
}

function definirFase(f, restanteMs) {
  const mudou = f !== fase;
  fase = f;
  fimDaFase = performance.now() + (restanteMs || 0);
  const nomes = { lobby: 'LOBBY', contagem: 'PREPARAR', escondendo: 'ESCONDENDO', cacando: 'CAÇANDO', fim: 'FIM' };
  $('fase').textContent = nomes[f] || f;
  $('fase').className = f;
  if (mudou && f === 'lobby') feed('Voltando para o lobby...');
  if (mudou) aoReceberLista(jogadoresInfo); // atualiza "fantasmas"
  atualizarPapel();
}

function atualizarPapel() {
  const textos = {
    espera: fase === 'escondendo' || fase === 'cacando' ? '⏳ Esperando a próxima rodada' : '🏫 No lobby',
    escondido: '🙈 Você é ESCONDIDO',
    pegador: '🎯 Você é o PEGADOR',
    ajudante: '🎨 Você é AJUDANTE',
  };
  $('papel').textContent = textos[meuTime] || '';
  const cacando = meuTime === 'pegador' || meuTime === 'ajudante';
  $('mira').classList.toggle('oculto', !cacando);
  $('btnAtirar').classList.toggle('desligado', !cacando);
}

// ---------------- avisos e placar ----------------
let timerAnuncio = null;
function anunciar(texto, sub = '', cor = '#ffffff', ms = 2500) {
  $('anuncioTexto').textContent = texto;
  $('anuncioTexto').style.color = cor;
  $('anuncioSub').textContent = sub;
  $('anuncio').classList.add('mostrar');
  clearTimeout(timerAnuncio);
  timerAnuncio = setTimeout(() => $('anuncio').classList.remove('mostrar'), ms);
}

function feed(texto) {
  const d = document.createElement('div');
  d.textContent = texto;
  $('feed').prepend(d);
  while ($('feed').children.length > 5) $('feed').lastChild.remove();
  setTimeout(() => d.remove(), 6000);
}

function preencherPlacar() {
  const ordenados = [...jogadoresInfo].sort((a, b) => b.pinturas - a.pinturas || b.sobrevivencias - a.sobrevivencias);
  const icone = { pegador: '🎯', ajudante: '🎨', escondido: '🙈', espera: '' };
  $('placarCorpo').innerHTML = '';
  for (const j of ordenados) {
    const tr = document.createElement('tr');
    if (j.id === meuId) tr.className = 'eu';
    const td1 = document.createElement('td');
    const bola = document.createElement('span');
    bola.className = 'bolinhaCor';
    bola.style.background = j.time === 'ajudante' ? cfg.corDaTinta : j.cor;
    td1.append(bola, document.createTextNode(`${j.nome} ${icone[j.time] || ''}`));
    const td2 = document.createElement('td'); td2.textContent = j.pinturas;
    const td3 = document.createElement('td'); td3.textContent = j.sobrevivencias;
    tr.append(td1, td2, td3);
    $('placarCorpo').append(tr);
  }
}
function mostrarPlacar(sim) {
  if (sim) preencherPlacar();
  $('placar').classList.toggle('oculto', !sim);
}
controles.aoPlacar = mostrarPlacar;
$('btnPlacar').addEventListener('click', () => mostrarPlacar($('placar').classList.contains('oculto')));
$('placar').addEventListener('click', () => mostrarPlacar(false));
document.addEventListener('pointerlockchange', () => {
  $('dicaMouse').classList.toggle('oculto', ehToque || document.pointerLockElement === canvas);
});

// ---------------- tiro ----------------
const _dir = new THREE.Vector3();
function tentarAtirar(agora) {
  const cacando = meuTime === 'pegador' || meuTime === 'ajudante';
  if (!cacando || fase !== 'cacando') return;
  if (agora - ultimoTiro < cfg.recargaTiro * 1000) return;
  ultimoTiro = agora;
  // mira: o que está no centro da tela
  camera.getWorldDirection(_dir);
  const cp = camera.position;
  const hit = mundo.raio(cp.x, cp.y, cp.z, _dir.x, _dir.y, _dir.z, 80);
  const dist = hit ? hit.t : 80;
  const alvo = [cp.x + _dir.x * dist, cp.y + _dir.y * dist, cp.z + _dir.z * dist];
  const sy = Math.sin(controles.yaw), cy = Math.cos(controles.yaw);
  const o = [eu.x + cy * 0.3 - sy * 0.45, eu.y + 1.3, eu.z - sy * 0.3 - cy * 0.45];
  let d = [alvo[0] - o[0], alvo[1] - o[1], alvo[2] - o[2]];
  let len = Math.hypot(...d);
  if (len < 1.5) { d = [_dir.x, _dir.y, _dir.z]; len = 1; }
  d = d.map((n) => n / len);
  seqTiro++;
  socket.emit('atirar', { o, d, seq: seqTiro });
  const v = cfg.velocidadeBolinha;
  bolinhas.criar('L' + seqTiro, o, [d[0] * v, d[1] * v, d[2] * v]);
  som.tiro();
}

// ---------------- câmera em terceira pessoa ----------------
let camY = null;
const _f = new THREE.Vector3();
function atualizarCamera(dt) {
  const yaw = controles.yaw, pitch = controles.pitch;
  // suaviza a altura (para a câmera não "pular" nos degraus)
  const alvoY = eu.y + 1.55;
  camY = camY === null ? alvoY : camY + (alvoY - camY) * (1 - Math.exp(-dt * 14));
  const px = eu.x, py = camY, pz = eu.z;
  _f.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const distCam = 3.4;
  let dx = -_f.x * distCam + rx * 0.55, dy = -_f.y * distCam + 0.25, dz = -_f.z * distCam + rz * 0.55;
  const len = Math.hypot(dx, dy, dz);
  dx /= len; dy /= len; dz /= len;
  // não deixa a câmera atravessar paredes
  const hit = mundo.raio(px, py, pz, dx, dy, dz, len + 0.3);
  const d = hit ? Math.max(0.25, hit.t - 0.3) : len;
  camera.position.set(px + dx * d, py + dy * d, pz + dz * d);
  camera.lookAt(camera.position.x + _f.x, camera.position.y + _f.y, camera.position.z + _f.z);
  // se a câmera ficou colada no boneco, esconde ele
  eu.boneco.corpo.visible = d > 0.9;
}

// ---------------- descobre em qual lugar da escola você está ----------------
let ultimoLugar = '';
function nomeDoLugar() {
  let melhor = null, menor = Infinity;
  for (const z of mapa.zonas) {
    if (eu.x < z.min[0] || eu.x > z.max[0] || eu.y < z.min[1] || eu.y > z.max[1] || eu.z < z.min[2] || eu.z > z.max[2]) continue;
    const vol = (z.max[0] - z.min[0]) * (z.max[2] - z.min[2]);
    if (vol < menor) { menor = vol; melhor = z.nome; }
  }
  return melhor || '';
}

// ---------------- LOOP PRINCIPAL ----------------
let antes = performance.now();
let contadorLugar = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(0.05, (agora - antes) / 1000);
  antes = agora;
  if (!eu || !mundo) { renderer.render(cena, camera); return; }

  // ----- meu movimento -----
  const congelado = fase === 'escondendo' && meuTime === 'pegador';
  let mx = 0, mz = 0;
  if (!congelado) {
    const yaw = controles.yaw;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    mx = fx * controles.frente + rx * controles.lado;
    mz = fz * controles.frente + rz * controles.lado;
    const m = Math.hypot(mx, mz);
    if (m > 1) { mx /= m; mz /= m; }
    if (controles.querPular && eu.noChao) { eu.vy = 6.0; eu.noChao = false; }
  }
  controles.querPular = false;
  const vel = cfg.velocidadeJogador;
  mundo.moverJogador(eu, mx * vel * dt, mz * vel * dt, dt, JOGADOR);
  if (eu.y < -15) { // caiu para fora do mapa
    const p = mapa.spawns.lobby[0];
    eu.x = p[0]; eu.y = p[1]; eu.z = p[2]; eu.vy = 0;
  }
  const andando = Math.hypot(mx, mz) > 0.1;
  const cacando = meuTime === 'pegador' || meuTime === 'ajudante';
  if (cacando) eu.ry = controles.yaw;
  else if (andando) {
    const alvo = Math.atan2(-mx, -mz);
    let diff = alvo - eu.ry;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    eu.ry += diff * Math.min(1, dt * 12);
  }
  eu.boneco.grupo.position.set(eu.x, eu.y, eu.z);
  eu.boneco.grupo.rotation.y = eu.ry;
  eu.boneco.animar(dt, andando, !eu.noChao);

  if (controles.atirando) tentarAtirar(agora);

  // envia minha posição ~15x por segundo
  if (agora - ultimoEnvio > 66 && socket?.connected) {
    ultimoEnvio = agora;
    const r = (v) => Math.round(v * 100) / 100;
    socket.emit('mov', [r(eu.x), r(eu.y), r(eu.z), r(eu.ry), eu.noChao ? (andando ? 1 : 0) : 2]);
  }

  // ----- outros jogadores (movimento suave) -----
  const k = 1 - Math.exp(-dt * 14);
  const euCaco = cacando;
  for (const o of outros.values()) {
    if (!o.alvo) continue;
    const g = o.boneco.grupo;
    g.position.x += (o.alvo.x - g.position.x) * k;
    g.position.y += (o.alvo.y - g.position.y) * k;
    g.position.z += (o.alvo.z - g.position.z) * k;
    let diff = o.alvo.ry - g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    g.rotation.y += diff * k;
    o.boneco.animar(dt, o.anim === 1, o.anim === 2);
    // apelido do outro time só aparece de perto (para não entregar o esconderijo)
    const eleCaca = o.time === 'pegador' || o.time === 'ajudante';
    const inimigo = (fase === 'escondendo' || fase === 'cacando') && o.time !== 'espera' && meuTime !== 'espera' && eleCaca !== euCaco;
    const dist = Math.hypot(g.position.x - eu.x, g.position.z - eu.z);
    o.boneco.tag.visible = !inimigo || dist < cfg.distanciaNomeInimigo;
  }

  bolinhas.atualizar(dt);
  atualizarCamera(dt);

  // ----- HUD -----
  const resta = Math.max(0, fimDaFase - agora);
  const seg = Math.ceil(resta / 1000);
  const mmss = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
  const total = jogadoresInfo.length;
  if (fase === 'lobby') {
    $('tempo').textContent = '';
    $('restantes').textContent = `Esperando jogadores (${total}/${cfg.minimoJogadores})`;
  } else if (fase === 'contagem') {
    $('tempo').textContent = mmss;
    $('restantes').textContent = `A rodada vai começar! (${total} jogadores)`;
    if (seg <= 3 && seg !== ultimoBip) { ultimoBip = seg; som.bip(); }
  } else if (fase === 'escondendo' || fase === 'cacando') {
    $('tempo').textContent = mmss;
    $('restantes').textContent = `🙈 ${escondidosRestantes} escondido${escondidosRestantes === 1 ? '' : 's'}`;
    if (fase === 'escondendo' && seg <= 3 && seg !== ultimoBip) { ultimoBip = seg; som.bip(); }
  } else {
    $('tempo').textContent = '';
    $('restantes').textContent = 'Fim da rodada';
  }
  if (seg > 3) ultimoBip = -1;
  $('vendado').classList.toggle('oculto', !congelado);
  if (congelado) $('vendadoTempo').textContent = mmss;
  if (cacando) {
    const carga = Math.min(1, (agora - ultimoTiro) / (cfg.recargaTiro * 1000));
    $('miraRecarga').style.borderColor = carga < 1 ? 'rgba(255,255,255,0.35)' : 'transparent';
  }
  if (++contadorLugar % 15 === 0) {
    const l = nomeDoLugar();
    if (l !== ultimoLugar) { ultimoLugar = l; $('lugar').textContent = l ? '📍 ' + l : ''; }
  }

  renderer.render(cena, camera);
}

// tela de fundo enquanto ninguém entrou: só um céu bonito
cena.background = new THREE.Color(0x0b2a17);
renderer.render(cena, camera);

// Modo de teste: abra com ?debug no fim do endereço para mexer pelo console
if (location.search.includes('debug')) window.__jogo = { get eu() { return eu; }, controles, camera };
