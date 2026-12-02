// =====================================================================
//  COLISÃO (usado pelo SERVIDOR e pelo NAVEGADOR)
//  O mundo é feito de caixas alinhadas aos eixos (AABB).
//  Uma "grade" divide o chão em quadrados para achar rápido
//  quais caixas estão perto de um ponto.
// =====================================================================

export const GRAVIDADE = 16;          // gravidade dos jogadores (m/s²)
export const JOGADOR = {
  raio: 0.35,     // "largura" do jogador
  altura: 1.7,    // altura do jogador
  passo: 0.45,    // degrau máximo que dá para subir andando
};

export class MundoColisao {
  constructor(caixas, tamanhoCelula = 4) {
    this.caixas = caixas.filter((c) => c.solido);
    this.cel = tamanhoCelula;
    this.grade = new Map();
    this.marca = 0;
    this.lista = [];
    for (const c of this.caixas) {
      c._m = 0;
      const x0 = Math.floor(c.min[0] / this.cel), x1 = Math.floor(c.max[0] / this.cel);
      const z0 = Math.floor(c.min[2] / this.cel), z1 = Math.floor(c.max[2] / this.cel);
      for (let ix = x0; ix <= x1; ix++) {
        for (let iz = z0; iz <= z1; iz++) {
          const k = this.chave(ix, iz);
          let arr = this.grade.get(k);
          if (!arr) this.grade.set(k, (arr = []));
          arr.push(c);
        }
      }
    }
  }

  chave(ix, iz) {
    return (ix + 2000) * 5000 + (iz + 2000);
  }

