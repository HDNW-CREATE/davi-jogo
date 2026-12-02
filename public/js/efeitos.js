// =====================================================================
//  EFEITOS: bolinhas de tinta voando, manchas nas paredes e sons
// =====================================================================
import * as THREE from 'three';

// ---------------- BOLINHAS ----------------
export class Bolinhas {
  constructor(cena, mundo, cor, gravidade, vida) {
    this.cena = cena;
    this.mundo = mundo;
    this.g = gravidade;
    this.vida = vida;
    this.geo = new THREE.SphereGeometry(0.12, 8, 6);
    this.mat = new THREE.MeshBasicMaterial({ color: cor });
    this.lista = new Map(); // chave -> bolinha
  }

  criar(chave, o, v) {
    const m = new THREE.Mesh(this.geo, this.mat);
    m.position.set(o[0], o[1], o[2]);
    this.cena.add(m);
    this.lista.set(chave, { m, v: [...v], t: 0 });
  }

  remover(chave) {
    const b = this.lista.get(chave);
    if (!b) return;
    b.m.removeFromParent();
    this.lista.delete(chave);
  }

  atualizar(dt) {
    for (const [chave, b] of this.lista) {
      b.t += dt;
      const p = b.m.position;
      const v = b.v;
      const dx = v[0] * dt, dy = v[1] * dt - 0.5 * this.g * dt * dt, dz = v[2] * dt;
      v[1] -= this.g * dt;
      const len = Math.hypot(dx, dy, dz);
      // some quando encosta numa parede (a mancha vem do servidor)
      const hit = len > 0 && this.mundo.raio(p.x, p.y, p.z, dx / len, dy / len, dz / len, len);
      if (hit || b.t > this.vida) { this.remover(chave); continue; }
      p.x += dx; p.y += dy; p.z += dz;
    }
  }

  limpar() { for (const k of [...this.lista.keys()]) this.remover(k); }
}

// ---------------- MANCHAS DE TINTA ----------------
export class Manchas {
  constructor(cena, cor, maximo) {
    this.cena = cena;
    this.maximo = maximo;
    this.mat = new THREE.MeshBasicMaterial({
      color: cor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide,
    });
    // 4 formatos de "splash" diferentes
    this.formas = [];
    for (let f = 0; f < 4; f++) {
      const s = new THREE.Shape();
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = 0.75 + 0.25 * Math.sin(a * (3 + f) + f) + (i % 3 === 0 ? 0.2 : 0);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
      }
      // mancha principal + gotinhas em volta
      const geos = [new THREE.ShapeGeometry(s)];
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + f, d = 1.35 + 0.15 * k;
        geos.push(new THREE.CircleGeometry(0.12 + 0.05 * k, 6).translate(Math.cos(a) * d, Math.sin(a) * d, 0));
      }
      this.formas.push(geos);
    }
    this.lista = [];
    this._alvo = new THREE.Vector3();
  }

  adicionar(m) {
    const forma = this.formas[Math.floor((m.giro / (Math.PI * 2)) * 4) % 4];
    const grupo = new THREE.Group();
    for (const g of forma) grupo.add(new THREE.Mesh(g, this.mat));
    const [x, y, z] = m.p, [nx, ny, nz] = m.n;
    grupo.position.set(x + nx * 0.012, y + ny * 0.012, z + nz * 0.012);
    this._alvo.set(x + nx, y + ny, z + nz);
    grupo.lookAt(this._alvo);
    grupo.rotateZ(m.giro);
    grupo.scale.setScalar(m.r);
    this.cena.add(grupo);
    this.lista.push(grupo);
    if (this.lista.length > this.maximo) this.lista.shift().removeFromParent();
  }

  limpar() {
    for (const g of this.lista) g.removeFromParent();
    this.lista = [];
  }
}

// ---------------- SONS (gerados na hora, sem arquivos) ----------------
export class Som {
  constructor() { this.ctx = null; }

  ligar() {
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch { /* sem som */ }
  }

  tom(freqIni, freqFim, dur, tipo = 'sine', vol = 0.15, atraso = 0) {
    const c = this.ctx;
    if (!c) return;
    const t = c.currentTime + atraso;
    const o = c.createOscillator(), g = c.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(freqIni, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, freqFim), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  ruido(dur, vol = 0.2, freq = 1200) {
    const c = this.ctx;
    if (!c) return;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination);
    s.start();
  }

  tiro() { this.tom(420, 140, 0.09, 'square', 0.06); this.ruido(0.06, 0.08, 2500); }
  splat() { this.ruido(0.12, 0.12, 900); }
  pintado() { this.tom(700, 180, 0.45, 'triangle', 0.18); }
  bip() { this.tom(880, 880, 0.1, 'sine', 0.12); }
  liberado() { this.tom(330, 330, 0.25, 'sawtooth', 0.08); this.tom(440, 440, 0.4, 'sawtooth', 0.08, 0.25); }
  vitoria() { [523, 659, 784, 1046].forEach((f, i) => this.tom(f, f, 0.18, 'triangle', 0.12, i * 0.13)); }
}
