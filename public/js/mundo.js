// =====================================================================
//  MONTA A ESCOLA EM 3D (a partir das caixas de shared/mapa.js)
//  Para rodar leve no celular, TODAS as caixas viram poucas "malhas"
//  (uma para as coisas normais, uma para o vidro, uma para as luzes).
// =====================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _cor = new THREE.Color();

// Monta uma geometria com várias caixas (cada uma com sua cor)
function geometriaDeCaixas(caixas, sombraEmbaixo) {
  const pos = [], nor = [], cor = [], idx = [];
  for (const b of caixas) {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max;
    _cor.setHex(b.cor);
    const alta = sombraEmbaixo && y1 - y0 > 1.2;
    const faces = [
      [[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]],
      [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]],
      [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
      [[0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]],
    ];
    for (const [n, vs] of faces) {
      const base = pos.length / 3;
      for (const v of vs) {
        pos.push(v[0], v[1], v[2]);
        nor.push(n[0], n[1], n[2]);
        // escurece um pouco o pé das paredes (sombra falsa, bem leve de rodar)
        const k = alta && n[1] === 0 && v[1] === y0 ? 0.8 : 1;
        cor.push(_cor.r * k, _cor.g * k, _cor.b * k);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// Placas com texto: todas desenhadas numa única imagem (atlas)
function criarPlacas(placas) {
  const larguraAtlas = 2048, alturaLinha = 128;
  // organiza as placas em "prateleiras"
  let x = 0, y = 0;
  const pos = [];
  for (const p of placas) {
    const w = Math.min(1024, Math.round((alturaLinha * p.l) / p.a));
    if (x + w > larguraAtlas) { x = 0; y += alturaLinha; }
    pos.push({ x, y, w });
    x += w;
  }
  const alturaAtlas = THREE.MathUtils.ceilPowerOfTwo(y + alturaLinha);
  const canvas = document.createElement('canvas');
  canvas.width = larguraAtlas; canvas.height = alturaAtlas;
  const ctx = canvas.getContext('2d');
  placas.forEach((p, i) => {
    const { x, y, w } = pos[i];
    ctx.fillStyle = p.fundo;
    ctx.fillRect(x, y, w, alturaLinha);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 4;
    if (p.fundo !== '#ffffff') ctx.strokeRect(x + 6, y + 6, w - 12, alturaLinha - 12);
    ctx.fillStyle = p.cor;
    let tam = 70;
    ctx.font = `bold ${tam}px Arial, sans-serif`;
    while (ctx.measureText(p.texto).width > w - 30 && tam > 14) { tam -= 2; ctx.font = `bold ${tam}px Arial, sans-serif`; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(p.texto, x + w / 2, y + alturaLinha / 2 + 4);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const P = [], U = [], I = [];
  const quad = (cantos, uv) => {
    const b = P.length / 3;
    for (const c of cantos) P.push(...c);
    U.push(...uv);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  placas.forEach((p, i) => {
    const { x, y, w } = pos[i];
    const u0 = x / larguraAtlas, u1 = (x + w) / larguraAtlas;
    const v1 = 1 - y / alturaAtlas, v0 = 1 - (y + alturaLinha) / alturaAtlas;
    const uv = [u0, v0, u1, v0, u1, v1, u0, v1];
    const hl = p.l / 2, ha = p.a / 2, e = 0.017;
    const lados = p.lado === 0 ? [1, -1] : [p.lado];
    for (const s of lados) {
      if (p.normal === 'z') {
        const z = p.z + s * e;
        // quem olha do lado +z vê a "direita" em +x; do lado -z, em -x
        const xa = p.x - s * hl, xb = p.x + s * hl;
        quad([[xa, p.y - ha, z], [xb, p.y - ha, z], [xb, p.y + ha, z], [xa, p.y + ha, z]], uv);
      } else {
        const xx = p.x + s * e;
        const za = p.z + s * hl, zb = p.z - s * hl;
        quad([[xx, p.y - ha, za], [xx, p.y - ha, zb], [xx, p.y + ha, zb], [xx, p.y + ha, za]], uv);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex }));
}

// Árvores, arbustos e plantas de vaso (formas bem simples)
function criarVegetacao(lista) {
  const geos = [];
  const pinta = (g, hex) => {
    g = g.index ? g.toNonIndexed() : g;
    _cor.setHex(hex);
    const n = g.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { c[i * 3] = _cor.r; c[i * 3 + 1] = _cor.g; c[i * 3 + 2] = _cor.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  for (const a of lista) {
    const s = a.s;
    if (a.tipo === 'arvore') {
      geos.push(pinta(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, 2.4 * s, 6).translate(a.x, a.y + 1.2 * s, a.z), 0x6d4c33));
      geos.push(pinta(new THREE.IcosahedronGeometry(1.5 * s, 0).translate(a.x, a.y + 3.0 * s, a.z), 0x3f8f3a));
      geos.push(pinta(new THREE.IcosahedronGeometry(1.0 * s, 0).translate(a.x + 0.5 * s, a.y + 3.9 * s, a.z - 0.3 * s), 0x4fa544));
    } else if (a.tipo === 'arbusto') {
      geos.push(pinta(new THREE.IcosahedronGeometry(0.8 * s, 0).scale(1, 0.75, 1).translate(a.x, a.y + 0.55 * s, a.z), 0x4b8f3a));
    } else {
      geos.push(pinta(new THREE.IcosahedronGeometry(0.38 * s, 0).translate(a.x, a.y + 0.3 * s, a.z), 0x3e9a45));
    }
  }
  if (!geos.length) return null;
  const g = mergeGeometries(geos);
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

export function criarMundo3D(cena, mapa) {
  const normais = mapa.caixas.filter((c) => c.mat === 'lambert');
  const brilhantes = mapa.caixas.filter((c) => c.mat === 'basico');
  const vidros = mapa.caixas.filter((c) => c.mat === 'vidro');

  const solido = new THREE.Mesh(geometriaDeCaixas(normais, true), new THREE.MeshLambertMaterial({ vertexColors: true }));
  cena.add(solido);
  cena.add(new THREE.Mesh(geometriaDeCaixas(brilhantes, false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  const vidro = new THREE.Mesh(geometriaDeCaixas(vidros, false), new THREE.MeshLambertMaterial({
    vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false,
  }));
  vidro.renderOrder = 2;
  cena.add(vidro);
  cena.add(criarPlacas(mapa.placas));
  const veg = criarVegetacao(mapa.arvores);
  if (veg) cena.add(veg);

  // Luz: céu claro + "sol"
  cena.add(new THREE.HemisphereLight(0xffffff, 0xe2ddd3, 2.2));
  const sol = new THREE.DirectionalLight(0xfff4e0, 1.1);
  sol.position.set(30, 60, 40);
  cena.add(sol);
  cena.background = new THREE.Color(0x9fd3f2);
}
