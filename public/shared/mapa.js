// =====================================================================
//  MAPA DA ESCOLA (usado pelo SERVIDOR e pelo NAVEGADOR)
//
//  Tudo é feito de CAIXAS (paredes, chão, mesas, cadeiras...).
//  Unidade: 1 = 1 metro.  Eixos:  X = leste(+)/oeste(-)
//                                 Z = sul/frente(+)/norte/fundo(-)
//                                 Y = altura
//
//  TÉRREO  (y = 0): Praça da frente, HALL DE ENTRADA (pé-direito duplo,
//                   igual ao vídeo da entrada), AUDITÓRIO e a ESCADA.
//  2º ANDAR (y = 4): Mezanino em volta do vão do hall, banheiros,
//                   corredor das salas e laboratórios (fotos 1 a 4),
//                   corredor da biblioteca, corredor das janelas,
//                   sala de apoio e os dois terraços.
//
//  Para mudar uma sala de lugar, procure o nome dela aqui embaixo.
// =====================================================================

// ---------- Cores tiradas das fotos ----------
export const COR = {
  parede: 0xf1f1ee,      // parte de cima das paredes (branco)
  barra: 0xcfcbc3,       // faixa de baixo das paredes (cinza-bege)
  granilite: 0x8f8a83,   // piso dos corredores (granilite cinza)
  pisoClaro: 0xe7e4dd,   // piso do hall (porcelanato claro)
  pisoWC: 0xdedede,
  forro: 0xf7f7f5,       // forro de placas
  luz: 0xffffff,
  tatil: 0xf2c200,       // piso tátil amarelo
  madeira: 0xb8692b,     // portas
  batente: 0x9c5626,
  vidro: 0xa9d8ff,
  aluminio: 0x9aa0a6,
  coluna: 0xa8b0bb,      // colunas cinza-azuladas do hall
  azul: 0x1f4fd1,        // cadeiras azuis
  branco: 0xf4f4f4,
  tampo: 0xe2d8c3,       // tampo das carteiras
  tampoEscuro: 0x6e4a33,
  estrutura: 0xd7d9dc,
  verde: 0x2e9e4f,       // placas verdes
  vermelho: 0xc0392b,    // extintores / hidrantes
  preto: 0x26272b,
  bege: 0xc9b48f,
  concreto: 0xc9a77f,    // piso dos terraços
  muro: 0xd9d6cf,
  grama: 0x79b04a,
  calcada: 0xc4c0b8,
  carpete: 0x3e4766,
  poltrona: 0x8e1b2a,
  cortina: 0x7d1424,
  armario: 0x9aa3ad,
  armarioMadeira: 0xcdb88f,
  monitor: 0x1b1c20,
  granito: 0x6f747a,
};

