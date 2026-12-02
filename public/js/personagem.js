// =====================================================================
//  PERSONAGEM: bonequinho simples e colorido com o apelido em cima
//  (a "frente" do boneco é o -Z)
// =====================================================================
import * as THREE from 'three';

const geo = {
  tronco: new THREE.CylinderGeometry(0.27, 0.32, 0.72, 8),
  cabeca: new THREE.SphereGeometry(0.26, 10, 8),
  olho: new THREE.BoxGeometry(0.07, 0.09, 0.03),
  perna: new THREE.BoxGeometry(0.16, 0.62, 0.18).translate(0, -0.31, 0),
  braco: new THREE.BoxGeometry(0.12, 0.56, 0.12).translate(0, -0.28, 0),
  arma: new THREE.BoxGeometry(0.11, 0.13, 0.55),
  tanque: new THREE.SphereGeometry(0.11, 8, 6),
  bone: new THREE.CylinderGeometry(0.27, 0.27, 0.12, 10),
  aba: new THREE.BoxGeometry(0.3, 0.03, 0.2),
};
const matOlho = new THREE.MeshBasicMaterial({ color: 0x111111 });
const matPele = new THREE.MeshLambertMaterial({ color: 0xffd3a3 });
const matArma = new THREE.MeshLambertMaterial({ color: 0x333840 });
const matBone = new THREE.MeshLambertMaterial({ color: 0xd62020 });

function etiqueta(texto, fundo) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.font = 'bold 34px Arial, sans-serif';
  const w = Math.min(250, ctx.measureText(texto).width + 28);
  ctx.fillStyle = fundo;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(128 - w / 2, 6, w, 52, 14) : ctx.rect(128 - w / 2, 6, w, 52);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(texto, 128, 34, 240);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Personagem {
  constructor(nome, cor, corTinta) {
    this.nome = nome;
    this.corOriginal = cor;
    this.corTinta = corTinta;
    this.time = 'espera';
    this.grupo = new THREE.Group();
    this.matRoupa = new THREE.MeshLambertMaterial({ color: cor });
    this.matCalca = new THREE.MeshLambertMaterial({ color: new THREE.Color(cor).multiplyScalar(0.55) });
    this.matCabeca = matPele.clone();

    const tronco = new THREE.Mesh(geo.tronco, this.matRoupa);
    tronco.position.y = 1.04;
    const cabeca = new THREE.Mesh(geo.cabeca, this.matCabeca);
    cabeca.position.y = 1.64;
    const olhoE = new THREE.Mesh(geo.olho, matOlho); olhoE.position.set(-0.09, 1.68, -0.24);
    const olhoD = new THREE.Mesh(geo.olho, matOlho); olhoD.position.set(0.09, 1.68, -0.24);
    this.pernaE = new THREE.Group(); this.pernaE.position.set(-0.12, 0.68, 0);
    this.pernaD = new THREE.Group(); this.pernaD.position.set(0.12, 0.68, 0);
    this.pernaE.add(new THREE.Mesh(geo.perna, this.matCalca));
    this.pernaD.add(new THREE.Mesh(geo.perna, this.matCalca));
    this.bracoE = new THREE.Group(); this.bracoE.position.set(-0.38, 1.36, 0);
    this.bracoD = new THREE.Group(); this.bracoD.position.set(0.38, 1.36, 0);
    this.bracoE.add(new THREE.Mesh(geo.braco, this.matRoupa));
    this.bracoD.add(new THREE.Mesh(geo.braco, this.matRoupa));

    // arma de tinta (só aparece para quem caça)
    this.arma = new THREE.Group();
    this.arma.add(new THREE.Mesh(geo.arma, matArma));
    this.tanque = new THREE.Mesh(geo.tanque, new THREE.MeshLambertMaterial({ color: corTinta }));
    this.tanque.position.set(0, 0.13, 0.05);
    this.arma.add(this.tanque);
    this.arma.position.set(0.3, 1.12, -0.38);
    this.arma.visible = false;

    // boné vermelho = PEGADOR
    this.bone = new THREE.Group();
    const b1 = new THREE.Mesh(geo.bone, matBone); b1.position.y = 1.86;
    const b2 = new THREE.Mesh(geo.aba, matBone); b2.position.set(0, 1.82, -0.25);
    this.bone.add(b1, b2);
    this.bone.visible = false;

    this.corpo = new THREE.Group();
    this.corpo.add(tronco, cabeca, olhoE, olhoD, this.pernaE, this.pernaD, this.bracoE, this.bracoD, this.arma, this.bone);
    this.grupo.add(this.corpo);
    this.materiais = [this.matRoupa, this.matCalca, this.matCabeca];

    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: etiqueta(nome, '#00000099'), depthWrite: false }));
    this.tag.scale.set(1.6, 0.4, 1);
    this.tag.position.y = 2.2;
    this.tag.renderOrder = 5;
    this.grupo.add(this.tag);

    this.fase = 0;
    this.alvo = null;
  }

  // Muda o visual de acordo com o time
  definirTime(time, fantasma = false) {
    this.time = time;
    const cacando = time === 'pegador' || time === 'ajudante';
    this.arma.visible = cacando;
    this.bone.visible = time === 'pegador';
    if (time === 'ajudante') {
      // pintado com a cor da tinta!
      this.matRoupa.color.set(this.corTinta);
      this.matCalca.color.set(this.corTinta).multiplyScalar(0.7);
      this.matCabeca.color.set(this.corTinta).lerp(new THREE.Color(0xffffff), 0.35);
    } else {
      this.matRoupa.color.set(this.corOriginal);
      this.matCalca.color.set(this.corOriginal).multiplyScalar(0.55);
      this.matCabeca.color.set(0xffd3a3);
    }
    for (const m of this.materiais) {
      m.transparent = fantasma;
      m.opacity = fantasma ? 0.35 : 1;
    }
    const fundo = time === 'pegador' ? '#d62020dd' : time === 'ajudante' ? this.corTinta + 'dd' : '#000000a0';
    this.tag.material.map.dispose();
    this.tag.material.map = etiqueta(fantasma ? this.nome + ' (esperando)' : this.nome, fundo);
    this.tag.material.needsUpdate = true;
  }

  // Balança braços e pernas quando anda
  animar(dt, andando, noAr) {
    if (andando) this.fase += dt * 10;
    else this.fase *= Math.pow(0.001, dt);
    const a = noAr ? 0.6 : Math.sin(this.fase) * 0.7 * (andando ? 1 : 0);
    this.pernaE.rotation.x = a;
    this.pernaD.rotation.x = noAr ? -0.3 : -a;
    this.bracoE.rotation.x = -a * 0.8;
    this.bracoD.rotation.x = this.arma.visible ? 1.4 : a * 0.8;
  }

  destruir() {
    this.grupo.removeFromParent();
    this.tag.material.map.dispose();
    this.tag.material.dispose();
    for (const m of this.materiais) m.dispose();
  }
}