  // Devolve as caixas que encostam no retângulo (no chão) informado
  consultar(minX, minZ, maxX, maxZ) {
    this.marca++;
    const out = this.lista;
    out.length = 0;
    const x0 = Math.floor(minX / this.cel), x1 = Math.floor(maxX / this.cel);
    const z0 = Math.floor(minZ / this.cel), z1 = Math.floor(maxZ / this.cel);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const arr = this.grade.get(this.chave(ix, iz));
        if (!arr) continue;
        for (const c of arr) {
          if (c._m === this.marca) continue;
          c._m = this.marca;
          if (c.max[0] < minX || c.min[0] > maxX || c.max[2] < minZ || c.min[2] > maxZ) continue;
          out.push(c);
        }
      }
    }
    return out;
  }

  // Lança um raio. Devolve { t (distância), n: [nx,ny,nz] } ou null.
  // (ox,oy,oz) = origem, (dx,dy,dz) = direção NORMALIZADA.
  raio(ox, oy, oz, dx, dy, dz, maxDist) {
    let melhor = null;
    const passo = 6; // testa o raio em pedaços de 6 m
    const ddx = Math.abs(dx) < 1e-9 ? 1e-9 : dx;
    const ddy = Math.abs(dy) < 1e-9 ? 1e-9 : dy;
    const ddz = Math.abs(dz) < 1e-9 ? 1e-9 : dz;
    const ix = 1 / ddx, iy = 1 / ddy, iz = 1 / ddz;
    for (let ini = 0; ini < maxDist; ini += passo) {
      const fim = Math.min(maxDist, ini + passo);
      const ax = ox + dx * ini, az = oz + dz * ini;
      const bx = ox + dx * fim, bz = oz + dz * fim;
      const lista = this.consultar(Math.min(ax, bx) - 0.01, Math.min(az, bz) - 0.01, Math.max(ax, bx) + 0.01, Math.max(az, bz) + 0.01);
      for (const c of lista) {
        let t1 = (c.min[0] - ox) * ix, t2 = (c.max[0] - ox) * ix;
        let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2), eixo = 0;
        t1 = (c.min[1] - oy) * iy; t2 = (c.max[1] - oy) * iy;
        let a = Math.min(t1, t2), b = Math.max(t1, t2);
        if (a > tmin) { tmin = a; eixo = 1; }
        if (b < tmax) tmax = b;
        t1 = (c.min[2] - oz) * iz; t2 = (c.max[2] - oz) * iz;
        a = Math.min(t1, t2); b = Math.max(t1, t2);
        if (a > tmin) { tmin = a; eixo = 2; }
        if (b < tmax) tmax = b;
        if (tmax < tmin || tmin < 0 || tmin > fim) continue;
        if (!melhor || tmin < melhor.t) {
          const n = [0, 0, 0];
          const d = eixo === 0 ? dx : eixo === 1 ? dy : dz;
          n[eixo] = d > 0 ? -1 : 1;
          melhor = { t: tmin, n };
        }
      }
      if (melhor) return melhor;
    }
    return melhor;
  }

  // Altura do chão mais alto embaixo do jogador (que não esteja acima de yMax)
  alturaChao(x, z, yMax, r) {
    let h = -Infinity;
    for (const c of this.consultar(x - r, z - r, x + r, z + r)) {
      if (c.max[1] > yMax || c.max[1] <= h) continue;
      const cx = Math.max(c.min[0], Math.min(x, c.max[0]));
      const cz = Math.max(c.min[2], Math.min(z, c.max[2]));
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) h = c.max[1];
    }
    return h;
  }

  // Altura do teto acima da cabeça
  alturaTeto(x, z, yMin, r) {
    let h = Infinity;
    for (const c of this.consultar(x - r, z - r, x + r, z + r)) {
      if (c.min[1] < yMin - 0.3 || c.min[1] >= h) continue;
      const cx = Math.max(c.min[0], Math.min(x, c.max[0]));
      const cz = Math.max(c.min[2], Math.min(z, c.max[2]));
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) h = c.min[1];
    }
    return h;
  }

  // Empurra o jogador para fora das paredes/objetos (no plano do chão)
  resolverHorizontal(e, P) {
    const r = P.raio;
    const pe = e.y + (e.noChao ? P.passo : 0.05);
    for (let it = 0; it < 2; it++) {
      for (const c of this.consultar(e.x - r, e.z - r, e.x + r, e.z + r)) {
        if (c.max[1] <= pe || c.min[1] >= e.y + P.altura) continue;
        const cx = Math.max(c.min[0], Math.min(e.x, c.max[0]));
        const cz = Math.max(c.min[2], Math.min(e.z, c.max[2]));
        const dx = e.x - cx, dz = e.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2);
          e.x += (dx / d) * (r - d);
          e.z += (dz / d) * (r - d);
        } else {
          // centro dentro da caixa: sai pelo lado mais perto
          const opc = [
            [c.min[0] - r - e.x, 0], [c.max[0] + r - e.x, 0],
            [0, c.min[2] - r - e.z], [0, c.max[2] + r - e.z],
          ];
          opc.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          e.x += opc[0][0];
          e.z += opc[0][1];
        }
      }
    }
  }

  // Move o jogador: (mx, mz) = deslocamento desejado neste quadro
  moverJogador(e, mx, mz, dt, P = JOGADOR) {
    const dist = Math.hypot(mx, mz);
    const n = Math.max(1, Math.ceil(dist / 0.15));
    for (let i = 0; i < n; i++) {
      e.x += mx / n;
      e.z += mz / n;
      this.resolverHorizontal(e, P);
    }
    e.vy -= GRAVIDADE * dt;
    let novoY = e.y + e.vy * dt;
    const chao = this.alturaChao(e.x, e.z, e.y + (e.noChao ? P.passo : 0.05), P.raio * 0.9);
    if (e.vy <= 0 && novoY <= chao) {
      e.y = chao; e.vy = 0; e.noChao = true;
    } else if (e.noChao && e.vy <= 0 && e.y - chao < 0.5) {
      e.y = chao; e.vy = 0; // descendo escada: gruda no degrau
    } else {
      if (e.vy > 0) {
        const teto = this.alturaTeto(e.x, e.z, e.y + P.altura, P.raio * 0.9);
        if (novoY + P.altura > teto) { novoY = teto - P.altura; e.vy = 0; }
      }
      e.y = novoY;
      e.noChao = false;
    }
  }
}

// Menor distância entre dois segmentos 3D (bolinha x corpo do jogador).
// Devolve { d2: distância², s: posição (0..1) no primeiro segmento }
export function distSegmentos(p1, q1, p2, q2) {
  const d1 = [q1[0] - p1[0], q1[1] - p1[1], q1[2] - p1[2]];
  const d2 = [q2[0] - p2[0], q2[1] - p2[1], q2[2] - p2[2]];
  const r = [p1[0] - p2[0], p1[1] - p2[1], p1[2] - p2[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  const cl = (v) => Math.max(0, Math.min(1, v));
  if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
  else if (a <= 1e-9) { s = 0; t = cl(f / e); }
  else {
    const c = dot(d1, r);
    if (e <= 1e-9) { t = 0; s = cl(-c / a); }
    else {
      const b = dot(d1, d2), den = a * e - b * b;
      s = den !== 0 ? cl((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = cl(-c / a); }
      else if (t > 1) { t = 1; s = cl((b - c) / a); }
    }
  }
  const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s];
  const c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
  return { d2: (c1[0] - c2[0]) ** 2 + (c1[1] - c2[1]) ** 2 + (c1[2] - c2[2]) ** 2, s };
}
