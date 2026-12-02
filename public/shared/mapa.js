// =====================================================================
//  MAPA DA ESCOLA (usado pelo SERVIDOR e pelo NAVEGADOR)
//
//  Tudo é feito de CAIXAS (paredes, chão, mesas, cadeiras...).
//  Unidade: 1 = 1 metro.  Eixos:  X = leste(+)/oeste(-)
//                                 Z = sul/frente(+)/norte/fundo(-)
//                                 Y = altura
//
//  ENTRADA = 2º ANDAR (y = 0): a entrada da escola fica no MESMO nível
//        do 2º andar. Praça da frente, HALL DE ENTRADA (pé-direito duplo,
//        fachada de vidro, recepção, auditório), banheiros, corredor das
//        salas e laboratórios, corredor do Departamento de Ensino,
//        corredor das janelas, sala de apoio e os terraços.
//  3º ANDAR  (y = 4): mezanino em volta do vão do hall (sobe pela escada
//        do hall). Vai crescer quando chegar o vídeo do 3º andar.
//  CANTINA  (y = -4): desce pela escada ao lado dos banheiros.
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

  const P = 0;       // piso do nível da entrada (= 2º andar)
  const TP = 3.2;    // forro dos corredores e salas desse nível
  const N3 = 4;      // piso do 3º andar (mezanino)
  const T3 = 7.2;    // forro do 3º andar / teto do hall
  const NC = -4;     // piso da cantina
  const TC = -0.6;   // forro da cantina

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

  // Escritório (secretaria, coordenação): mesas com computador e armários
  function escritorio(x1, z1, x2, z2, y, ladoQuadro) {
    const { Q, W, D } = quadroDaSala(x1, z1, x2, z2, ladoQuadro);
    // balcão de atendimento perto da porta (fundo da sala)
    Q.box(-W / 2 + 0.2, y, D - 2.6, 0.5, y + 1.05, D - 2.0, COR.armarioMadeira);
    for (const [u, v] of [[-2.8, 1.2], [0.2, 1.2], [2.8, 1.2], [-2.8, 4.0], [2.8, 4.0]]) {
      if (Math.abs(u) > W / 2 - 1 || v > D - 3) continue;
      mesa(Q, u - 0.8, v - 0.4, u + 0.8, v + 0.4, y, 0.76, COR.tampo);
      monitor(Q.sub(u, v - 0.15, 2), 0, 0, y + 0.76);
      cadeira(Q.sub(u, v + 0.8, 0), 0, 0, y, COR.preto);
    }
    for (let u = -W / 2 + 0.2; u < -W / 2 + 3; u += 0.95) armarioFechado(Q, u, 0.15, u + 0.9, 0.65, y, 2.0);
    armarioAberto(Q.sub(W / 2 - 0.8, 0.65, 0), y, COR.armario);
    const [vx, vz] = Q.p(W / 2 - 0.5, D - 0.6);
    vaso(vx, y, vz, 0.8);
  }

  // Cantina: balcão, vitrine de salgados, cozinha e mesas
  function cantina(x1, z1, x2, z2, y) {
    const zb = z1 + 2.6;
    cx(x1 + 3, y, zb - 0.4, x2 - 5, y + 1.05, zb + 0.4, COR.madeira);           // balcão
    cx(x1 + 2.9, y + 1.05, zb - 0.45, x2 - 4.9, y + 1.1, zb + 0.45, COR.granito);
    cx(x1 + 4, y + 1.1, zb - 0.3, x1 + 8, y + 1.6, zb + 0.3, COR.vidro, { mat: 'vidro' }); // vitrine
    vis(x1 + 4.2, y + 1.11, zb - 0.2, x1 + 7.8, y + 1.25, zb + 0.2, 0xe0a050);   // salgados :)
    vis(x1 + 10, y + 1.1, zb - 0.2, x1 + 10.4, y + 1.5, zb + 0.2, 0x2c3e50);     // caixa registradora
    // cozinha (atrás do balcão)
    for (let i = 0; i < 2; i++) cx(x1 + 0.2 + i * 0.9, y, z1 + 0.2, x1 + 1.0 + i * 0.9, y + 2.0, z1 + 0.9, 0xe8e8e8);
    cx(x1 + 3, y, z1 + 0.15, x1 + 7, y + 0.9, z1 + 0.8, 0xbfc5ca);                 // pia/bancada
    cx(x1 + 8, y, z1 + 0.15, x1 + 9, y + 0.9, z1 + 0.8, 0x3d3d3d);                 // fogão
    cx(x2 - 4.5, y, z1 + 0.15, x2 - 3.3, y + 1.9, z1 + 0.85, COR.vermelho);       // geladeira de bebidas
    vis(x2 - 4.4, y + 0.2, z1 + 0.86, x2 - 3.4, y + 1.8, z1 + 0.88, 0xa9d8ff, 'basico');
    placa('CANTINA', (x1 + x2) / 2 - 2, y + 2.55, z1 + 0.13, 'z', 3.0, 0.6, 1, '#d35400', '#ffffff');
    placa('SALGADOS · SUCOS · LANCHES', (x1 + x2) / 2 + 3.5, y + 2.55, z1 + 0.13, 'z', 3.4, 0.4, 1, '#2b2b2b', '#ffcc00');
    // mesas com 4 cadeiras
    for (const mx of [x1 + 3, x1 + 7, x1 + 11, x1 + 15, x1 + 19]) {
      for (const mz of [z1 + 7.5, z1 + 11, z1 + 14.5]) {
        if (mx > x2 - 2 || mz > z2 - 1.5) continue;
        if (mx > x2 - 7 && mz > z2 - 5) continue; // deixa livre o pé da escada
        mesa(quadro(0, 0, 1, 0), mx - 0.6, mz - 0.4, mx + 0.6, mz + 0.4, y, 0.76, 0xf0f0f0);
        for (const dx of [-0.32, 0.32]) {
          cadeira(quadro(mx + dx, mz - 0.75, -1, 0), 0, 0, y, 0xe67e22);
          cadeira(quadro(mx + dx, mz + 0.75, 1, 0), 0, 0, y, 0xe67e22);
        }
      }
    }
    for (const [lx, lz] of [[x1 + 0.5, z2 - 0.6], [x2 - 0.5, z1 + 4], [x1 + 0.5, z1 + 4]]) lixeira(lx, y, lz, 0x27ae60);
    for (const [px, pz] of [[(x1 + x2) / 2 - 4, (z1 + z2) / 2 + 1], [(x1 + x2) / 2 + 4, (z1 + z2) / 2 + 1]]) {
      cx(px - 0.3, y, pz - 0.3, px + 0.3, TC, pz + 0.3, COR.coluna);
    }
  }

  // Guarda-corpo de barras brancas (igual ao das fotos do mezanino)
  function guardaBarras(x1, z1, x2, z2, y) {
    const horiz = x2 - x1 > z2 - z1;
    vis(x1, y + 1.0, z1, x2, y + 1.06, z2, COR.branco);
    vis(x1, y + 0.08, z1, x2, y + 0.12, z2, COR.branco);
    const de = horiz ? x1 : z1, ate = horiz ? x2 : z2;
    for (let p = de; p <= ate; p += 0.16) {
      if (horiz) vis(p, y, z1, p + 0.03, y + 1.0, z2, COR.branco);
      else vis(x1, y, p, x2, y + 1.0, p + 0.03, COR.branco);
    }
    bloqueio(x1, y, z1, x2, y + 1.5, z2);
  }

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

  // ==================================================================
  //  TERRENO
  // ==================================================================
  // Gramado com um "buraco" embaixo da cantina (que fica abaixo do chão)
  const G = (x1, z1, x2, z2) => cx(x1, -0.4, z1, x2, -0.02, z2, COR.grama);
  G(-90, 0.2, 100, 80);
  G(-90, -100, 100, -27);
  G(-90, -27, -12, 0.2);
  G(14.6, -27, 100, 0.2);

  // ---------- PRAÇA DA FRENTE ----------
  piso(-34, 20, 14, 26, 0, COR.calcada);
  piso(14, 22, 40, 26, 0, COR.calcada);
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
  grade('z', -34, 20, 46);
  grade('z', 40, 22, 46);

  for (const [x, z, s] of [[-28, 30, 1.1], [-22, 41, 1], [-14, 30, 0.9], [-11, 42, 1.2], [10, 42, 1], [15, 30, 1.1],
                           [24, 41, 1.2], [31, 30, 1], [36, 42, 0.9], [-30, 43, 1], [-20, 29, 0.8], [26, 29, 0.9]]) arvore(x, 0, z, s);
  for (const x of [-30, -26, -22, -18, 18, 22, 26, 30, 34]) arbusto(x, 0, 27.3, 0.9 + rnd() * 0.3);
  for (const x of [-8, 8]) for (const z of [29, 40]) arbusto(x, 0, z, 1);
  for (const [x, z] of [[-6, 32], [6, 32], [-6, 39], [6, 39], [-18, 38.5], [18, 38.5]]) {
    cx(x - 0.9, 0, z - 0.25, x + 0.9, 0.45, z + 0.25, 0x8a8f96);
    cx(x - 0.9, 0.45, z - 0.25, x + 0.9, 0.5, z + 0.25, 0xa0703c, { solido: false });
  }
  for (const [x, cor] of [[-8, 0x009c3b], [-9.5, 0xffdf00], [-11, 0x2e9e4f]]) {
    cx(x - 0.06, 0, 22.5 - 0.06, x + 0.06, 9, 22.5 + 0.06, 0xdcdcdc);
    vis(x + 0.06, 7.6, 22.48, x + 1.4, 8.6, 22.52, cor);
  }
  cx(-4, 3.5, 20, 4, 3.75, 23, COR.parede); // marquise
  placa(titulo, 0, 4.4, 20.25, 'z', 7, 1.0, 1, '#1f7a3d', '#ffffff');

  // ==================================================================
  //  HALL DE ENTRADA (vídeo da entrada + fotos do hall)
  //  Pé-direito duplo: o vão central vai até o teto do 3º andar.
  // ==================================================================
  piso(-14, 0, 14, 20, P, COR.pisoClaro);
  zona('Hall de entrada', -14, -1, 0, 14, 3.9, 20);

  // fachada de vidro (frente da escola) com porta de vidro
  cx(-14, 0, 19.96, -3, 4, 20.04, COR.vidro, { mat: 'vidro' });
  cx(3, 0, 19.96, 14, 4, 20.04, COR.vidro, { mat: 'vidro' });
  cx(-3, 3, 19.96, 3, 4, 20.04, COR.vidro, { mat: 'vidro' });
  cx(-14, 4, 19.96, 14, T3, 20.04, COR.vidro, { mat: 'vidro' });
  for (let x = -14; x <= 14.01; x += 2.75) {
    const y0 = Math.abs(x) < 3.1 ? 3 : 0;
    vis(x - 0.08, y0, 19.88, x + 0.08, T3, 20.12, COR.coluna);
  }
  for (const x of [-3, 3]) vis(x - 0.1, 0, 19.86, x + 0.1, 3, 20.14, COR.coluna);
  vis(-14, 2.95, 19.9, 14, 3.05, 20.1, COR.aluminio);
  vis(-14, 3.7, 19.86, 14, 4.25, 20.14, COR.coluna); // viga cinza da fachada
  tatil(-0.2, 12, 0.2, 20, P, 0);
  tatil(-1, 18.4, 1, 19.6, P, 3);

  // paredes do hall (nível da entrada)
  parede('z', -14, 0, 20, P, N3, [
    { c: 2, l: 3.8, tipo: 'vao', h: 3.0 },     // corredor das janelas
    { c: 15, l: 3, tipo: 'vao', h: 2.7 },      // auditório
  ]);
  parede('z', 14, 0, 20, P, N3, [{ c: 17, l: 2.0, tipo: 'vao', h: 2.4 }]); // porta do terraço
  parede('x', 0, -14, 14, P, N3, [
    { c: 1.2, l: 14.4, tipo: 'vao', h: 3.2 },  // passagem para os banheiros e corredores
    { c: 10.5, l: 4.2, tipo: 'vao', h: 3.2 },  // escada que desce para a cantina
  ]);
  // porta de vidro do auditório + placa
  vis(-14.12, 0, 13.5, -13.88, 2.7, 13.58, 0x1f5f35);
  vis(-14.12, 0, 16.42, -13.88, 2.7, 16.5, 0x1f5f35);
  vis(-14.12, 2.62, 13.5, -13.88, 2.7, 16.5, 0x1f5f35);
  cx(-13.5, 0, 16.42, -12.45, 2.6, 16.47, COR.vidro, { mat: 'vidro' });
  placa('AUDITÓRIO', -13.87, 3.2, 15, 'x', 2.0, 0.45, 1);
  // porta do terraço (vidro)
  vis(13.88, 0, 15.95, 14.12, 2.45, 16.05, COR.aluminio);
  vis(13.88, 0, 17.95, 14.12, 2.45, 18.05, COR.aluminio);
  vis(13.88, 2.4, 16, 14.12, 2.48, 18, COR.aluminio);
  placa('TERRAÇO', 13.86, 2.8, 17, 'x', 1.2, 0.3, -1);
  placa('ESCADA ↓ CANTINA', 10.5, 3.45, 0.13, 'z', 2.2, 0.3, 1);
  // elevador
  vis(12.75, 0, 0.1, 13.85, 2.1, 0.14, 0xc7ccd1);
  vis(13.29, 0, 0.14, 13.31, 2.1, 0.15, 0x7f8c8d);

  // colunas cinza do hall
  for (const [x, z] of [[-7, 6], [7, 6], [-7, 15], [7, 15], [-7, 10.5], [7, 10.5]]) cx(x - 0.4, 0, z - 0.4, x + 0.4, T3, z + 0.4, COR.coluna);

  // ---------- ESCADA DO HALL: sobe para o 3º andar ----------
  // (degraus cinza-escuros e corrimão branco, como na foto)
  for (let i = 1; i <= 16; i++) {
    const za = 6.0 + 0.4 * (16 - i), zb = za + 0.4;
    cx(8.6, 0, za, 12.4, i * 0.25, zb, i % 2 ? 0x55585e : 0x5d6066);
    vis(8.6, i * 0.25, za, 12.4, i * 0.25 + 0.01, za + 0.05, 0xb0b5ba);
    for (const xs of [8.5, 12.45]) {
      vis(xs, i * 0.25, za + 0.18, xs + 0.05, i * 0.25 + 1.0, za + 0.22, COR.branco);
      vis(xs, i * 0.25 + 0.95, za - 0.02, xs + 0.05, i * 0.25 + 1.0, zb + 0.02, COR.branco);
    }
  }
  bloqueio(8.45, 0, 6.0, 8.6, 5.3, 12.4);
  bloqueio(12.4, 0, 6.0, 12.55, 5.3, 12.4);
  tatil(8.6, 12.4, 12.4, 13.0, P, 2);
  // painel "O CAMPUS TÁ ON!" ao lado da escada
  cx(7.6, 0, 10.9, 8.4, 3.0, 12.6, COR.parede);
  placa('O CAMPUS TÁ ON!', 7.58, 1.7, 11.75, 'x', 1.6, 1.0, -1, '#f4b942', '#1f5f35');
  zona('Escada do hall', 8.4, -1, 6, 12.6, 5, 13);

  // ---------- 3º ANDAR: mezanino em volta do vão ----------
  piso(-14, 0, 14, 6, N3, COR.pisoClaro);
  piso(-14, 15, 14, 20, N3, COR.pisoClaro);
  piso(-14, 6, -7, 15, N3, COR.pisoClaro);
  // forro branco embaixo do mezanino
  vis(-14, 3.66, 0, 14, 3.7, 6, COR.forro);
  vis(-14, 3.66, 15, 14, 3.7, 20, COR.forro);
  vis(-14, 3.66, 6, -7, 3.7, 15, COR.forro);
  luzes(-14, 0, 14, 6, 3.66, 4, true);
  luzes(-14, 15, 14, 20, 3.66, 4.5, true);
  luzes(-14, 6, -7, 15, 3.66, 3.5, true);
  // vigas brancas embaixo do guarda-corpo (como nas fotos)
  vis(-6.6, 3.05, 5.82, 8.6, 3.7, 6.0, COR.branco);
  vis(-6.6, 3.05, 15.0, 6.6, 3.7, 15.18, COR.branco);
  vis(7.4, 3.05, 15.0, 14, 3.7, 15.18, COR.branco);
  vis(-7.18, 3.05, 6.4, -7.0, 3.7, 14.6, COR.branco);
  guardaBarras(-6.6, 5.9, 6.6, 6.0, N3);
  guardaBarras(7.4, 5.9, 8.45, 6.0, N3);
  guardaBarras(12.55, 5.9, 14, 6.0, N3);
  guardaBarras(-6.6, 15.0, 6.6, 15.1, N3);
  guardaBarras(7.4, 15.0, 14, 15.1, N3);
  guardaBarras(-7.1, 6.4, -7.0, 10.1, N3);
  guardaBarras(-7.1, 10.9, -7.0, 14.6, N3);
  vis(-6.65, 3.15, 15.18, 6.65, 3.7, 15.26, COR.bege); // faixa bege pendurada
  zona('Mezanino (3º andar)', -14, 3.9, 0, 14, T3 + 1, 20);
  parede('z', -14, 0, 20, N3, T3);
  parede('z', 14, 0, 20, N3, T3);
  parede('x', 0, -14, 14, N3, T3);
  forro(-14, 0, 14, 20, T3);
  luzes(-14, 0, 14, 20, T3, 4.5, true);
  // portas do 3º andar (fechadas por enquanto: falta o vídeo do 3º andar)
  const portaFechada = (eixo, fixo, c, lado) => {
    if (eixo === 'x') {
      vis(c - 0.55, N3, fixo + lado * 0.1, c + 0.55, N3 + 2.2, fixo + lado * 0.14, COR.madeira);
      vis(c - 0.63, N3, fixo + lado * 0.1, c + 0.63, N3 + 2.28, fixo + lado * 0.12, COR.batente);
    } else {
      vis(fixo + lado * 0.1, N3, c - 0.55, fixo + lado * 0.14, N3 + 2.2, c + 0.55, COR.madeira);
      vis(fixo + lado * 0.1, N3, c - 0.63, fixo + lado * 0.12, N3 + 2.28, c + 0.63, COR.batente);
    }
  };
  portaFechada('x', 0, -10, 1); portaFechada('x', 0, -3, 1); portaFechada('x', 0, 4, 1);
  portaFechada('z', -14, 3, 1); portaFechada('z', -14, 17, 1);
  portaFechada('z', 14, 2.5, -1); portaFechada('z', 14, 17.5, -1);
  placa('DEPARTAMENTO DE ADMINISTRAÇÃO', 0.5, N3 + 2.7, 0.13, 'z', 4.2, 0.45, 1);
  for (const x of [-11, -3, 4.5]) cx(x, N3, 18.6, x + 2.2, N3 + 0.45, 19.4, 0x8a8f96);
  sofa(quadro(-12.5, 3.0, 0, -1), -1.1, 1.1, N3, 0x34495e);
  sofa(quadro(12.5, 3.0, 0, 1), -1.1, 1.1, N3, 0x34495e);
  vaso(-13.2, N3, 13.5); vaso(-13.2, N3, 1); vaso(6, N3, 1); vaso(13.2, N3, 19);
  lixeira(-8, N3, 19.3); lixeira(9, N3, 19.3, 0x2e7d32);
  mochila(-12.5, N3, 15.8, 0x8e44ad);
  extintor(-13.7, N3, 7.5);

  // ---------- móveis do hall (entrada) ----------
  // recepção com tapete escuro (vídeo da entrada)
  vis(-6, P, 14.8, -0.5, P + 0.015, 19.2, 0x2b2422);
  cx(-4.6, P, 15.8, -1.6, 0.85, 16.6, COR.bege);
  vis(-4.6, 0.3, 16.6, -1.6, 0.85, 16.62, 0xf5f0e1);
  placa('RECEPÇÃO', -3.1, 0.55, 16.63, 'z', 1.4, 0.26, 1, '#f5f0e1', '#3b2f2f');
  cadeira(quadro(-3.1, 15.2, -1, 0), 0, 0, P, COR.preto);
  // quadro "BEM-VINDOS" com a árvore de borboletas
  cavalete(3.5, 14.2, 'z', 0xffffff);
  placa('BEM-VINDOS', 3.5, 1.6, 14.24, 'z', 0.9, 0.22, 1, '#ffffff', '#2b2b2b');
  cavalete(-3.8, 4.2, 'z', 0xf3c6d3);
  cavalete(3.2, 3.6, 'z', 0xe8d6f0);
  cavalete(-10.5, 9.5, 'x', 0xf7e1b5);
  // vitrines de madeira com trabalhos (foto da saída)
  for (const x of [9.2, 10.6, 12.0]) {
    cx(x, P, 16.4, x + 1.2, 2.0, 16.9, COR.armarioMadeira);
    vis(x + 0.08, 0.3, 16.9, x + 1.12, 1.9, 16.93, 0xd9ecff, 'basico');
  }
  // ar-condicionados portáteis e saco preto (foto)
  cx(6.6, P, 16.0, 7.2, 0.8, 16.5, 0xe9e4d6);
  cx(6.4, P, 16.7, 7.2, 0.7, 17.2, COR.preto);
  arbusto(6.2, P, 17.9, 0.55);
  // sofás embaixo do mezanino oeste
  sofa(quadro(-12.9, 8.6, 0, -1), -1.1, 1.1, P);
  sofa(quadro(-12.9, 12.0, 0, -1), -1.1, 1.1, P);
  // totem verde, hidrante e extintor
  cx(-13.7, 0, 4.6, -13.2, 1.8, 5.1, COR.verde);
  hidrante(-13.88, 6.4, -13.65, 7.1, P);
  extintor(-13.6, 0, 5.8);
  vis(-13.9, 1.9, 8.2, -13.86, 2.8, 9.8, COR.preto, 'basico'); // TV
  vaso(-12.8, 0, 18.8); vaso(12.8, 0, 14.6); vaso(-5, 0, 18.8, 0.8); vaso(5, 0, 18.8, 0.8);
  lixeira(-6, 0, 0.8, 0x1abc9c); lixeira(6.3, 0, 19.2); lixeira(-7.9, 0, 5.4, 0x1abc9c);
  vis(-12.5, 1.1, 0.1, -9.0, 2.4, 0.14, 0x2e9e4f, 'basico');   // mural
  vis(-12.4, 1.2, 0.14, -9.1, 2.3, 0.15, 0xf8f8f0, 'basico');

  // ---------- AUDITÓRIO ----------
  piso(-34, 4, -14, 20, P, COR.carpete);
  zona('Auditório', -34, -1, 4, -14, 3.8, 20);
  const corAud = { corBaixo: 0x6b4f3a, corCima: 0xd8d2c8 };
  parede('z', -34, 4, 20, P, N3, [], corAud);
  parede('x', 20, -34, -14, P, N3, janelas(-34, -14, 4, 1.6, { peitoril: 2.4, topo: 3.3 }), corAud);
  parede('x', 4, -40, -14, P, N3); // parede entre o auditório e o corredor das janelas
  piso(-34, 4, -14, 20, N3, 0xd9d7d0); // laje (teto)
  cx(-34, 0, 5, -29, 0.6, 19, COR.madeira);          // palco
  cx(-29, 0, 7, -28.5, 0.3, 17, COR.batente);        // degrau do palco
  cx(-32.1, 0.6, 7.0, -31.9, 3.7, 17.0, COR.cortina); // cortina (coxia atrás!)
  cx(-30.8, 0.6, 6.0, -29.2, 3.7, 6.15, COR.cortina);
  cx(-30.8, 0.6, 17.85, -29.2, 3.7, 18.0, COR.cortina);
  vis(-29.2, 3.2, 5, -29, 3.7, 19, COR.cortina);
  cx(-33.6, 0.6, 11.4, -32.6, 1.5, 12.6, COR.preto);
  for (let i = 0; i < 9; i++) {
    const xr = -26 + i * 1.1;
    for (const [z1, z2] of [[5.4, 11.2], [12.8, 18.6]]) {
      for (let z = z1 + 0.27; z < z2; z += 0.56) {
        vis(xr - 0.24, 0.38, z - 0.24, xr + 0.2, 0.48, z + 0.24, COR.poltrona);
        vis(xr + 0.18, 0.3, z - 0.24, xr + 0.26, 1.0, z + 0.24, COR.poltrona);
      }
      vis(xr - 0.24, 0, z1, xr + 0.24, 0.38, z2, COR.preto);
      bloqueio(xr - 0.25, 0, z1, xr + 0.2, 0.48, z2);
      bloqueio(xr + 0.18, 0, z1, xr + 0.27, 1.0, z2);
    }
  }
  luzes(-34, 4, -14, 20, 3.7, 4, true);
  placa('SAÍDA ➜', -14.15, 3.0, 9, 'x', 0.9, 0.28, -1);

  // ---------- CORREDOR DAS JANELAS (sai do hall, à esquerda do painel) ----------
  piso(-40, 0, -14, 4, P, COR.granilite);
  forro(-40, 0, -14, 4, TP);
  zona('Corredor das janelas', -40, P - 0.1, 0, -14, TP, 4);
  parede('x', 0, -40, -14, P, TP, janelas(-40, -14, 3.0, 2.1));
  luzes(-40, 0, -14, 4, TP, 4, false);
  tatil(-40, 1.8, -14, 2.2, P, 0);
  vis(-27.05, P + 2.6, 1.9, -26.95, TP, 2.1, COR.aluminio);
  placa('SALA DE APOIO  ·  TERRAÇO', -27, P + 2.5, 2, 'x', 2.8, 0.34, 0, '#ffffff', '#2b2b2b');
  vis(-22, P, 2.8, -20.6, P + 0.02, 3.6, 0xb08a5a);  // cartaz de trabalho no chão
  mochila(-19, P, 3.5, 0x16a085); mochila(-30, P, 0.5, 0xc0392b); mochila(-33, P, 3.5);
  vis(-16, P + 1.4, 3.88, -15.0, P + 2.2, 3.9, 0xf1c40f, 'basico');

  // ---------- SALA DE APOIO (painel de vidro com faixas verdes) ----------
  piso(-50, -4, -40, 8, P, COR.granilite);
  forro(-50, -4, -40, 8, TP);
  zona('Sala de apoio', -50, P - 0.1, -4, -40, TP, 8);
  luzes(-50, -4, -40, 8, TP, 3.5, true);
  parede('z', -40, -4, 0, P, TP);
  parede('z', -40, 4, 8, P, TP);
  parede('x', -4, -50, -40, P, TP, janelas(-50, -40, 3.3, 2.0));
  parede('z', -50, -4, 8, P, TP, janelas(-4, 8, 3.5, 2.0));
  parede('x', 8, -50, -40, P, TP, [{ c: -45, l: 1.2, tipo: 'porta', folha: -1, corFolha: 0xd6d2c4 }]);
  cx(-45.04, P, -3.9, -44.96, TP, 0.2, COR.vidro, { mat: 'vidro' });
  for (const y of [P + 0.6, P + 1.1, P + 1.6]) vis(-45.06, y, -3.9, -44.94, y + 0.12, 0.2, 0x39b54a);
  extintor(-44.7, P, 0.5);
  extintor(-40.4, P, 4.3);
  armarioAberto(quadro(-49.2, 5, 0, -1), P, COR.armario);
  armarioFechado(quadro(0, 0, 1, 0), -49.8, 1, -49.2, 2.5, P);
  mesa(quadro(0, 0, 1, 0), -48, -3, -46, -2, P, 0.76, COR.branco);
  cadeira(quadro(-47, -1.5, 0, 1), 0, 0, P);
  for (let i = 0; i < 3; i++) cx(-43.5 + i * 0.95, P, 6.8, -42.6 + i * 0.95, P + 0.6 + (i % 2) * 0.55, 7.7, 0xc89b63);
  placa('SAÍDA ➜', -44.2, P + 2.55, 7.87, 'z', 0.8, 0.26, -1);

  // ---------- TERRAÇO OESTE (corredor externo) ----------
  piso(-50, 8, -34, 20, P, COR.concreto);
  zona('Corredor externo', -50, P - 0.1, 8, -34, P + 4, 20);
  parede('x', 8, -40, -34, P, TP, [], { semBarra: true, corCima: COR.muro });
  parede('z', -50, 8, 20, P, TP, [], { semBarra: true, corCima: COR.muro });
  const mureta = (x1, z1, x2, z2, y = P) => {
    cx(x1, y, z1, x2, y + 0.45, z2, COR.muro);
    vis(x1, y + 1.05, z1, x2, y + 1.1, z2, 0x5f6368);
    bloqueio(x1, y, z1, x2, y + 1.6, z2);
    const horiz = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const de = horiz ? x1 : z1, ate = horiz ? x2 : z2;
    for (let p = de; p <= ate; p += 0.25) {
      if (horiz) vis(p, y + 0.45, z1 + 0.05, p + 0.03, y + 1.05, z1 + 0.08, 0x5f6368);
      else vis(x1 + 0.05, y + 0.45, p, x1 + 0.08, y + 1.05, p + 0.03, 0x5f6368);
    }
  };
  mureta(-50, 19.85, -34.1, 20);
  vis(-46, P + 0.5, 8.11, -45.98, TP, 8.13, 0x6d4c41);
  vis(-37.5, P + 0.5, 8.11, -37.48, TP, 8.13, 0x6d4c41);
  arCondicionado(-49.8, 10, -49.35, 11, P);
  arCondicionado(-49.8, 12.5, -49.35, 13.5, P);
  cadeira(quadro(-36.5, 18.2, 0, -1), 0, 0, P);
  vis(-42.4, P, 12.8, -41.6, P + 0.02, 13.6, 0x4e4e4e);
  cx(-44, P, 16.4, -42.6, P + 1.0, 18.4, 0x7b7f86);
  arvore(-38, P, 14, 0.7);

  // ==================================================================
  //  HALL DOS BANHEIROS (atrás do hall, mesmo nível)
  // ==================================================================
  piso(-6, -12, 8.4, 0, P, COR.granilite);
  piso(8.4, -12, 14, -6.6, P, COR.granilite);
  piso(8.4, -0.2, 12.6, 0, P, COR.granilite);
  forro(-14, -12, 14, 0, TP);
  luzes(-6, -12, 8.4, 0, TP, 4);
  zona('Hall dos banheiros', -6, P - 0.1, -12, 14, TP, 0);
  parede('x', -12, -14, -1.6, P, TP);
  parede('x', -12, 1.6, 14, P, TP);
  cx(12.6, NC, -6.6, 14, TP, 0, COR.parede); // poço do elevador
  vis(12.75, P, -6.64, 13.85, P + 2.1, -6.6, 0xc7ccd1);
  // escada que DESCE para a cantina (foto do hall com a escada)
  for (let i = 1; i <= 16; i++) {
    const zA = -(0.2 + 0.4 * i), zB = -(0.2 + 0.4 * (i - 1));
    cx(8.5, NC, zA, 12.5, -i * 0.25, zB, i % 2 ? 0x8a857e : 0x938e87);
    vis(8.5, -i * 0.25, zB - 0.06, 12.5, -i * 0.25 + 0.01, zB, 0x5b5750);
  }
  parede('z', 8.4, -6.6, 0, NC, -0.01);
  parede('x', 0, 8.4, 12.6, NC, -0.01);
  guardaBarras(8.35, -6.6, 8.45, -0.2, P);
  guardaBarras(8.45, -6.7, 12.6, -6.6, P);
  zona('Escada da cantina', 8.4, NC - 0.5, -6.6, 12.6, P - 0.1, 0);
  placa('ESCADA ↓', 10.5, P + 2.75, -6.75, 'z', 1.2, 0.32, 0);
  vis(0.95, P + 2.9, -4.02, 1.05, TP, -3.98, COR.aluminio);
  placa('SALAS 1-6  ·  LABORATÓRIOS', 1, P + 2.75, -4, 'z', 3.2, 0.32, 0, '#ffffff', '#2b2b2b');
  placa('BANHEIROS  ·  CANTINA  ·  ELEVADOR', 1, P + 2.4, -4, 'z', 3.2, 0.32, 0, '#ffffff', '#2b2b2b');
  vis(13.15, P + 2.83, -9.52, 13.25, TP, -9.48, COR.aluminio);
  placa('DEPARTAMENTO DE ENSINO', 13.2, P + 2.6, -9.5, 'x', 2.6, 0.45, 0);
  hidrante(5.6, -11.9, 6.4, -11.88, P);
  vis(6.95, P, -11.9, 7.05, TP, -11.88, COR.vermelho);
  extintor(7.6, P, -11.6);
  cx(-5.8, P, -11.6, -5.2, P + 1.0, -11.0, 0xc7ccd1); // bebedouro
  vis(-5.85, P + 1.0, -11.65, -5.15, P + 1.05, -10.95, 0x9aa0a6);
  cadeira(quadro(7.4, -1.2, 1, 0), 0, 0, P, COR.branco);
  mochila(7.6, P, -9, 0x2c3e50);
  vis(-5.88, P + 1.2, -2.0, -5.86, P + 2.3, -0.4, 0x2e9e4f, 'basico');
  tatil(-0.2, -12, 0.2, -0.2, P, 0);
  tatil(-5.9, -8.7, -0.2, -8.3, P, 1);
  tatil(-5.9, -2.7, -0.2, -2.3, P, 1);
  tatil(0.2, -9.7, 14, -9.3, P, 1);
  tatil(-0.6, -9.9, 0.6, -8.1, P, 3);
  tatil(-0.6, -3.1, 0.6, -1.9, P, 3);
  tatil(8.6, -0.2, 12.4, 0, P, 2);

  // ---------- BANHEIROS MASCULINOS ----------
  piso(-14, -12, -6, 0, P, COR.pisoWC);
  parede('z', -6, -12, 0, P, TP, [
    { c: -8.5, l: 1.0, tipo: 'porta', folha: -1 },
    { c: -2.5, l: 1.0, tipo: 'porta', folha: -1 },
  ]);
  parede('x', -5, -14, -6, P, TP, [], { corBaixo: 0x9aa0a6 });
  parede('z', -14, -12, 0, P, TP, [
    { c: -9, l: 1.6, tipo: 'janela', peitoril: 1.9, topo: 2.6 },
    { c: -2.5, l: 1.2, tipo: 'janela', peitoril: 1.9, topo: 2.6 },
  ]);
  placa('WC MASCULINO', -5.55, P + 2.6, -8.5 + 0.9, 'z', 0.7, 0.32, 0);
  placa('WC PcD MASC.', -5.55, P + 2.6, -2.5 + 0.9, 'z', 0.7, 0.32, 0);
  zona('WC Masculino', -14, P - 0.1, -12, -6, TP, -5);
  zona('WC PcD Masculino', -14, P - 0.1, -5, -6, TP, 0);
  luzes(-14, -12, -6, -5, TP, 3.5);
  luzes(-14, -5, -6, 0, TP, 3.5);
  for (let i = 0; i < 3; i++) {
    const z0 = -12 + i * 1.7;
    cx(-14, P, z0 + 1.65, -12.3, P + 2.0, z0 + 1.7, COR.granito);
    cx(-12.35, P, z0, -12.3, P + 2.0, z0 + 0.35, COR.granito);
    cx(-12.35, P, z0 + 1.15, -12.3, P + 2.0, z0 + 1.65, COR.granito);
    cx(-12.3, P + 0.1, z0 + 1.1, -11.6, P + 1.95, z0 + 1.14, 0x7f8790);
    cx(-13.9, P, z0 + 0.6, -13.4, P + 0.45, z0 + 1.1, COR.branco);
  }
  for (let x = -11; x < -8; x += 0.9) cx(x, P + 0.5, -11.9, x + 0.4, P + 1.1, -11.6, COR.branco, { solido: false });
  cx(-11.5, P, -5.6, -8, P + 0.85, -5.1, COR.granito);
  vis(-11.5, P + 1.2, -5.12, -8, P + 2.1, -5.1, 0xcfd8dc, 'basico');
  cx(-6.6, P, -11.8, -6.2, P + 0.7, -11.4, COR.vermelho);
  cx(-13.9, P, -2.9, -13.3, P + 0.45, -2.2, COR.branco);
  vis(-13.9, P + 0.7, -1.9, -13.88, P + 0.75, -1.1, 0xb0b5ba);
  cx(-9.5, P, -0.5, -8.3, P + 0.85, -0.12, COR.branco);

  // ==================================================================
  //  CORREDOR DAS SALAS E LABORATÓRIOS (fotos 1 a 4)
  // ==================================================================
  piso(-12, -62, 12, -12, P, COR.granilite);
  piso(-1.6, -64, 1.6, -62, P, COR.granilite);
  forro(-12, -62, 12, -12, TP);
  forro(-1.6, -64, 1.6, -62, TP);
  zona('Corredor das salas', -1.6, P - 0.1, -64, 1.6, TP, -12);
  const salasA = [
    [-12, 'SALA 05', 'sala', 'SALA 06', 'sala'],
    [-22, 'LAB. INFORMÁTICA 03', 'lab', 'LAB. INFORMÁTICA 04', 'lab'],
    [-32, 'SALA 03', 'sala', 'SALA 04', 'sala'],
    [-42, 'LAB. INFORMÁTICA 01', 'lab', 'LAB. INFORMÁTICA 02', 'lab'],
    [-52, 'SALA 01', 'sala', 'SALA 02', 'sala'],
  ];
  const portasA = salasA.map(([zMax]) => zMax - 2);
  parede('z', -1.6, -64, -12, P, TP, portasA.map((c) => ({ c, l: 1.0, tipo: 'porta', folha: -1 })));
  parede('z', 1.6, -64, -12, P, TP, portasA.map((c) => ({ c, l: 1.0, tipo: 'porta', folha: 1 })));
  parede('x', -64, -1.6, 1.6, P, TP, [{ c: 0, l: 1.8, tipo: 'janela' }]);
  const janelasLaterais = [];
  for (const [zMax] of salasA) for (const k of [2, 5, 8]) janelasLaterais.push({ c: zMax - k, l: 2.0, tipo: 'janela' });
  parede('z', -12, -62, -12, P, TP, janelasLaterais);
  parede('z', 12, -62, -12, P, TP, janelasLaterais);
  for (const z of [-22, -32, -42, -52]) {
    parede('x', z, -12, -1.6, P, TP);
    parede('x', z, 1.6, 12, P, TP);
  }
  parede('x', -62, -12, -1.6, P, TP);
  parede('x', -62, 1.6, 12, P, TP);
  luzes(-1.6, -64, 1.6, -12, TP, 4);
  extintor(1.3, P, -63.6);
  vis(-1.5, P + 1.2, -63.0, -1.46, P + 2.0, -62.4, 0xc8cbc0);
  tatil(-0.2, -63.8, 0.2, -12, P, 0);
  for (const [zMax, nO, tO, nL, tL] of salasA) {
    const z1 = zMax - 10, z2 = zMax;
    const c = zMax - 2;
    for (const [lado, nome, tipo] of [[-1, nO, tO], [1, nL, tL]]) {
      const xa = lado < 0 ? -12 : 1.6, xb = lado < 0 ? -1.6 : 12;
      if (tipo === 'sala') salaDeAula(xa, z1, xb, z2, P, '-z');
      else laboratorioInformatica(xa, z1, xb, z2, P, '-z');
      luzes(xa, z1, xb, z2, TP, 3.4, true);
      zona(nome.replace('LAB.', 'Lab.').replace('INFORMÁTICA', 'Informática').replace('SALA', 'Sala'), xa, P - 0.1, z1, xb, TP, z2);
      placa(nome.replace('INFORMÁTICA ', 'INF. '), lado * 1.6 - lado * 0.45, P + 2.55, c + 0.75, 'z', 0.8, 0.34, 0);
      tatil(lado < 0 ? -1.5 : 0.2, c - 0.2, lado < 0 ? -0.2 : 1.5, c + 0.2, P, 1);
      tatil(lado < 0 ? -1.5 : 1.0, c - 0.6, lado < 0 ? -1.0 : 1.5, c + 0.6, P, 3);
    }
  }
  // mesas e cadeiras empilhadas no corredor (fotos 1 e 2)
  for (const lado of [-1, 1]) {
    for (let z = -31.3; z < -26.5; z += 0.7) {
      const Q = quadro(lado * 1.2, z, 0, lado);
      Q.box(-0.3, P + 0.72, -0.25, 0.3, P + 0.76, 0.25, COR.tampo, NS);
      Q.box(-0.28, P, -0.02, -0.25, P + 0.72, 0.02, COR.estrutura, NS);
      Q.box(0.25, P, -0.02, 0.28, P + 0.72, 0.02, COR.estrutura, NS);
      Q.box(-0.3, P + 0.76, -0.25, 0.3, P + 0.8, 0.25, COR.tampoEscuro, NS);
      Q.box(-0.28, P + 0.8, -0.02, -0.25, P + 1.5, 0.02, COR.estrutura, NS);
      Q.box(0.25, P + 0.8, -0.02, 0.28, P + 1.5, 0.02, COR.estrutura, NS);
      Q.box(-0.3, P + 1.45, -0.2, 0.3, P + 1.5, 0.2, COR.azul, NS);
      bloqueio(lado * 1.2 - 0.3, P, z - 0.3, lado * 1.2 + 0.3, P + 1.5, z + 0.3);
    }
    cadeira(quadro(lado * 0.75, -26.2, lado, 0), 0, 0, P);
    cadeira(quadro(lado * 0.8, -31.8, 0, 1), 0, 0, P);
  }
  cadeira(quadro(-1.15, -17.5, 0, -1), 0, 0, P, COR.branco);
  cadeira(quadro(-1.15, -19.2, 0, -1), 0, 0, P);
  mochila(1.2, P, -15.5);
  lixeira(1.25, P, -36.5, 0x9c6b4a);
  lixeira(-1.25, P, -46.5, 0x9c6b4a);

  // ==================================================================
  //  CORREDOR DO DEPARTAMENTO DE ENSINO (fotos do hall, à direita)
  // ==================================================================
  piso(14, -21.2, 52, -7.8, P, COR.granilite);
  piso(14, -7.8, 48, 2, P, COR.granilite);
  forro(14, -21.2, 52, -7.8, TP);
  forro(14, -7.8, 48, 2, TP);
  zona('Corredor do Dep. de Ensino', 14, P - 0.1, -11.2, 52, TP, -7.8);
  luzes(14, -11.2, 52, -7.8, TP, 3.8, true);
  const norte = [[14, 24, 'SECRETARIA', 'escr'], [24, 34, 'COORDENAÇÃO', 'escr'], [34, 46, 'BIBLIOTECA', 'bib'], [46, 52, 'ALMOXARIFADO', 'almox']];
  const sul = [[14, 20, 'WC FEMININO', 'wc'], [20, 23, 'WC PcD FEM.', 'wcpcd'], [23, 36, 'SALA DOS PROF.', 'prof'], [36, 48, 'LAB. CIÊNCIAS', 'cien']];
  parede('x', -11.2, 14, 52, P, TP, norte.map(([a]) => ({ c: a + 2, l: 1.0, tipo: 'porta', folha: -1 })));
  parede('x', -7.8, 14, 48, P, TP, sul.map(([a, b]) => ({ c: Math.min(a + 2, (a + b) / 2), l: 1.0, tipo: 'porta', folha: 1 })));
  parede('x', -7.8, 48, 52, P, TP);
  parede('z', 52, -21.2, -7.8, P, TP, [{ c: -9.5, l: 1.8, tipo: 'janela' }]);
  parede('z', 14, -21.2, -11.2, P, TP);
  parede('z', 14, -7.8, 0, P, TP);
  const janN = [], janS = [];
  for (const [a, b] of norte) janN.push(...janelas(a, b, 3.3, 2.0));
  for (const [a, b, , t] of sul) janS.push(...(t.startsWith('wc') ? janelas(a, b, 3, 1.0, { peitoril: 1.9, topo: 2.6 }) : janelas(a, b, 3.3, 2.0)));
  parede('x', -21.2, 14, 52, P, TP, janN);
  parede('x', 2, 14, 48, P, TP, janS);
  for (const x of [24, 34, 46]) parede('z', x, -21.2, -11.2, P, TP);
  for (const x of [20, 23, 36]) parede('z', x, -7.8, 2, P, TP);
  parede('z', 48, -7.8, 2, P, TP);
  vis(51.86, P + 1.0, -10.6, 51.9, P + 1.9, -10.0, 0xb8bdb0);
  extintor(51.6, P, -8.2);
  for (const x of [18.5, 28.5, 40.5]) extintor(x, P, -8.05);
  tatil(14, -9.7, 51.8, -9.3, P, 0);
  for (const [a, b, nome, tipo] of norte) {
    const z1 = -21.2, z2 = -11.2;
    if (tipo === 'escr') escritorio(a, z1, b, z2, P, '+x');
    else if (tipo === 'bib') biblioteca(a, z1, b, z2, P, '+x');
    else almoxarifado(a, z1, b, z2, P, '+x');
    luzes(a, z1, b, z2, TP, 3.4, true);
    zona(nome[0] + nome.slice(1).toLowerCase(), a, P - 0.1, z1, b, TP, z2);
    placa(nome, a + 2 + 0.75, P + 2.55, -10.75, 'x', 0.8, 0.34, 0);
    tatil(a + 1.8, -11.1, a + 2.2, -9.7, P, 1);
    vis(a + 3.4, P + 1.0, -11.12, a + 4.2, P + 2.0, -11.08, 0xf8f8f0, 'basico'); // quadro de avisos
  }
  for (const [a, b, nome, tipo] of sul) {
    const z1 = -7.8, z2 = 2;
    const c = Math.min(a + 2, (a + b) / 2);
    if (tipo === 'prof') salaProfessores(a, z1, b, z2, P, '+x');
    else if (tipo === 'cien') laboratorioCiencias(a, z1, b, z2, P, '+x');
    luzes(a, z1, b, z2, TP, 3.3, true);
    zona(nome.replace('FEM.', 'Feminino').replace('PROF.', 'Professores'), a, P - 0.1, z1, b, TP, z2);
    placa(nome, c + 0.75, P + 2.55, -8.35, 'x', 0.8, 0.34, 0);
    tatil(c - 0.2, -9.3, c + 0.2, -7.9, P, 1);
  }
  for (let i = 0; i < 3; i++) {
    const x0 = 14 + i * 1.7;
    cx(x0 + 1.65, P, 0.3, x0 + 1.7, P + 2.0, 2, COR.granito);
    cx(x0, P, 0.3, x0 + 0.35, P + 2.0, 0.35, COR.granito);
    cx(x0 + 1.15, P, 0.3, x0 + 1.65, P + 2.0, 0.35, COR.granito);
    cx(x0 + 1.1, P + 0.1, -0.4, x0 + 1.14, P + 1.95, 0.3, 0x7f8790);
    cx(x0 + 0.6, P, 1.4, x0 + 1.1, P + 0.45, 1.9, COR.branco);
  }
  cx(14.15, P, -6.5, 14.6, P + 0.85, -3.0, COR.granito);
  vis(14.11, P + 1.2, -6.5, 14.13, P + 2.1, -3.0, 0xcfd8dc, 'basico');
  cx(19.4, P, -7.5, 19.8, P + 0.7, -7.1, COR.vermelho);
  cx(22.2, P, 1.2, 22.85, P + 0.45, 1.85, COR.branco);

  // ---------- TERRAÇO (sai pela porta de vidro do hall) ----------
  piso(14, 2, 40, 22, P, COR.concreto);
  zona('Terraço', 14, P - 0.1, 2, 40, P + 4, 22);
  mureta(14, 21.85, 40, 22);
  mureta(39.85, 2, 40, 21.85);
  mureta(14, 20.05, 14.15, 21.85);
  for (const [x, z] of [[20, 9], [30, 9], [24, 16.5], [34, 16]]) {
    cx(x - 1.1, P, z - 1.1, x + 1.1, P + 0.6, z + 1.1, 0x7b7f86);
    vis(x - 1.0, P + 0.6, z - 1.0, x + 1.0, P + 0.62, z + 1.0, 0x6b4f3a);
    arvore(x, P + 0.6, z, 0.7);
  }
  for (const [x, z] of [[16, 21], [19, 21], [36, 21], [39, 18], [39, 12], [39, 5]]) vaso(x, P, z, 0.9);
  mesa(quadro(0, 0, 1, 0), 27, 3.4, 28.4, 4.4, P, 0.75, COR.preto, COR.preto);
  cadeira(quadro(26.5, 3.9, 0, 1), 0, 0, P, COR.preto);
  cadeira(quadro(28.9, 3.9, 0, -1), 0, 0, P, COR.preto);
  arCondicionado(16, 2.15, 17, 2.6, P);
  arCondicionado(32, 2.15, 33, 2.6, P);
  arCondicionado(37, 2.15, 38, 2.6, P);
  vis(22, P, 12, 23.6, P + 0.02, 13.2, 0xe0ddd5);
  cx(14.2, P, 11, 16.4, P + 0.45, 11.6, 0x8a8f96);

  // ==================================================================
  //  CANTINA (desce pela escada do hall dos banheiros)
  //  (posição provisória: mande um vídeo da cantina para deixar igual!)
  // ==================================================================
  piso(-10, -26, 14, -6.6, NC, 0xd9cbb3);
  cx(-10, -0.6, -26, 14, -0.36, -6.6, COR.forro);
  zona('Cantina', -10, NC - 0.5, -26, 14, -0.5, -6.6);
  parede('x', -6.6, -10, 8.4, NC, TC);
  parede('x', -26, -10, 14, NC, TC);
  parede('z', -10, -26, -6.6, NC, TC, janelas(-26, -6.6, 4, 2.2, { peitoril: 2.0, topo: 2.9 }));
  parede('z', 14, -26, -6.6, NC, TC);
  luzes(-10, -26, 14, -6.6, TC, 4, true);
  cantina(-10, -26, 14, -6.6, NC);
  placa('CANTINA ➜', 10.5, NC + 2.6, -6.75, 'z', 1.4, 0.32, -1, '#d35400', '#ffffff');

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