// Gerador de números "aleatórios" sempre igual (servidor e navegador
// precisam montar o MESMO mapa)
function aleatorio(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function construirMapa(opcoes = {}) {
  const titulo = (opcoes.titulo || 'ESCOLA').toUpperCase();
  const caixas = [];   // {min, max, cor, solido, mat}
  const placas = [];   // placas com texto
  const arvores = [];  // árvores e arbustos
  const zonas = [];    // nomes dos lugares (aparece no canto da tela)
  const rnd = aleatorio(20240607);

  const N2 = 4;      // altura do piso do 2º andar
  const T2 = 7.2;    // altura do forro do 2º andar

  // ------------------------------------------------------------------
  //  Ferramentas básicas
  // ------------------------------------------------------------------
  function cx(x1, y1, z1, x2, y2, z2, cor, op = {}) {
    caixas.push({
      min: [Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2)],
      max: [Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2)],
      cor,
      solido: op.solido !== false,
      mat: op.mat || 'lambert', // lambert | basico (brilha) | vidro | invisivel
    });
  }
  const vis = (x1, y1, z1, x2, y2, z2, cor, mat) => cx(x1, y1, z1, x2, y2, z2, cor, { solido: false, mat });
  const bloqueio = (x1, y1, z1, x2, y2, z2) => cx(x1, y1, z1, x2, y2, z2, 0, { mat: 'invisivel' });
  const piso = (x1, z1, x2, z2, y, cor) => cx(x1, y - 0.3, z1, x2, y, z2, cor);
  const forro = (x1, z1, x2, z2, y) => cx(x1, y, z1, x2, y + 0.25, z2, COR.forro);
  const zona = (nome, x1, y1, z1, x2, y2, z2) =>
    zonas.push({ nome, min: [Math.min(x1, x2), y1, Math.min(z1, z2)], max: [Math.max(x1, x2), y2, Math.max(z1, z2)] });

  // Luminárias no forro
  function luzes(x1, z1, x2, z2, y, passo = 4, alongadaX = false) {
    for (let x = x1 + passo / 2; x < x2; x += passo) {
      for (let z = z1 + passo / 2; z < z2; z += passo) {
        if (alongadaX) vis(x - 0.6, y - 0.04, z - 0.15, x + 0.6, y, z + 0.15, COR.luz, 'basico');
        else vis(x - 0.15, y - 0.04, z - 0.6, x + 0.15, y, z + 0.6, COR.luz, 'basico');
      }
    }
  }

  // Piso tátil amarelo (só enfeite, não atrapalha andar)
  function tatil(x1, z1, x2, z2, y, nivel = 0) {
    vis(x1, y, z1, x2, y + 0.012 + nivel * 0.004, z2, COR.tatil);
  }

  // Placa com texto. normal 'z' = placa de frente para o eixo Z.
  // lado: +1/-1 mostra só de um lado; 0 = duas faces (placa "bandeira")
  function placa(texto, x, y, z, normal, l = 0.8, a = 0.32, lado = 0, fundo = '#2e9e4f', cor = '#ffffff') {
    const e = 0.015;
    if (normal === 'z') vis(x - l / 2, y - a / 2, z - e, x + l / 2, y + a / 2, z + e, parseInt(fundo.slice(1), 16), 'basico');
    else vis(x - e, y - a / 2, z - l / 2, x + e, y + a / 2, z + l / 2, parseInt(fundo.slice(1), 16), 'basico');
    placas.push({ texto, x, y, z, normal, l, a, lado, fundo, cor });
  }

  // ------------------------------------------------------------------
  //  PAREDE com portas e janelas.
  //  eixo 'x': parede corre ao longo de X, na posição z = fixo
  //  eixo 'z': parede corre ao longo de Z, na posição x = fixo
  //  aberturas: [{c: centro, l: largura, tipo: 'porta'|'vao'|'janela', h}]
  // ------------------------------------------------------------------
  function parede(eixo, fixo, de, ate, y0, y1, aberturas = [], op = {}) {
    const esp = op.esp ?? 0.2;
    const corB = op.corBaixo ?? COR.barra;
    const corC = op.corCima ?? COR.parede;
    const caixa = (a, b, ya, yb, cor, o, e = esp) =>
      eixo === 'x' ? cx(a, ya, fixo - e / 2, b, yb, fixo + e / 2, cor, o)
                   : cx(fixo - e / 2, ya, a, fixo + e / 2, yb, b, cor, o);
    const macico = (a, b, ya, yb) => {
      if (b - a < 0.001 || yb - ya < 0.001) return;
      const yBarra = y0 + 1.2;
      if (op.semBarra) { caixa(a, b, ya, yb, corC); return; }
      if (ya < yBarra) caixa(a, b, ya, Math.min(yb, yBarra), corB);
      if (yb > yBarra) caixa(a, b, Math.max(ya, yBarra), yb, corC);
    };
    const lista = [...aberturas].sort((p, q) => p.c - q.c);
    let atual = de;
    for (const ab of lista) {
      const a = ab.c - ab.l / 2, b = ab.c + ab.l / 2;
      macico(atual, a, y0, y1);
      if (ab.tipo === 'porta' || ab.tipo === 'vao') {
        const h = ab.h ?? (ab.tipo === 'porta' ? 2.2 : 2.9);
        macico(a, b, y0 + h, y1);
        if (ab.tipo === 'porta') {
          // batente de madeira em volta da porta
          const eb = esp + 0.06, cb = ab.corBatente ?? COR.batente;
          caixa(a - 0.08, a, y0, y0 + h + 0.08, cb, { solido: false }, eb);
          caixa(b, b + 0.08, y0, y0 + h + 0.08, cb, { solido: false }, eb);
          caixa(a, b, y0 + h, y0 + h + 0.08, cb, { solido: false }, eb);
          // folha da porta aberta (encostada para dentro da sala)
          if (ab.folha) {
            const s = ab.folha; // +1 ou -1: para que lado a porta abriu
            const corF = ab.corFolha ?? COR.madeira;
            if (eixo === 'x') cx(a + 0.02, y0, fixo + s * 0.12, a + 0.07, y0 + h - 0.02, fixo + s * (0.12 + ab.l - 0.05), corF);
            else cx(fixo + s * 0.12, y0, a + 0.02, fixo + s * (0.12 + ab.l - 0.05), y0 + h - 0.02, a + 0.07, corF);
          }
        }
      } else if (ab.tipo === 'janela') {
        const pe = y0 + (ab.peitoril ?? 1.1), topo = y0 + (ab.topo ?? 2.6);
        macico(a, b, y0, pe);
        caixa(a, b, pe, topo, COR.vidro, { mat: 'vidro' }, 0.06);
        caixa(a, b, pe - 0.04, pe, COR.aluminio, { solido: false }, esp + 0.08); // peitoril
        caixa((a + b) / 2 - 0.03, (a + b) / 2 + 0.03, pe, topo, COR.aluminio, { solido: false }, 0.1); // divisória
        macico(a, b, topo, y1);
      }
      atual = b;
    }
    macico(atual, ate, y0, y1);
  }

  // Janelas espalhadas numa parede (de "de" até "ate", a cada "passo")
  function janelas(de, ate, passo = 3.2, largura = 2.0, extra = {}) {
    const out = [];
    const n = Math.floor((ate - de) / passo);
    const sobra = (ate - de - n * passo) / 2;
    for (let i = 0; i < n; i++) out.push({ c: de + sobra + passo * (i + 0.5), l: largura, tipo: 'janela', ...extra });
    return out;
  }

  // ------------------------------------------------------------------
  //  "Quadro de referência" para montar móveis girados.
  //  u = lado, v = frente.  sub(u, v, giro) cria outro quadro girado.
  // ------------------------------------------------------------------
  function quadro(ox, oz, ux, uz) {
    const vx = -uz, vz = ux;
    const p = (u, v) => [ox + ux * u + vx * v, oz + uz * u + vz * v];
    return {
      p,
      box(u1, y1, v1, u2, y2, v2, cor, op) {
        const a = p(u1, v1), b = p(u2, v2);
        cx(a[0], y1, a[1], b[0], y2, b[1], cor, op);
      },
      sub(u, v, giro = 0) {
        const [x, z] = p(u, v);
        let ax = ux, az = uz;
        for (let i = 0; i < ((giro % 4) + 4) % 4; i++) [ax, az] = [-az, ax];
        return quadro(x, z, ax, az);
      },
    };
  }
  const NS = { solido: false };

  // ---------------- MÓVEIS ----------------

  // Carteira escolar com cadeira azul (o aluno olha para -v)
  function carteira(Q, u, v, y) {
    Q.box(u - 0.3, y + 0.72, v - 0.22, u + 0.3, y + 0.76, v + 0.22, COR.tampo, NS);
    Q.box(u - 0.3, y + 0.70, v - 0.22, u + 0.3, y + 0.72, v + 0.22, COR.tampoEscuro, NS);
    Q.box(u - 0.28, y, v - 0.02, u - 0.25, y + 0.7, v + 0.02, COR.estrutura, NS);
    Q.box(u + 0.25, y, v - 0.02, u + 0.28, y + 0.7, v + 0.02, COR.estrutura, NS);
    Q.box(u - 0.3, y, v - 0.2, u - 0.23, y + 0.05, v + 0.2, COR.azul, NS);
    Q.box(u + 0.23, y, v - 0.2, u + 0.3, y + 0.05, v + 0.2, COR.azul, NS);
    const c = v + 0.5;
    Q.box(u - 0.21, y + 0.42, c - 0.2, u + 0.21, y + 0.46, c + 0.2, COR.azul, NS);
    Q.box(u - 0.21, y + 0.5, c + 0.18, u + 0.21, y + 0.86, c + 0.22, COR.azul, NS);
    Q.box(u - 0.2, y, c - 0.18, u - 0.17, y + 0.42, c + 0.2, COR.estrutura, NS);
    Q.box(u + 0.17, y, c - 0.18, u + 0.2, y + 0.42, c + 0.2, COR.estrutura, NS);
    Q.box(u - 0.3, y, v - 0.22, u + 0.3, y + 0.76, c + 0.22, 0, { mat: 'invisivel' });
  }

  // Cadeira solta (azul de plástico ou branca de bar)
  function cadeira(Q, u, v, y, cor = COR.azul) {
    Q.box(u - 0.22, y + 0.43, v - 0.22, u + 0.22, y + 0.47, v + 0.22, cor, NS);
    Q.box(u - 0.22, y + 0.47, v + 0.18, u + 0.22, y + 0.9, v + 0.22, cor, NS);
    const perna = cor === COR.branco ? COR.branco : COR.estrutura;
    Q.box(u - 0.21, y, v - 0.21, u - 0.18, y + 0.43, v - 0.18, perna, NS);
    Q.box(u + 0.18, y, v - 0.21, u + 0.21, y + 0.43, v - 0.18, perna, NS);
    Q.box(u - 0.21, y, v + 0.18, u - 0.18, y + 0.43, v + 0.21, perna, NS);
    Q.box(u + 0.18, y, v + 0.18, u + 0.21, y + 0.43, v + 0.21, perna, NS);
    Q.box(u - 0.22, y, v - 0.22, u + 0.22, y + 0.6, v + 0.22, 0, { mat: 'invisivel' });
  }

  // Mesa simples (tampo + 4 pés)
  function mesa(Q, u1, v1, u2, v2, y, h = 0.76, corT = COR.tampo, corP = COR.estrutura) {
    Q.box(u1, y + h - 0.05, v1, u2, y + h, v2, corT, NS);
    const e = 0.05;
    for (const [a, b] of [[u1, v1], [u2 - e, v1], [u1, v2 - e], [u2 - e, v2 - e]]) Q.box(a, y, b, a + e, y + h - 0.05, b + e, corP, NS);
    Q.box(u1, y, v1, u2, y + h, v2, 0, { mat: 'invisivel' });
  }

  // Armário fechado (dá para se esconder atrás)
  function armarioFechado(Q, u1, v1, u2, v2, y, h = 2.0, cor = COR.armario) {
    Q.box(u1, y, v1, u2, y + h, v2, cor);
    const um = (u1 + u2) / 2;
    Q.box(um - 0.01, y + 0.05, Math.max(v1, v2) - 0.001, um + 0.01, y + h - 0.05, Math.max(v1, v2) + 0.01, 0x6b7178, NS);
  }

  // Armário ABERTO: dá para entrar e se esconder dentro (abre para +v)
  function armarioAberto(Q, y, cor = COR.armarioMadeira) {
    Q.box(-0.65, y, -0.55, 0.65, y + 2.25, -0.48, cor);       // fundo
    Q.box(-0.65, y, -0.55, -0.58, y + 2.25, 0.5, cor);       // lado
    Q.box(0.58, y, -0.55, 0.65, y + 2.25, 0.5, cor);         // lado
    Q.box(-0.65, y + 2.18, -0.55, 0.65, y + 2.25, 0.5, cor); // teto
    Q.box(-0.58, y, -0.48, 0.58, y + 0.04, 0.5, 0x8d7a58, NS);
    Q.box(0.58, y + 0.05, 0.5, 0.6, y + 2.15, 1.05, cor);     // porta aberta
  }

  // Estante com livros coloridos
  function estante(Q, u1, u2, y, h = 2.0, prof = 0.4) {
    Q.box(u1, y, -prof / 2, u2, y + h, -prof / 2 + 0.03, COR.armarioMadeira);
    Q.box(u1, y, -prof / 2, u1 + 0.04, y + h, prof / 2, COR.armarioMadeira);
    Q.box(u2 - 0.04, y, -prof / 2, u2, y + h, prof / 2, COR.armarioMadeira);
    const coresLivro = [0xc0392b, 0x2980b9, 0x27ae60, 0xf39c12, 0x8e44ad, 0x16a085, 0xd35400, 0x34495e];
    for (let p = 0; p < 4; p++) {
      const yy = y + 0.05 + p * (h / 4);
      Q.box(u1, yy - 0.03, -prof / 2, u2, yy, prof / 2, COR.armarioMadeira, NS);
      let u = u1 + 0.06;
      while (u < u2 - 0.1) {
        const w = 0.06 + rnd() * 0.08, hh = 0.22 + rnd() * 0.15;
        Q.box(u, yy, -prof / 2 + 0.05, Math.min(u + w, u2 - 0.05), yy + hh, prof / 2 - 0.05, coresLivro[Math.floor(rnd() * coresLivro.length)], NS);
        u += w + 0.01;
      }
    }
    Q.box(u1, y, -prof / 2, u2, y + h, prof / 2, 0, { mat: 'invisivel' });
  }

  function sofa(Q, u1, u2, y, cor = COR.preto) {
    Q.box(u1, y, -0.45, u2, y + 0.45, 0.45, cor);
    Q.box(u1, y, -0.45, u2, y + 0.85, -0.25, cor);
    Q.box(u1, y, -0.45, u1 + 0.18, y + 0.62, 0.45, cor);
    Q.box(u2 - 0.18, y, -0.45, u2, y + 0.62, 0.45, cor);
  }

  function monitor(Q, u, v, y) {
    Q.box(u - 0.27, y + 0.12, v - 0.03, u + 0.27, y + 0.45, v + 0.01, COR.monitor, NS);
    Q.box(u - 0.03, y, v - 0.03, u + 0.03, y + 0.12, v + 0.03, COR.monitor, NS);
    Q.box(u - 0.25, y + 0.14, v + 0.01, u + 0.25, y + 0.43, v + 0.012, 0x3d6fa8, NS);
  }

  const lixeira = (x, y, z, cor = 0x8a6d4b) => {
    cx(x - 0.2, y, z - 0.2, x + 0.2, y + 0.65, z + 0.2, cor);
  };
  const extintor = (x, y, z) => {
    vis(x - 0.09, y, z - 0.09, x + 0.09, y + 0.55, z + 0.09, COR.vermelho);
    vis(x - 0.03, y + 0.55, z - 0.03, x + 0.03, y + 0.65, z + 0.03, COR.preto);
  };
  const vaso = (x, y, z, s = 1) => {
    cx(x - 0.25 * s, y, z - 0.25 * s, x + 0.25 * s, y + 0.45 * s, z + 0.25 * s, 0x5b5f66);
    arvores.push({ tipo: 'planta', x, y: y + 0.45 * s, z, s });
  };
  const arvore = (x, y, z, s = 1) => {
    arvores.push({ tipo: 'arvore', x, y, z, s });
    bloqueio(x - 0.25 * s, y, z - 0.25 * s, x + 0.25 * s, y + 4 * s, z + 0.25 * s);
  };
  const arbusto = (x, y, z, s = 1) => {
    arvores.push({ tipo: 'arbusto', x, y, z, s });
    bloqueio(x - 0.6 * s, y, z - 0.6 * s, x + 0.6 * s, y + 0.9 * s, z + 0.6 * s);
  };
  const mochila = (x, y, z, cor = 0x2c3e50) => vis(x - 0.18, y, z - 0.12, x + 0.18, y + 0.45, z + 0.12, cor);
  const arCondicionado = (x1, z1, x2, z2, y) => {
    cx(x1, y, z1, x2, y + 0.7, z2, 0xe9e9e9);
  };
  // Hidrante (caixa vermelha) na parede
  const hidrante = (x1, z1, x2, z2, y) => vis(x1, y + 1.0, z1, x2, y + 1.9, z2, COR.vermelho);

  // ------------------------------------------------------------------
  //  SALA DE AULA genérica
  //  rect: x1,z1,x2,z2 (centro das paredes).  ladoQuadro: '-z','+z','-x','+x'
  // ------------------------------------------------------------------
  function quadroDaSala(x1, z1, x2, z2, ladoQuadro) {
    const xc = (x1 + x2) / 2, zc = (z1 + z2) / 2;
    if (ladoQuadro === '-z') return { Q: quadro(xc, z1, 1, 0), W: x2 - x1, D: z2 - z1 };
    if (ladoQuadro === '+z') return { Q: quadro(xc, z2, -1, 0), W: x2 - x1, D: z2 - z1 };
    if (ladoQuadro === '-x') return { Q: quadro(x1, zc, 0, -1), W: z2 - z1, D: x2 - x1 };
    return { Q: quadro(x2, zc, 0, 1), W: z2 - z1, D: x2 - x1 };
  }

  function salaDeAula(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    // quadro branco
    Q.box(-1.9, y + 0.85, 0.1, 1.9, y + 2.15, 0.13, 0x8d939a, NS);
    Q.box(-1.8, y + 0.9, 0.1, 1.8, y + 2.1, 0.16, 0xffffff, { solido: false, mat: 'basico' });
    // mesa do professor
    mesa(Q, W / 2 - 3.2, 1.0, W / 2 - 1.8, 1.75, y, 0.76, COR.tampoEscuro);
    cadeira(Q.sub(W / 2 - 2.5, 2.2, 2), 0, 0, y, COR.preto);
    // carteiras dos alunos
    const colunas = W > 9 ? [-3.3, -1.1, 1.1, 3.3] : [-2.4, -0.8, 0.8, 2.4];
    for (let v = 2.9; v + 1.0 < D - 0.5; v += 1.45) for (const u of colunas) carteira(Q, u, v, y);
    // armário aberto no fundo (esconderijo!) e armário fechado
    armarioAberto(Q.sub(W / 2 - 0.8, D - 0.65, 2), y);
    armarioFechado(Q, -W / 2 + 0.15, D - 1.6, -W / 2 + 0.75, D - 0.15, y);
    const [lx, lz] = Q.p(-W / 2 + 0.6, 0.6);
    lixeira(lx, y, lz);
  }

  function laboratorioInformatica(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    Q.box(-1.9, y + 0.85, 0.1, 1.9, y + 2.15, 0.13, 0x8d939a, NS);
    Q.box(-1.8, y + 0.9, 0.1, 1.8, y + 2.1, 0.16, 0xffffff, { solido: false, mat: 'basico' });
    // bancada do fundo
    const v0 = D - 0.85;
    mesa(Q, -W / 2 + 0.2, v0, W / 2 - 1.8, D - 0.15, y, 0.76, COR.branco, COR.estrutura);
    for (let u = -W / 2 + 0.8; u < W / 2 - 2.2; u += 1.2) {
      monitor(Q.sub(u, D - 0.45, 2), 0, 0, y + 0.76);
      cadeira(Q.sub(u, v0 - 0.45, 2), 0, 0, y);
    }
    // bancada lateral
    mesa(Q, -W / 2 + 0.15, 2.2, -W / 2 + 0.85, D - 1.2, y, 0.76, COR.branco, COR.estrutura);
    for (let v = 2.8; v < D - 1.5; v += 1.2) {
      monitor(Q.sub(-W / 2 + 0.45, v, -1), 0, 0, y + 0.76);
    }
    // ilhas do meio (mesas duplas com computadores)
    for (const vv of [3.2, 5.6]) {
      if (vv + 1.2 > D - 1.5) continue;
      mesa(Q, -1.8, vv, 2.6, vv + 1.2, y, 0.76, COR.branco, COR.estrutura);
      for (let u = -1.3; u < 2.4; u += 1.2) {
        monitor(Q.sub(u, vv + 0.35, 2), 0, 0, y + 0.76);
        monitor(Q.sub(u, vv + 0.85, 0), 0, 0, y + 0.76);
        cadeira(Q.sub(u, vv - 0.45, 2), 0, 0, y);
        cadeira(Q.sub(u, vv + 1.65, 0), 0, 0, y);
      }
    }
    armarioAberto(Q.sub(W / 2 - 0.8, D - 0.65, 2), y, COR.armario);
    armarioFechado(Q, W / 2 - 0.75, 0.3, W / 2 - 0.15, 1.6, y);
    mesa(Q, -W / 2 + 1.5, 0.9, -W / 2 + 2.9, 1.6, y, 0.76, COR.tampoEscuro);
  }

  function biblioteca(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    // fileiras de estantes altas: um labirinto ótimo para se esconder
    for (let v = 1.6; v < D - 3; v += 1.7) {
      estante(Q.sub(0, v, 0), -W / 2 + 0.4, -0.8, y, 2.1);
      estante(Q.sub(0, v, 0), 0.8, W / 2 - 2.2, y, 2.1);
    }
    // mesas de leitura no fundo
    for (const u of [-2.5, 1.5]) {
      mesa(Q, u - 1, D - 2.3, u + 1, D - 1.2, y, 0.76, COR.armarioMadeira, COR.tampoEscuro);
      cadeira(Q.sub(u - 0.5, D - 2.75, 2), 0, 0, y);
      cadeira(Q.sub(u + 0.5, D - 0.75, 0), 0, 0, y);
    }
    // balcão da bibliotecária
    Q.box(W / 2 - 1.6, y, 0.4, W / 2 - 0.3, y + 1.05, 2.6, COR.armarioMadeira);
  }

  function almoxarifado(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    // pilhas de caixas de papelão
    const pilhas = [[-1.6, 1.2, 3], [-1.6, 2.6, 2], [0.2, 2.0, 1], [1.6, 4.5, 3], [-1.2, 5.5, 2], [0.6, 7.2, 1], [-1.8, 8.2, 3]];
    for (const [u, v, n] of pilhas) {
      if (Math.abs(u) > W / 2 - 0.6 || v > D - 0.6) continue;
      for (let i = 0; i < n; i++) Q.box(u - 0.45, y + i * 0.55, v - 0.4, u + 0.45, y + (i + 1) * 0.55 - 0.02, v + 0.4, i % 2 ? 0xb88a55 : 0xc89b63);
    }
    estante(Q.sub(0, D - 0.3, 2), -W / 2 + 0.3, W / 2 - 0.3, y, 2.0);
    // cadeiras empilhadas
    for (let i = 0; i < 4; i++) Q.box(W / 2 - 0.9, y + i * 0.12, 1.0, W / 2 - 0.4, y + i * 0.12 + 0.1, 1.5, COR.azul);
    armarioAberto(Q.sub(W / 2 - 0.7, 3.5, 1), y, COR.armario);
  }

  function salaProfessores(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    mesa(Q, -1.2, 2.5, 1.2, 6.0, y, 0.76, COR.tampoEscuro);
    for (let v = 2.9; v < 5.8; v += 0.9) {
      cadeira(Q.sub(-1.6, v, 1), 0, 0, y, COR.preto);
      cadeira(Q.sub(1.6, v, 3), 0, 0, y, COR.preto);
    }
    // escaninhos / armários
    for (let u = -W / 2 + 0.2; u < -W / 2 + 4; u += 0.9) armarioFechado(Q, u, 0.15, u + 0.85, 0.65, y, 1.9, 0x7f8c8d);
    sofa(Q.sub(W / 2 - 0.6, D - 2, 3), -1, 1, y, 0x5d4037);
    mesa(Q, W / 2 - 2.0, D - 2.5, W / 2 - 1.4, D - 1.5, y, 0.45, COR.tampoEscuro);
    armarioAberto(Q.sub(-W / 2 + 0.8, D - 0.65, 2), y);
  }

  function laboratorioCiencias(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    Q.box(-1.9, y + 0.85, 0.1, 1.9, y + 2.15, 0.13, 0x8d939a, NS);
    Q.box(-1.8, y + 0.9, 0.1, 1.8, y + 2.1, 0.16, 0xffffff, { solido: false, mat: 'basico' });
    // bancadas de pedra (dá para se agachar atrás... ou subir em cima)
    for (const v of [2.6, 5.0]) for (const u of [-2.4, 2.0]) {
      Q.box(u - 1.2, y, v - 0.5, u + 1.2, y + 0.9, v + 0.5, 0xeeeeee);
      Q.box(u - 1.25, y + 0.9, v - 0.55, u + 1.25, y + 0.95, v + 0.55, COR.granito);
      Q.box(u - 0.04, y + 0.95, v - 0.04, u + 0.04, y + 1.3, v + 0.04, 0xb0b0b0, NS); // torneira
    }
    for (let u = -W / 2 + 0.2; u < W / 2 - 1.5; u += 1.0) armarioFechado(Q, u, D - 0.7, u + 0.95, D - 0.15, y, 1.0, 0xffffff);
    armarioAberto(Q.sub(W / 2 - 0.8, D - 0.65, 2), y, COR.armario);
    // esqueleto de enfeite :)
    Q.box(-W / 2 + 0.6, y, 1.0, -W / 2 + 0.9, y + 1.7, 1.3, 0xf5f0e1);
  }

  // ==================================================================
  //  TÉRREO
  // ==================================================================

  // Gramado em volta de tudo
  cx(-90, -1, -100, 100, -0.02, 80, COR.grama);

  // ---------- PRAÇA DA FRENTE (entrada) ----------
  piso(-34, 20, 40, 26, 0, COR.calcada);
  piso(-3, 26, 3, 46, 0, COR.calcada);
  piso(-34, 34, -3, 37, 0, COR.calcada);
  piso(3, 34, 40, 37, 0, COR.calcada);
  zona('Praça da entrada', -34, -1, 20, 40, 4, 46);

  // Grade em volta da praça (com bloqueio invisível)
  function grade(eixo, fixo, de, ate) {
    for (let p = de; p <= ate + 0.01; p += 2.5) {
      if (eixo === 'x') vis(p - 0.05, 0, fixo - 0.05, p + 0.05, 1.9, fixo + 0.05, 0x55595e);
      else vis(fixo - 0.05, 0, p - 0.05, fixo + 0.05, 1.9, p + 0.05, 0x55595e);
    }
    for (const yy of [0.15, 1.0, 1.8]) {
      if (eixo === 'x') vis(de, yy, fixo - 0.03, ate, yy + 0.06, fixo + 0.03, 0x55595e);
      else vis(fixo - 0.03, yy, de, fixo + 0.03, yy + 0.06, ate, 0x55595e);
    }
    if (eixo === 'x') bloqueio(de, 0, fixo - 0.1, ate, 3, fixo + 0.1);
    else bloqueio(fixo - 0.1, 0, de, fixo + 0.1, 3, ate);
  }
  grade('x', 46, -34, 40);
  grade('z', -34, 24, 46);
  grade('z', 40, 22, 46);

  // Árvores e arbustos da praça (ótimos para se esconder atrás)
  for (const [x, z, s] of [[-28, 30, 1.1], [-22, 41, 1], [-14, 30, 0.9], [-11, 42, 1.2], [10, 42, 1], [15, 30, 1.1],
                           [24, 41, 1.2], [31, 30, 1], [36, 42, 0.9], [-30, 43, 1], [-20, 29, 0.8], [26, 29, 0.9]]) arvore(x, 0, z, s);
  for (const x of [-30, -26, -22, -18, 18, 22, 26, 30, 34]) arbusto(x, 0, 27.3, 0.9 + rnd() * 0.3);
  for (const x of [-8, 8]) for (const z of [29, 40]) arbusto(x, 0, z, 1);
  // bancos da praça
  for (const [x, z] of [[-6, 32], [6, 32], [-6, 39], [6, 39], [-18, 38.5], [18, 38.5]]) {
    cx(x - 0.9, 0, z - 0.25, x + 0.9, 0.45, z + 0.25, 0x8a8f96);
    cx(x - 0.9, 0.45, z - 0.25, x + 0.9, 0.5, z + 0.25, 0xa0703c, { solido: false });
  }
  // mastros das bandeiras
  for (const [x, cor] of [[-8, 0x009c3b], [-9.5, 0xffdf00], [-11, 0x2e9e4f]]) {
    cx(x - 0.06, 0, 22.5 - 0.06, x + 0.06, 9, 22.5 + 0.06, 0xdcdcdc);
    vis(x + 0.06, 7.6, 22.48, x + 1.4, 8.6, 22.52, cor);
  }
  // Placa com o nome do jogo em cima da marquise
  cx(-4, 3.5, 20, 4, 3.75, 23, COR.parede); // marquise
  placa(titulo, 0, 4.4, 20.25, 'z', 7, 1.0, 1, '#1f7a3d', '#ffffff');

  // ---------- HALL DE ENTRADA (vídeo da entrada) ----------
  piso(-14, 0, 14, 20, 0, COR.pisoClaro);
  zona('Hall de entrada', -14, -1, 0, 14, 3.9, 20);
  zona('Hall de entrada (vão)', -7, 3.9, 6, 7, 8, 15);

  // fachada de vidro (frente da escola)
  cx(-14, 0, 19.96, -3, 4, 20.04, COR.vidro, { mat: 'vidro' });
  cx(3, 0, 19.96, 14, 4, 20.04, COR.vidro, { mat: 'vidro' });
  cx(-3, 3, 19.96, 3, 4, 20.04, COR.vidro, { mat: 'vidro' });
  cx(-14, 4, 19.96, 14, T2, 20.04, COR.vidro, { mat: 'vidro' });
  for (let x = -14; x <= 14.01; x += 2.75) {
    const y0 = Math.abs(x) < 3.1 ? 3 : 0;
    vis(x - 0.05, y0, 19.9, x + 0.05, T2, 20.1, COR.aluminio);
  }
  for (const x of [-3, 3]) vis(x - 0.07, 0, 19.88, x + 0.07, 3, 20.12, COR.aluminio);
  vis(-14, 2.95, 19.9, 14, 3.05, 20.1, COR.aluminio);
  vis(-14, 3.7, 19.88, 14, 4.05, 20.12, COR.parede);

  // paredes do hall (térreo)
  parede('z', -14, 0, 20, 0, N2, [{ c: 5, l: 3, tipo: 'vao', h: 2.7 }]);          // oeste: auditório
  parede('z', 14, 0, 20, 0, N2);                                                // leste
  parede('x', 0, -14, 14, 0, N2, [{ c: 10.5, l: 4.2, tipo: 'vao', h: 3.2 }]);   // fundo: escada
  // porta de vidro do auditório + placa
  vis(-14.12, 0, 3.5, -13.88, 2.7, 3.58, 0x1f5f35);
  vis(-14.12, 0, 6.42, -13.88, 2.7, 6.5, 0x1f5f35);
  vis(-14.12, 2.62, 3.5, -13.88, 2.7, 6.5, 0x1f5f35);
  cx(-13.5, 0, 3.55, -12.45, 2.6, 3.6, COR.vidro, { mat: 'vidro' }); // folha aberta
  placa('AUDITÓRIO', -13.87, 3.15, 5, 'x', 2.0, 0.45, 1);
  placa('ESCADA', 10.5, 3.5, 0.13, 'z', 1.2, 0.32, 1);
  // elevador (porta de inox)
  vis(12.75, 0, 0.1, 13.85, 2.1, 0.14, 0xc7ccd1);
  vis(13.29, 0, 0.14, 13.31, 2.1, 0.15, 0x7f8c8d);

  // colunas do hall
  for (const [x, z] of [[-7, 6], [7, 6], [-7, 15], [7, 15], [-7, 10.5], [7, 10.5]]) cx(x - 0.35, 0, z - 0.35, x + 0.35, T2, z + 0.35, COR.coluna);

  // laje do mezanino (deixa o vão no meio)
  piso(-14, 0, 14, 6, N2, COR.pisoClaro);
  piso(-14, 15, 14, 20, N2, COR.pisoClaro);
  piso(-14, 6, -7, 15, N2, COR.pisoClaro);
  piso(7, 6, 14, 15, N2, COR.pisoClaro);
  luzes(-14, 0, 14, 6, 3.7, 4, true);
  luzes(-14, 15, 14, 20, 3.7, 4.5, true);
  // faixa bege pendurada (igual à da foto)
  vis(-6.65, 3.15, 15.0, 6.65, 3.7, 15.08, COR.bege);

  // móveis do hall
  sofa(quadro(10.1, 9.0, 1, 0), -1.1, 1.1, 0);
  sofa(quadro(10.1, 12.8, -1, 0), -1.1, 1.1, 0);
  cadeira(quadro(12.4, 10.9, 0, -1), 0, 0, 0, COR.preto);
  mesa(quadro(0, 0, 1, 0), 9.1, 10.3, 11.1, 11.5, 0, 0.45, COR.tampoEscuro);
  // balcão da recepção
  cx(-12.5, 0, 16, -8.8, 1.1, 16.7, COR.madeira);
  cx(-12.6, 1.1, 15.9, -8.7, 1.15, 16.8, COR.granito);
  cx(-12.5, 0, 16.7, -11.8, 1.1, 18.6, COR.madeira);
  cadeira(quadro(-10.5, 17.6, 1, 0), 0, 0, 0, COR.preto);
  // cavaletes com cartazes
  function cavalete(x, z, eixoNormal, cor) {
    if (eixoNormal === 'z') {
      vis(x - 0.55, 0.5, z - 0.02, x + 0.55, 2.0, z + 0.02, COR.preto);
      vis(x - 0.48, 0.58, z - 0.03, x + 0.48, 1.92, z + 0.03, cor, 'basico');
      cx(x - 0.6, 0, z - 0.3, x + 0.6, 0.05, z + 0.3, COR.preto, { solido: false });
      bloqueio(x - 0.55, 0, z - 0.1, x + 0.55, 2, z + 0.1);
    } else {
      vis(x - 0.02, 0.5, z - 0.55, x + 0.02, 2.0, z + 0.55, COR.preto);
      vis(x - 0.03, 0.58, z - 0.48, x + 0.03, 1.92, z + 0.48, cor, 'basico');
      cx(x - 0.3, 0, z - 0.6, x + 0.3, 0.05, z + 0.6, COR.preto, { solido: false });
      bloqueio(x - 0.1, 0, z - 0.55, x + 0.1, 2, z + 0.55);
    }
  }
  cavalete(-3.8, 4.2, 'z', 0xf3c6d3);
  cavalete(3.2, 3.6, 'z', 0xe8d6f0);
  cavalete(-10.5, 11, 'x', 0xf7e1b5);
  cavalete(11.5, 4, 'x', 0xd6eaf8);
  // totem verde e hidrante (perto do auditório)
  cx(-13.7, 0, 7.4, -13.2, 1.8, 7.9, COR.verde);
  hidrante(-13.88, 8.4, -13.65, 9.1, 0);
  extintor(-13.6, 0, 9.4);
  // mesa com toalha bege perto da fachada
  cx(7.5, 0, 17.6, 10, 0.85, 18.5, COR.bege);
  vaso(-12.8, 0, 18.8); vaso(12.8, 0, 18.8); vaso(-5, 0, 18.8, 0.8); vaso(5, 0, 18.8, 0.8);
  lixeira(-6, 0, 0.6); lixeira(6.3, 0, 19.2); lixeira(12.8, 0, 1);
  // TV e mural
  vis(13.86, 1.9, 8.8, 13.9, 2.8, 10.4, COR.preto, 'basico');
  vis(-6.5, 1.1, 0.1, -3.0, 2.4, 0.14, 0x2e9e4f, 'basico');
  vis(-6.4, 1.2, 0.14, -3.1, 2.3, 0.15, 0xf8f8f0, 'basico');

  // ---------- AUDITÓRIO ----------
  piso(-34, 0, -14, 20, 0, COR.carpete);
  zona('Auditório', -34, -1, 0, -14, 3.8, 20);
  parede('z', -34, 0, 20, 0, N2, [], { corBaixo: 0x6b4f3a, corCima: 0xd8d2c8 });
  parede('x', 0, -34, -14, 0, N2, [], { corBaixo: 0x6b4f3a, corCima: 0xd8d2c8 });
  parede('x', 20, -34, -14, 0, N2, janelas(-34, -14, 4, 1.6, { peitoril: 2.4, topo: 3.3 }), { corBaixo: 0x6b4f3a, corCima: 0xd8d2c8 });
  // palco
  cx(-34, 0, 1, -29, 0.6, 19, COR.madeira);
  cx(-29, 0, 4, -28.5, 0.3, 16, COR.batente);
  // cortina do fundo do palco (dá para ir atrás dela, na coxia)
  cx(-32.1, 0.6, 3.5, -31.9, 3.7, 16.5, COR.cortina);
  cx(-30.8, 0.6, 2.4, -29.2, 3.7, 2.55, COR.cortina);
  cx(-30.8, 0.6, 17.45, -29.2, 3.7, 17.6, COR.cortina);
  vis(-29.2, 3.2, 1, -29, 3.7, 19, COR.cortina);
  cx(-33.6, 0.6, 9.4, -32.6, 1.5, 10.6, COR.preto); // caixa de som
  // poltronas (fileiras)
  for (let i = 0; i < 9; i++) {
    const xr = -26 + i * 1.1;
    for (const [z1, z2] of [[1.6, 8.4], [11.6, 18.4]]) {
      for (let z = z1 + 0.27; z < z2; z += 0.56) {
        vis(xr - 0.24, 0.38, z - 0.24, xr + 0.2, 0.48, z + 0.24, COR.poltrona);
        vis(xr + 0.18, 0.3, z - 0.24, xr + 0.26, 1.0, z + 0.24, COR.poltrona);
      }
      vis(xr - 0.24, 0, z1, xr + 0.24, 0.38, z2, COR.preto);
      bloqueio(xr - 0.25, 0, z1, xr + 0.2, 0.48, z2);
      bloqueio(xr + 0.18, 0, z1, xr + 0.27, 1.0, z2);
    }
  }
  luzes(-34, 0, -14, 20, 3.7, 5, true);
  placa('SAÍDA ➜', -14.15, 3.0, 12, 'x', 0.9, 0.28, -1);

  // ---------- ESCADA (liga o hall ao 2º andar) ----------
  piso(8.4, -0.4, 12.6, 0, 0, COR.granilite);
  for (let i = 1; i <= 16; i++) {
    const zA = -(0.2 + 0.4 * i), zB = -(0.2 + 0.4 * (i - 1));
    cx(8.5, 0, zA, 12.5, i * 0.25, zB, i % 2 ? 0x8a857e : 0x938e87);
    vis(8.5, i * 0.25, zB - 0.06, 12.5, i * 0.25 + 0.01, zB, 0x5b5750); // focinho do degrau
  }
  tatil(8.6, -0.4, 12.4, -0.2, 0, 2);
  parede('z', 8.4, -6.6, 0, 0, N2);
  parede('z', 8.4, -6.6, 0, N2, T2);
  cx(12.6, 0, -6.6, 14, T2, 0, COR.parede); // poço do elevador
  // corrimãos
  vis(8.5, 0.9, -6.6, 8.56, 0.95, -0.2, 0xb0b5ba);
  vis(12.44, 0.9, -6.6, 12.5, 0.95, -0.2, 0xb0b5ba);
  for (let i = 0; i < 4; i++) {
    const z = -1 - i * 1.6, y = 1 + (0.2 + 1 + i * 1.6) * 0.625;
    vis(8.5, y - 0.6, z - 0.03, 8.56, y, z + 0.03, 0xb0b5ba);
  }
  zona('Escada', 8.4, -1, -6.6, 12.6, 6, 0);

  // ---------- "Blocos" do térreo embaixo do 2º andar (fechados) ----------
  const bloco = (x1, z1, x2, z2) => cx(x1, 0, z1, x2, 3.7, z2, COR.muro);
  bloco(-14, -12, 8.4, 0);
  bloco(8.4, -12, 14, -6.6);
  bloco(-12, -62, 12, -12);
  bloco(-1.6, -64, 1.6, -62);
  bloco(14, -21.2, 52, -7.8);
  bloco(14, -7.8, 48, 2);
  bloco(14, 2, 40, 22);
  bloco(-50, 4, -34, 24);
  // janelinhas de enfeite nos blocos da frente
  for (let x = 16; x < 39; x += 3.5) vis(x, 1.2, 22, x + 2, 2.8, 22.04, 0x6f8fae, 'basico');
  for (let x = -48; x < -35; x += 3.5) vis(x, 1.2, 24, x + 2, 2.8, 24.04, 0x6f8fae, 'basico');

  // ==================================================================
  //  2º ANDAR
  // ==================================================================

  // ---------- MEZANINO (em volta do vão do hall) ----------
  zona('Mezanino', -14, N2 - 0.1, 0, 14, T2, 20);
  parede('z', -14, 0, 20, N2, T2, [{ c: 10, l: 3.6, tipo: 'vao', h: 3.0 }]); // para o corredor das janelas
  parede('z', 14, 0, 20, N2, T2, [{ c: 10, l: 2.0, tipo: 'vao', h: 2.4 }]);  // porta do terraço
  vis(13.88, N2, 8.95, 14.12, N2 + 2.45, 9.05, COR.aluminio);
  vis(13.88, N2, 10.95, 14.12, N2 + 2.45, 11.05, COR.aluminio);
  vis(13.88, N2 + 2.4, 9, 14.12, N2 + 2.48, 11, COR.aluminio);
  vis(13.98, N2 + 0.6, 10.92, 14.02, N2 + 0.7, 11, 0x39b54a);
  placa('TERRAÇO', 13.86, N2 + 2.75, 10, 'x', 1.2, 0.3, -1);
  // guarda-corpo de vidro em volta do vão
  const guarda = (x1, z1, x2, z2) => {
    cx(x1, N2, z1, x2, N2 + 1.05, z2, COR.vidro, { mat: 'vidro' });
    vis(x1 - 0.02, N2 + 1.05, z1 - 0.02, x2 + 0.02, N2 + 1.12, z2 + 0.02, COR.aluminio);
    bloqueio(x1, N2, z1, x2, N2 + 1.5, z2);
  };
  guarda(-6.65, 5.92, 6.65, 6.0);
  guarda(-6.65, 15.0, 6.65, 15.08);
  guarda(-7.08, 6.35, -7.0, 10.15);
  guarda(-7.08, 10.85, -7.0, 14.65);
  guarda(7.0, 6.35, 7.08, 10.15);
  guarda(7.0, 10.85, 7.08, 14.65);
  forro(-14, 0, 14, 20, T2);
  luzes(-14, 0, 14, 20, T2, 4.5, true);
  // móveis do mezanino
  for (const x of [-11, -3, 4.5]) {
    cx(x, N2, 18.6, x + 2.2, N2 + 0.45, 19.4, 0x8a8f96);
  }
  sofa(quadro(-12.5, 3.0, 0, -1), -1.1, 1.1, N2, 0x34495e);
  sofa(quadro(12.5, 3.0, 0, 1), -1.1, 1.1, N2, 0x34495e);
  vaso(-13.2, N2, 13.5); vaso(13.2, N2, 6.5); vaso(-13.2, N2, 1); vaso(6, N2, 1);
  lixeira(-8, N2, 19.3); lixeira(9, N2, 19.3, 0x2e7d32);
  mochila(-12.5, N2, 15.8, 0x8e44ad);
  placa('Bem-vindos!', 0, N2 + 2.5, 0.13, 'z', 2.4, 0.5, 1, '#ffffff', '#2e9e4f');

  // ---------- HALL DOS BANHEIROS / ESCADA (2º andar) ----------
  piso(-6, -12, 8.4, 0, N2, COR.granilite);
  piso(8.4, -12, 14, -6.6, N2, COR.granilite);
  forro(-14, -12, 14, 0, T2);
  luzes(-6, -12, 8.4, 0, T2, 4);
  zona('Hall dos banheiros', -6, N2 - 0.1, -12, 14, T2, 0);
  parede('x', 0, 8.4, 12.6, N2, T2);                       // muro do vão da escada
  parede('x', -12, -14, -1.6, N2, T2);                     // limite com a Sala 05
  parede('x', -12, 1.6, 14, N2, T2);                       // limite com a Sala 06
  // porta do elevador (2º andar)
  vis(12.75, N2, -6.64, 13.85, N2 + 2.1, -6.6, 0xc7ccd1);
  placa('ESCADA', 10.5, N2 + 2.75, -6.75, 'z', 1.2, 0.32, 0);
  // placa direcional pendurada (igual à da foto)
  vis(0.95, N2 + 2.9, -4.02, 1.05, T2, -3.98, COR.aluminio);
  placa('SALAS 1-6  ·  LABORATÓRIOS', 1, N2 + 2.75, -4, 'z', 3.2, 0.32, 0, '#ffffff', '#2b2b2b');
  placa('BANHEIROS  ·  ESCADA  ·  ELEVADOR', 1, N2 + 2.4, -4, 'z', 3.2, 0.32, 0, '#ffffff', '#2b2b2b');
  hidrante(8.28, -4.6, 8.3, -3.8, N2);
  vis(8.27, N2, -3.0, 8.3, T2, -2.9, COR.vermelho); // cano vermelho
  extintor(8.1, N2, -2.4);
  // bebedouro
  cx(-5.8, N2, -11.6, -5.2, N2 + 1.0, -11.0, 0xc7ccd1);
  vis(-5.85, N2 + 1.0, -11.65, -5.15, N2 + 1.05, -10.95, 0x9aa0a6);
  cadeira(quadro(7.4, -1.2, 1, 0), 0, 0, N2, COR.branco);
  mochila(7.6, N2, -9, 0x2c3e50);
  vis(-5.88, N2 + 1.2, -2.0, -5.86, N2 + 2.3, -0.4, 0x2e9e4f, 'basico'); // mapa de fuga
  // piso tátil do hall
  tatil(-0.2, -12, 0.2, -0.2, N2, 0);
  tatil(-5.9, -8.7, -0.2, -8.3, N2, 1);
  tatil(-5.9, -2.7, -0.2, -2.3, N2, 1);
  tatil(0.2, -9.7, 14, -9.3, N2, 1);
  tatil(-0.6, -9.9, 0.6, -8.1, N2, 3);
  tatil(-0.6, -3.1, 0.6, -1.9, N2, 3);
  tatil(8.6, -7.6, 12.4, -6.7, N2, 2);

  // ---------- BANHEIROS MASCULINOS ----------
  piso(-14, -12, -6, 0, N2, COR.pisoWC);
  parede('x', 0, -14, -6, N2, T2);
  parede('z', -6, -12, 0, N2, T2, [
    { c: -8.5, l: 1.0, tipo: 'porta', folha: -1 },
    { c: -2.5, l: 1.0, tipo: 'porta', folha: -1 },
  ]);
  parede('x', -5, -14, -6, N2, T2, [], { corBaixo: 0x9aa0a6 });
  parede('z', -14, -12, 0, N2, T2, [
    { c: -9, l: 1.6, tipo: 'janela', peitoril: 1.9, topo: 2.6 },
    { c: -2.5, l: 1.2, tipo: 'janela', peitoril: 1.9, topo: 2.6 },
  ]);
  placa('WC MASCULINO', -5.55, N2 + 2.6, -8.5 + 0.9, 'z', 0.7, 0.32, 0);
  placa('WC PcD MASC.', -5.55, N2 + 2.6, -2.5 + 0.9, 'z', 0.7, 0.32, 0);
  zona('WC Masculino', -14, N2 - 0.1, -12, -6, T2, -5);
  zona('WC PcD Masculino', -14, N2 - 0.1, -5, -6, T2, 0);
  luzes(-14, -12, -6, -5, T2, 3.5);
  // cabines com portas (esconderijo clássico!)
  for (let i = 0; i < 3; i++) {
    const z0 = -12 + i * 1.7;
    cx(-14, N2, z0 + 1.65, -12.3, N2 + 2.0, z0 + 1.7, COR.granito);      // divisória
    cx(-12.35, N2, z0, -12.3, N2 + 2.0, z0 + 0.35, COR.granito);         // frente
    cx(-12.35, N2, z0 + 1.15, -12.3, N2 + 2.0, z0 + 1.65, COR.granito);
    cx(-12.3, N2 + 0.1, z0 + 1.1, -11.6, N2 + 1.95, z0 + 1.14, 0x7f8790); // portinha aberta
    cx(-13.9, N2, z0 + 0.6, -13.4, N2 + 0.45, z0 + 1.1, COR.branco);      // vaso
  }
  // mictórios e pias
  for (let x = -11; x < -8; x += 0.9) cx(x, N2 + 0.5, -11.9, x + 0.4, N2 + 1.1, -11.6, COR.branco, { solido: false });
  cx(-11.5, N2, -5.6, -8, N2 + 0.85, -5.1, COR.granito);
  vis(-11.5, N2 + 1.2, -5.12, -8, N2 + 2.1, -5.1, 0xcfd8dc, 'basico'); // espelho
  cx(-6.6, N2, -11.8, -6.2, N2 + 0.7, -11.4, COR.vermelho); // lixeira vermelha (foto)
  // PcD
  cx(-13.9, N2, -2.9, -13.3, N2 + 0.45, -2.2, COR.branco);
  vis(-13.9, N2 + 0.7, -1.9, -13.88, N2 + 0.75, -1.1, 0xb0b5ba);
  cx(-9.5, N2, -0.5, -8.3, N2 + 0.85, -0.12, COR.branco);
  luzes(-14, -5, -6, 0, T2, 3.5);

  // ---------- CORREDOR DAS SALAS (fotos 1 a 4) ----------
  // Sala 05/06 ficam mais perto do hall; depois os Labs 03/04 (com as
  // mesas empilhadas no corredor), e mais para o fundo as outras salas.
  piso(-12, -62, 12, -12, N2, COR.granilite);
  piso(-1.6, -64, 1.6, -62, N2, COR.granilite);
  forro(-12, -62, 12, -12, T2);
  forro(-1.6, -64, 1.6, -62, T2);
  zona('Corredor das salas', -1.6, N2 - 0.1, -64, 1.6, T2, -12);

  const salasA = [
    // [zMax, nome oeste, tipo oeste, nome leste, tipo leste]
    [-12, 'SALA 05', 'sala', 'SALA 06', 'sala'],
    [-22, 'LAB. INFORMÁTICA 03', 'lab', 'LAB. INFORMÁTICA 04', 'lab'],
    [-32, 'SALA 03', 'sala', 'SALA 04', 'sala'],
    [-42, 'LAB. INFORMÁTICA 01', 'lab', 'LAB. INFORMÁTICA 02', 'lab'],
    [-52, 'SALA 01', 'sala', 'SALA 02', 'sala'],
  ];
  const portasA = salasA.map(([zMax]) => zMax - 2);
  parede('z', -1.6, -64, -12, N2, T2, portasA.map((c) => ({ c, l: 1.0, tipo: 'porta', folha: -1 })));
  parede('z', 1.6, -64, -12, N2, T2, portasA.map((c) => ({ c, l: 1.0, tipo: 'porta', folha: 1 })));
  parede('x', -64, -1.6, 1.6, N2, T2, [{ c: 0, l: 1.8, tipo: 'janela' }]);
  const janelasLaterais = [];
  for (const [zMax] of salasA) for (const k of [2, 5, 8]) janelasLaterais.push({ c: zMax - k, l: 2.0, tipo: 'janela' });
  parede('z', -12, -62, -12, N2, T2, janelasLaterais);
  parede('z', 12, -62, -12, N2, T2, janelasLaterais);
  for (const z of [-22, -32, -42, -52]) {
    parede('x', z, -12, -1.6, N2, T2);
    parede('x', z, 1.6, 12, N2, T2);
  }
  parede('x', -62, -12, -1.6, N2, T2);
  parede('x', -62, 1.6, 12, N2, T2);
  luzes(-1.6, -64, 1.6, -12, T2, 4);
  // nicho do fim do corredor (extintor, quadro de luz)
  extintor(1.3, N2, -63.6);
  vis(-1.5, N2 + 1.2, -63.0, -1.46, N2 + 2.0, -62.4, 0xc8cbc0);
  tatil(-0.2, -63.8, 0.2, -12, N2, 0);

  for (const [zMax, nO, tO, nL, tL] of salasA) {
    const z1 = zMax - 10, z2 = zMax;
    const c = zMax - 2;
    for (const [lado, nome, tipo] of [[-1, nO, tO], [1, nL, tL]]) {
      const xa = lado < 0 ? -12 : 1.6, xb = lado < 0 ? -1.6 : 12;
      if (tipo === 'sala') salaDeAula(xa, z1, xb, z2, N2, '-z');
      else laboratorioInformatica(xa, z1, xb, z2, N2, '-z');
      luzes(xa, z1, xb, z2, T2, 3.4, true);
      zona(nome.replace('LAB.', 'Lab.').replace('INFORMÁTICA', 'Informática').replace('SALA', 'Sala'), xa, N2 - 0.1, z1, xb, T2, z2);
      // placa "bandeira" verde em cima da porta (como nas fotos)
      placa(nome.replace('INFORMÁTICA ', 'INF. '), lado * 1.6 - lado * 0.45, N2 + 2.55, c + 0.75, 'z', 0.8, 0.34, 0);
      // piso tátil em "H" na frente da porta
      tatil(lado < 0 ? -1.5 : 0.2, c - 0.2, lado < 0 ? -0.2 : 1.5, c + 0.2, N2, 1);
      tatil(lado < 0 ? -1.5 : 1.0, c - 0.6, lado < 0 ? -1.0 : 1.5, c + 0.6, N2, 3);
    }
  }
  // mesas e cadeiras empilhadas no corredor (foto 1 e 2)
  for (const lado of [-1, 1]) {
    for (let z = -31.3; z < -26.5; z += 0.7) {
      const Q = quadro(lado * 1.2, z, 0, lado);
      Q.box(-0.3, N2 + 0.72, -0.25, 0.3, N2 + 0.76, 0.25, COR.tampo, NS);
      Q.box(-0.28, N2, -0.02, -0.25, N2 + 0.72, 0.02, COR.estrutura, NS);
      Q.box(0.25, N2, -0.02, 0.28, N2 + 0.72, 0.02, COR.estrutura, NS);
      // carteira de cabeça para baixo em cima
      Q.box(-0.3, N2 + 0.76, -0.25, 0.3, N2 + 0.8, 0.25, COR.tampoEscuro, NS);
      Q.box(-0.28, N2 + 0.8, -0.02, -0.25, N2 + 1.5, 0.02, COR.estrutura, NS);
      Q.box(0.25, N2 + 0.8, -0.02, 0.28, N2 + 1.5, 0.02, COR.estrutura, NS);
      Q.box(-0.3, N2 + 1.45, -0.2, 0.3, N2 + 1.5, 0.2, COR.azul, NS);
      bloqueio(lado * 1.2 - 0.3, N2, z - 0.3, lado * 1.2 + 0.3, N2 + 1.5, z + 0.3);
    }
    cadeira(quadro(lado * 0.75, -26.2, lado, 0), 0, 0, N2);
    cadeira(quadro(lado * 0.8, -31.8, 0, 1), 0, 0, N2);
  }
  // cadeira branca e azul perto da Sala 05/06 (foto 3 e 4)
  cadeira(quadro(-1.15, -17.5, 0, -1), 0, 0, N2, COR.branco);
  cadeira(quadro(-1.15, -19.2, 0, -1), 0, 0, N2);
  mochila(1.2, N2, -15.5);
  lixeira(1.25, N2, -36.5, 0x9c6b4a);
  lixeira(-1.25, N2, -46.5, 0x9c6b4a);

  // ---------- CORREDOR DA BIBLIOTECA (leste) ----------
  piso(14, -21.2, 52, -7.8, N2, COR.granilite);
  piso(14, -7.8, 48, 2, N2, COR.granilite);
  forro(14, -21.2, 52, -7.8, T2);
  forro(14, -7.8, 48, 2, T2);
  zona('Corredor da biblioteca', 14, N2 - 0.1, -11.2, 52, T2, -7.8);
  luzes(14, -11.2, 52, -7.8, T2, 3.8, true);
  const norte = [[14, 24, 'SALA 07', 'sala'], [24, 34, 'SALA 08', 'sala'], [34, 46, 'BIBLIOTECA', 'bib'], [46, 52, 'ALMOXARIFADO', 'almox']];
  const sul = [[14, 20, 'WC FEMININO', 'wc'], [20, 23, 'WC PcD FEM.', 'wcpcd'], [23, 36, 'SALA DOS PROF.', 'prof'], [36, 48, 'LAB. CIÊNCIAS', 'cien']];
  parede('x', -11.2, 14, 52, N2, T2, norte.map(([a]) => ({ c: a + 2, l: 1.0, tipo: 'porta', folha: -1 })));
  parede('x', -7.8, 14, 48, N2, T2, sul.map(([a, b]) => ({ c: Math.min(a + 2, (a + b) / 2), l: 1.0, tipo: 'porta', folha: 1 })));
  parede('x', -7.8, 48, 52, N2, T2);
  parede('z', 52, -21.2, -7.8, N2, T2, [{ c: -9.5, l: 1.8, tipo: 'janela' }]);
  parede('z', 14, -21.2, -11.2, N2, T2);
  parede('z', 14, -7.8, 0, N2, T2);
  const janN = [], janS = [];
  for (const [a, b] of norte) janN.push(...janelas(a, b, 3.3, 2.0));
  for (const [a, b, , t] of sul) janS.push(...(t.startsWith('wc') ? janelas(a, b, 3, 1.0, { peitoril: 1.9, topo: 2.6 }) : janelas(a, b, 3.3, 2.0)));
  parede('x', -21.2, 14, 52, N2, T2, janN);
  parede('x', 2, 14, 48, N2, T2, janS);
  for (const x of [24, 34, 46]) parede('z', x, -21.2, -11.2, N2, T2);
  for (const x of [20, 23, 36]) parede('z', x, -7.8, 2, N2, T2);
  parede('z', 48, -7.8, 2, N2, T2);
  // nicho do fim do corredor (foto do quadro de luz e extintor)
  vis(51.86, N2 + 1.0, -10.6, 51.9, N2 + 1.9, -10.0, 0xb8bdb0);
  extintor(51.6, N2, -8.2);
  tatil(14, -9.7, 51.8, -9.3, N2, 0);
  for (const [a, b, nome, tipo] of norte) {
    const z1 = -21.2, z2 = -11.2;
    if (tipo === 'sala') salaDeAula(a, z1, b, z2, N2, '+x');
    else if (tipo === 'bib') biblioteca(a, z1, b, z2, N2, '+x');
    else almoxarifado(a, z1, b, z2, N2, '+x');
    luzes(a, z1, b, z2, T2, 3.4, true);
    zona(nome[0] + nome.slice(1).toLowerCase(), a, N2 - 0.1, z1, b, T2, z2);
    placa(nome, a + 2 + 0.75, N2 + 2.55, -11.2 - 0.45 + 0.9, 'x', 0.8, 0.34, 0);
    tatil(a + 1.8, -11.1, a + 2.2, -9.7, N2, 1);
    lixeira(a + 3.2, N2, -10.9, 0xb5651d);
  }
  for (const [a, b, nome, tipo] of sul) {
    const z1 = -7.8, z2 = 2;
    const c = Math.min(a + 2, (a + b) / 2);
    if (tipo === 'prof') salaProfessores(a, z1, b, z2, N2, '+x');
    else if (tipo === 'cien') laboratorioCiencias(a, z1, b, z2, N2, '+x');
    luzes(a, z1, b, z2, T2, 3.3, true);
    zona(nome.replace('FEM.', 'Feminino').replace('PROF.', 'Professores'), a, N2 - 0.1, z1, b, T2, z2);
    placa(nome, c + 0.75, N2 + 2.55, -7.8 - 0.55, 'x', 0.8, 0.34, 0);
    tatil(c - 0.2, -9.3, c + 0.2, -7.9, N2, 1);
  }
  // banheiro feminino: cabines
  for (let i = 0; i < 3; i++) {
    const x0 = 14 + i * 1.7;
    cx(x0 + 1.65, N2, 0.3, x0 + 1.7, N2 + 2.0, 2, COR.granito);
    cx(x0, N2, 0.3, x0 + 0.35, N2 + 2.0, 0.35, COR.granito);
    cx(x0 + 1.15, N2, 0.3, x0 + 1.65, N2 + 2.0, 0.35, COR.granito);
    cx(x0 + 1.1, N2 + 0.1, -0.4, x0 + 1.14, N2 + 1.95, 0.3, 0x7f8790);
    cx(x0 + 0.6, N2, 1.4, x0 + 1.1, N2 + 0.45, 1.9, COR.branco);
  }
  cx(14.15, N2, -6.5, 14.6, N2 + 0.85, -3.0, COR.granito);
  vis(14.11, N2 + 1.2, -6.5, 14.13, N2 + 2.1, -3.0, 0xcfd8dc, 'basico');
  cx(19.4, N2, -7.5, 19.8, N2 + 0.7, -7.1, COR.vermelho);
  cx(22.2, N2, 1.2, 22.85, N2 + 0.45, 1.85, COR.branco);

  // ---------- TERRAÇO (leste, foto do final do vídeo) ----------
  piso(14, 2, 40, 22, N2, COR.concreto);
  zona('Terraço', 14, N2 - 0.1, 2, 40, N2 + 4, 22);
  const mureta = (x1, z1, x2, z2) => {
    cx(x1, N2, z1, x2, N2 + 0.45, z2, COR.muro);
    vis(x1, N2 + 1.05, z1, x2, N2 + 1.1, z2, 0x5f6368);
    bloqueio(x1, N2, z1, x2, N2 + 1.6, z2);
    const horiz = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const de = horiz ? x1 : z1, ate = horiz ? x2 : z2;
    for (let p = de; p <= ate; p += 0.25) {
      if (horiz) vis(p, N2 + 0.45, z1 + 0.05, p + 0.03, N2 + 1.05, z1 + 0.08, 0x5f6368);
      else vis(x1 + 0.05, N2 + 0.45, p, x1 + 0.08, N2 + 1.05, p + 0.03, 0x5f6368);
    }
  };
  mureta(14, 21.85, 40, 22);
  mureta(39.85, 2, 40, 21.85);
  mureta(14, 20.05, 14.15, 21.85);
  // canteiros com árvores pequenas
  for (const [x, z] of [[20, 9], [30, 9], [24, 16.5], [34, 16]]) {
    cx(x - 1.1, N2, z - 1.1, x + 1.1, N2 + 0.6, z + 1.1, 0x7b7f86);
    vis(x - 1.0, N2 + 0.6, z - 1.0, x + 1.0, N2 + 0.62, z + 1.0, 0x6b4f3a);
    arvore(x, N2 + 0.6, z, 0.7);
  }
  for (const [x, z] of [[16, 21], [19, 21], [36, 21], [39, 18], [39, 12], [39, 5]]) vaso(x, N2, z, 0.9);
  // mesa preta com cadeiras
  mesa(quadro(0, 0, 1, 0), 27, 3.4, 28.4, 4.4, N2, 0.75, COR.preto, COR.preto);
  cadeira(quadro(26.5, 3.9, 0, 1), 0, 0, N2, COR.preto);
  cadeira(quadro(28.9, 3.9, 0, -1), 0, 0, N2, COR.preto);
  // condensadoras de ar-condicionado (esconderijos)
  arCondicionado(16, 2.15, 17, 2.6, N2);
  arCondicionado(32, 2.15, 33, 2.6, N2);
  arCondicionado(37, 2.15, 38, 2.6, N2);
  vis(22, N2, 12, 23.6, N2 + 0.02, 13.2, 0xe0ddd5); // pano no chão
  cx(14.2, N2, 14, 16.4, N2 + 0.45, 14.6, 0x8a8f96);  // banco

  // ---------- CORREDOR DAS JANELAS (oeste, foto com alunos sentados) ----------
  piso(-40, 8.2, -14, 11.8, N2, COR.granilite);
  forro(-40, 8.2, -14, 11.8, T2);
  // teto do auditório (laje) dos dois lados do corredor
  piso(-34, 0, -14, 8.2, N2, 0xd9d7d0);
  piso(-34, 11.8, -14, 20, N2, 0xd9d7d0);
  vis(-34, 3.64, 8.2, -14, 3.7, 11.8, 0xd8d2c8);
  zona('Corredor das janelas', -40, N2 - 0.1, 8.2, -14, T2, 11.8);
  parede('x', 8.2, -40, -14, N2, T2, janelas(-40, -14, 3.0, 2.1));
  parede('x', 11.8, -40, -14, N2, T2, janelas(-40, -14, 3.0, 2.1));
  luzes(-40, 8.2, -14, 11.8, T2, 4, false);
  tatil(-40, 9.8, -14, 10.2, N2, 0);
  vis(-27.05, N2 + 2.6, 9.9, -26.95, T2, 10.1, COR.aluminio);
  placa('SALA DE APOIO  ·  TERRAÇO', -27, N2 + 2.5, 10, 'x', 2.8, 0.34, 0, '#ffffff', '#2b2b2b');
  // cartaz de trabalho escolar no chão e mochilas
  vis(-22, N2, 10.8, -20.6, N2 + 0.02, 11.6, 0xb08a5a);
  mochila(-19, N2, 11.5, 0x16a085); mochila(-30, N2, 8.5, 0xc0392b); mochila(-33, N2, 11.5);
  vis(-16, N2 + 1.4, 11.66, -15.0, N2 + 2.2, 11.68, 0xf1c40f, 'basico');

  // ---------- SALA DE APOIO (painel de vidro com faixas verdes) ----------
  piso(-50, 4, -40, 16, N2, COR.granilite);
  forro(-50, 4, -40, 16, T2);
  zona('Sala de apoio', -50, N2 - 0.1, 4, -40, T2, 16);
  luzes(-50, 4, -40, 16, T2, 3.5, true);
  parede('z', -40, 4, 8.2, N2, T2);
  parede('z', -40, 11.8, 16, N2, T2);
  parede('x', 4, -50, -40, N2, T2, janelas(-50, -40, 3.3, 2.0));
  parede('z', -50, 4, 16, N2, T2, janelas(4, 16, 3.5, 2.0));
  parede('x', 16, -50, -40, N2, T2, [{ c: -45, l: 1.2, tipo: 'porta', folha: -1, corFolha: 0xd6d2c4 }]);
  // divisória de vidro com faixas verdes
  cx(-45.04, N2, 4.1, -44.96, T2, 8.2, COR.vidro, { mat: 'vidro' });
  for (const y of [N2 + 0.6, N2 + 1.1, N2 + 1.6]) vis(-45.06, y, 4.1, -44.94, y + 0.12, 8.2, 0x39b54a);
  extintor(-44.7, N2, 8.5);
  extintor(-40.4, N2, 12.3);
  vis(-40.13, N2 + 2.3, 12.8, -40.11, N2 + 2.6, 13.4, COR.verde, 'basico');
  armarioAberto(quadro(-49.2, 13, 0, -1), N2, COR.armario);
  armarioFechado(quadro(0, 0, 1, 0), -49.8, 9, -49.2, 10.5, N2);
  mesa(quadro(0, 0, 1, 0), -48, 5, -46, 6, N2, 0.76, COR.branco);
  cadeira(quadro(-47, 6.5, 0, 1), 0, 0, N2);
  for (let i = 0; i < 3; i++) cx(-43.5 + i * 0.95, N2, 14.8, -42.6 + i * 0.95, N2 + 0.6 + (i % 2) * 0.55, 15.7, 0xc89b63);
  placa('SAÍDA ➜', -44.2, N2 + 2.55, 15.87, 'z', 0.8, 0.26, -1);

  // ---------- TERRAÇO OESTE (corredor externo, final do vídeo 5) ----------
  piso(-50, 16, -34, 24, N2, COR.concreto);
  zona('Corredor externo', -50, N2 - 0.1, 16, -34, N2 + 4, 24);
  parede('x', 16, -40, -34, N2, T2, [], { semBarra: true, corCima: COR.muro });
  parede('z', -50, 16, 24, N2, T2, [], { semBarra: true, corCima: COR.muro });
  mureta(-50, 23.85, -34, 24);
  mureta(-34.15, 16, -34, 23.85);
  vis(-46, N2 + 0.5, 16.11, -45.98, T2, 16.13, 0x6d4c41); // cano
  vis(-37.5, N2 + 0.5, 16.11, -37.48, T2, 16.13, 0x6d4c41);
  arCondicionado(-49.8, 18, -49.35, 19, N2);
  arCondicionado(-49.8, 20.5, -49.35, 21.5, N2);
  cadeira(quadro(-36.5, 22.2, 0, -1), 0, 0, N2);
  vis(-42.4, N2, 18.8, -41.6, N2 + 0.02, 19.6, 0x4e4e4e); // ralo
  vis(-41.6, N2, 19.2, -41.0, N2 + 0.02, 19.5, 0xa0303a); // mancha vermelha
  cx(-44, N2, 21.4, -42.6, N2 + 1.0, 23.4, 0x7b7f86); // caixa de concreto

  // ------------------------------------------------------------------
  //  PONTOS DE NASCIMENTO
  // ------------------------------------------------------------------
  const nascer = [];
  for (let x = -5.5; x <= 5.6; x += 1.6) for (let z = 7.5; z <= 13.6; z += 1.5) nascer.push([x, 0.05, z]);
  const spawns = {
    lobby: nascer,
    escondidos: nascer,
    pegador: [[0, 0.05, 30]], // na praça, olhando para a entrada
  };

  return { caixas, placas, arvores, zonas, spawns, limites: { min: [-70, -30, -90], max: [80, 40, 60] } };
}
