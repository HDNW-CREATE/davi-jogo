// =====================================================================
//  LÓGICA DO JOGO (roda só no servidor, para ninguém trapacear)
//
//  Fases:  lobby -> contagem -> escondendo -> cacando -> fim -> lobby ...
//  O SERVIDOR é quem decide: o tempo, quem é o pegador, quem foi
//  pintado (ele mesmo simula as bolinhas de tinta) e a troca de time.
// =====================================================================
import { construirMapa } from '../public/shared/mapa.js';
import { MundoColisao, distSegmentos } from '../public/shared/colisao.js';

const FASE = {
  LOBBY: 'lobby',
  CONTAGEM: 'contagem',
  ESCONDENDO: 'escondendo',
  CACANDO: 'cacando',
  FIM: 'fim',
};

// Cores dos personagens (a tinta usa outra cor, definida no config)
const CORES = ['#e74c3c', '#3498db', '#2ecc71', '#f1c40f', '#9b59b6', '#e67e22', '#1abc9c',
  '#00cec9', '#a3cb38', '#ff7f50', '#6c5ce7', '#fdcb6e', '#0984e3', '#d63031', '#00b894', '#e84393'];

const TICK = 1 / 30; // o servidor "pensa" 30 vezes por segundo

export class Jogo {
  constructor(io, config) {
    this.io = io;
    this.cfg = config;
    this.mapa = construirMapa();
    this.mundo = new MundoColisao(this.mapa.caixas);
    this.jogadores = new Map(); // id -> jogador
    this.proximoId = 1;
    this.fase = FASE.LOBBY;
    this.faseFim = 0;            // quando a fase atual acaba (ms)
    this.bolinhas = [];
    this.proximaBolinha = 1;
    this.manchas = [];
    this.ultimoPegador = null;
    this.tickNum = 0;
  }

  iniciar() {
    this.io.on('connection', (socket) => this.conectar(socket));
    setInterval(() => this.tick(), TICK * 1000);
  }

  // ---------------- utilidades ----------------
  agora() { return Date.now(); }
  restanteMs() { return Math.max(0, this.faseFim - this.agora()); }
  participantes() { return [...this.jogadores.values()].filter((j) => j.entrou); }
  escondidos() { return this.participantes().filter((j) => j.time === 'escondido'); }
  cacadores() { return this.participantes().filter((j) => j.time === 'pegador' || j.time === 'ajudante'); }

  configCliente() {
    const c = this.cfg;
    return {
      nomeDoJogo: c.nomeDoJogo, subtitulo: c.subtitulo, corDaTinta: c.corDaTinta,
      recargaTiro: c.recargaTiro, velocidadeBolinha: c.velocidadeBolinha, gravidadeBolinha: c.gravidadeBolinha,
      vidaBolinha: c.vidaBolinha, velocidadeJogador: c.velocidadeJogador,
      distanciaNomeInimigo: c.distanciaNomeInimigo, maximoManchas: c.maximoManchas,
      minimoJogadores: c.minimoJogadores,
    };
  }

  lista() {
    return this.participantes().map((j) => ({
      id: j.id, nome: j.nome, cor: j.cor, time: j.time,
      pinturas: j.pinturas, sobrevivencias: j.sobrevivencias, pintado: j.pintado,
    }));
  }
  enviarLista() { this.io.emit('lista', this.lista()); }

  corLivre() {
    const usadas = new Set([...this.jogadores.values()].map((j) => j.cor));
    return CORES.find((c) => !usadas.has(c)) || CORES[Math.floor(Math.random() * CORES.length)];
  }

  // Coloca o jogador num ponto de nascimento e avisa o navegador dele
  teleportar(j, ponto, ry = 0) {
    j.x = ponto[0]; j.y = ponto[1]; j.z = ponto[2]; j.ry = ry;
    j.ultimoMov = this.agora();
    j.socket.emit('teleporte', { x: j.x, y: j.y, z: j.z, ry });
  }
  pontoAleatorio(lista, usados) {
    const livres = lista.filter((p) => !usados.has(p));
    const p = (livres.length ? livres : lista)[Math.floor(Math.random() * (livres.length || lista.length))];
    usados.add(p);
    return p;
  }

  mudarFase(fase, segundos) {
    this.fase = fase;
    this.faseFim = this.agora() + segundos * 1000;
    this.io.emit('fase', { fase, restanteMs: this.restanteMs() });
  }

  // ---------------- conexão ----------------
  conectar(socket) {
    let j = null;

    socket.on('entrar', (dados) => {
      if (j) return;
      if (this.participantes().length >= this.cfg.maximoJogadores) {
        socket.emit('cheio');
        return;
      }
      let nome = String(dados?.nome ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
      if (!nome) nome = 'Jogador' + this.proximoId;
      j = {
        id: this.proximoId++, socket, nome, cor: this.corLivre(),
        time: 'espera', entrou: true, pintado: false,
        x: 0, y: 0, z: 10, ry: 0, anim: 0,
        ultimoMov: this.agora(), ultimoTiro: 0,
        pinturas: 0, pinturasRodada: 0, sobrevivencias: 0,
      };
      this.jogadores.set(j.id, j);
      const p = this.pontoAleatorio(this.mapa.spawns.lobby, new Set());
      j.x = p[0]; j.y = p[1]; j.z = p[2];
      socket.emit('bemvindo', {
        id: j.id, config: this.configCliente(), jogadores: this.lista(),
        fase: this.fase, restanteMs: this.restanteMs(),
        manchas: this.manchas, spawn: { x: j.x, y: j.y, z: j.z, ry: 0 },
      });
      this.enviarLista();
      this.io.emit('aviso', { texto: `${nome} entrou no jogo` });
      console.log(`+ ${nome} entrou (${this.participantes().length} jogadores)`);
    });

    // posição enviada pelo navegador (~15 vezes por segundo)
    socket.on('mov', (d) => {
      if (!j || !Array.isArray(d) || d.length < 5) return;
      const [x, y, z, ry, anim] = d.map(Number);
      if (![x, y, z, ry].every(Number.isFinite)) return;
      // pegador congelado enquanto os outros se escondem
      if (this.fase === FASE.ESCONDENDO && j.time === 'pegador') return;
      const L = this.mapa.limites;
      const agora = this.agora();
      const dt = Math.min(2, (agora - j.ultimoMov) / 1000);
      const dist = Math.hypot(x - j.x, z - j.z);
      const maximo = this.cfg.velocidadeJogador * 1.6 * dt + 1.5;
      if ((dist > maximo && !process.env.SEM_ANTITRAPACA) || x < L.min[0] || x > L.max[0] || z < L.min[2] || z > L.max[2] || y < L.min[1] || y > L.max[1]) {
        // andou rápido demais (ou saiu do mapa): volta para a última posição válida
        socket.emit('corrigir', { x: j.x, y: j.y, z: j.z });
        j.ultimoMov = agora;
        return;
      }
      j.x = x; j.y = y; j.z = z; j.ry = ry; j.anim = anim | 0;
      j.ultimoMov = agora;
    });

    socket.on('atirar', (d) => {
      if (!j) return;
      this.atirar(j, d);
    });

    socket.on('disconnect', () => {
      if (!j) return;
      this.jogadores.delete(j.id);
      this.io.emit('saiu', { id: j.id });
      this.io.emit('aviso', { texto: `${j.nome} saiu do jogo` });
      console.log(`- ${j.nome} saiu (${this.participantes().length} jogadores)`);
      this.enviarLista();
      this.verificarFim();
    });
  }

  // ---------------- tiro de tinta ----------------
  atirar(j, d) {
    if (this.fase !== FASE.CACANDO) return;
    if (j.time !== 'pegador' && j.time !== 'ajudante') return;
    const agora = this.agora();
    if (agora - j.ultimoTiro < this.cfg.recargaTiro * 1000 * 0.85) return;
    if (!d || !Array.isArray(d.d) || !Array.isArray(d.o)) return;
    let [dx, dy, dz] = d.d.map(Number);
    const len = Math.hypot(dx, dy, dz);
    if (!Number.isFinite(len) || len < 0.001) return;
    dx /= len; dy /= len; dz /= len;
    // a origem tem que ser perto de onde o servidor acha que o jogador está
    let o = d.o.map(Number);
    const base = [j.x, j.y + 1.35, j.z];
    if (!o.every(Number.isFinite) || Math.hypot(o[0] - base[0], o[1] - base[1], o[2] - base[2]) > 2) o = base;
    j.ultimoTiro = agora;
    const v = this.cfg.velocidadeBolinha;
    const b = {
      id: this.proximaBolinha++, dono: j.id, seq: d.seq | 0,
      p: o, v: [dx * v, dy * v, dz * v], vida: this.cfg.vidaBolinha,
    };
    this.bolinhas.push(b);
    this.io.emit('tiro', { id: b.id, dono: b.dono, seq: b.seq, o: b.p, v: b.v });
  }

  moverBolinhas() {
    const g = this.cfg.gravidadeBolinha;
    const vivas = [];
    for (const b of this.bolinhas) {
      b.vida -= TICK;
      const p0 = b.p;
      const v = b.v;
      const p1 = [p0[0] + v[0] * TICK, p0[1] + v[1] * TICK - 0.5 * g * TICK * TICK, p0[2] + v[2] * TICK];
      v[1] -= g * TICK;
      const seg = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
      const segLen = Math.hypot(...seg);
      // 1) bateu em algum escondido?
      let alvo = null, melhorS = Infinity;
      for (const e of this.escondidos()) {
        const r = distSegmentos(p0, p1, [e.x, e.y + 0.3, e.z], [e.x, e.y + 1.45, e.z]);
        if (r.d2 < 0.55 * 0.55 && r.s < melhorS) { melhorS = r.s; alvo = e; }
      }
      // 2) bateu na parede/chão?
      const hit = segLen > 0 ? this.mundo.raio(p0[0], p0[1], p0[2], seg[0] / segLen, seg[1] / segLen, seg[2] / segLen, segLen) : null;
      const tParede = hit ? hit.t / segLen : Infinity;
      if (alvo && melhorS <= tParede) {
        this.pintar(alvo, b);
        continue;
      }
      if (hit) {
        const t = hit.t;
        const ponto = [p0[0] + (seg[0] / segLen) * t, p0[1] + (seg[1] / segLen) * t, p0[2] + (seg[2] / segLen) * t];
        const m = { p: ponto.map((n) => Math.round(n * 1000) / 1000), n: hit.n, r: 0.35 + Math.random() * 0.3, giro: Math.random() * Math.PI * 2 };
        this.manchas.push(m);
        if (this.manchas.length > this.cfg.maximoManchas) this.manchas.shift();
        this.io.emit('impacto', { id: b.id, dono: b.dono, seq: b.seq, ...m });
        continue;
      }
      b.p = p1;
      if (b.vida > 0 && p1[1] > -5) vivas.push(b);
    }
    this.bolinhas = vivas;
  }

  // Alguém foi pintado: vira AJUDANTE (pega-ajuda)
  pintar(vitima, bolinha) {
    const atirador = this.jogadores.get(bolinha.dono);
    vitima.time = 'ajudante';
    vitima.pintado = true;
    if (atirador) { atirador.pinturas++; atirador.pinturasRodada++; }
    this.io.emit('pintado', {
      vitima: vitima.id, atirador: bolinha.dono,
      nomeVitima: vitima.nome, nomeAtirador: atirador ? atirador.nome : '?',
      id: bolinha.id, dono: bolinha.dono, seq: bolinha.seq,
      restantes: this.escondidos().length,
    });
    this.enviarLista();
    this.verificarFim();
  }

  // ---------------- rodadas ----------------
  iniciarRodada() {
    const jogadores = this.participantes();
    if (jogadores.length < this.cfg.minimoJogadores) {
      this.mudarFase(FASE.LOBBY, 0);
      return;
    }
    // sorteia o pegador (evitando repetir o da rodada anterior)
    let opcoes = jogadores.filter((j) => j.id !== this.ultimoPegador);
    if (!opcoes.length) opcoes = jogadores;
    const pegador = opcoes[Math.floor(Math.random() * opcoes.length)];
    this.ultimoPegador = pegador.id;

    this.bolinhas = [];
    this.manchas = [];
    this.io.emit('limparManchas');
    const usados = new Set();
    for (const j of jogadores) {
      j.pintado = false;
      j.pinturasRodada = 0;
      if (j === pegador) {
        j.time = 'pegador';
        this.teleportar(j, this.mapa.spawns.pegador[0], 0);
      } else {
        j.time = 'escondido';
        this.teleportar(j, this.pontoAleatorio(this.mapa.spawns.escondidos, usados), Math.PI);
      }
    }
    this.mudarFase(FASE.ESCONDENDO, this.cfg.tempoEsconder);
    this.io.emit('rodada', { pegador: pegador.id, nomePegador: pegador.nome });
    this.enviarLista();
    console.log(`Nova rodada! Pegador: ${pegador.nome}`);
  }

  verificarFim() {
    if (this.fase !== FASE.ESCONDENDO && this.fase !== FASE.CACANDO) {
      if (this.fase === FASE.CONTAGEM && this.participantes().length < this.cfg.minimoJogadores) {
        this.mudarFase(FASE.LOBBY, 0);
      }
      return;
    }
    if (this.escondidos().length === 0) this.terminarRodada('cacadores');
    else if (this.cacadores().length === 0) this.terminarRodada('escondidos');
  }

  terminarRodada(vencedor) {
    const sobreviventes = this.escondidos();
    if (vencedor === 'escondidos') for (const j of sobreviventes) j.sobrevivencias++;
    let destaque = null;
    for (const j of this.participantes()) {
      if (j.pinturasRodada > 0 && (!destaque || j.pinturasRodada > destaque.pinturas)) destaque = { nome: j.nome, pinturas: j.pinturasRodada };
    }
    this.bolinhas = [];
    this.mudarFase(FASE.FIM, this.cfg.tempoFimDeRodada);
    this.io.emit('fimRodada', { vencedor, sobreviventes: sobreviventes.map((j) => j.nome), destaque });
    this.enviarLista();
  }

  voltarAoLobby() {
    const usados = new Set();
    for (const j of this.participantes()) {
      j.time = 'espera';
      j.pintado = false;
      this.teleportar(j, this.pontoAleatorio(this.mapa.spawns.lobby, usados), Math.PI);
    }
    this.mudarFase(FASE.LOBBY, 0);
    this.enviarLista();
  }

  tick() {
    this.tickNum++;
    const n = this.participantes().length;

    // ----- máquina de fases -----
    if (this.fase === FASE.LOBBY) {
      if (n >= this.cfg.minimoJogadores) this.mudarFase(FASE.CONTAGEM, this.cfg.tempoContagem);
    } else if (this.fase === FASE.CONTAGEM) {
      if (n < this.cfg.minimoJogadores) this.mudarFase(FASE.LOBBY, 0);
      else if (this.restanteMs() <= 0) this.iniciarRodada();
    } else if (this.fase === FASE.ESCONDENDO) {
      if (this.restanteMs() <= 0) {
        this.mudarFase(FASE.CACANDO, this.cfg.tempoCacar);
        this.io.emit('liberado');
      }
    } else if (this.fase === FASE.CACANDO) {
      this.moverBolinhas();
      if (this.restanteMs() <= 0) this.terminarRodada('escondidos');
    } else if (this.fase === FASE.FIM) {
      if (this.restanteMs() <= 0) this.voltarAoLobby();
    }

    // ----- envia as posições de todo mundo (15 vezes por segundo) -----
    if (this.tickNum % 2 === 0 && n > 0) {
      const r = (v) => Math.round(v * 100) / 100;
      this.io.volatile.emit('estado', {
        f: this.fase,
        t: this.restanteMs(),
        n: this.escondidos().length,
        j: this.participantes().map((j) => [j.id, r(j.x), r(j.y), r(j.z), r(j.ry), j.anim]),
      });
    }
  }
}
