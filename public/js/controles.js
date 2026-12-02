// =====================================================================
//  CONTROLES
//  PC:      WASD/setas = andar | mouse = olhar | clique = atirar
//           espaço = pular | TAB = placar
//  Celular: joystick (lado esquerdo) | arrastar o lado direito = olhar
//           botões ATIRAR e PULAR
// =====================================================================

export class Controles {
  constructor(canvas, ehToque) {
    this.canvas = canvas;
    this.ehToque = ehToque;
    this.frente = 0;      // -1 .. 1
    this.lado = 0;        // -1 .. 1
    this.yaw = Math.PI;   // olhar para a esquerda/direita
    this.pitch = -0.15;   // olhar para cima/baixo
    this.querPular = false;
    this.atirando = false;
    this.teclas = new Set();
    this.aoPlacar = null;   // função chamada ao apertar TAB
    this.ativo = false;

    this.configurarTeclado();
    this.configurarMouse();
    if (ehToque) this.configurarToque();
  }

  girar(dx, dy) {
    this.yaw -= dx;
    this.pitch = Math.max(-1.25, Math.min(1.0, this.pitch - dy));
  }

  // ---------------- teclado ----------------
  configurarTeclado() {
    const atualizar = () => {
      const t = this.teclas;
      this.frente = (t.has('KeyW') || t.has('ArrowUp') ? 1 : 0) - (t.has('KeyS') || t.has('ArrowDown') ? 1 : 0);
      this.lado = (t.has('KeyD') || t.has('ArrowRight') ? 1 : 0) - (t.has('KeyA') || t.has('ArrowLeft') ? 1 : 0);
    };
    addEventListener('keydown', (e) => {
      if (!this.ativo || e.target.tagName === 'INPUT') return;
      if (e.code === 'Tab') { e.preventDefault(); this.aoPlacar?.(true); return; }
      if (e.code === 'Space') { e.preventDefault(); this.querPular = true; }
      this.teclas.add(e.code);
      atualizar();
    });
    addEventListener('keyup', (e) => {
      if (e.code === 'Tab') { this.aoPlacar?.(false); return; }
      this.teclas.delete(e.code);
      atualizar();
    });
    addEventListener('blur', () => { this.teclas.clear(); atualizar(); this.atirando = false; });
  }

  // ---------------- mouse ----------------
  configurarMouse() {
    const c = this.canvas;
    const travado = () => document.pointerLockElement === c;
    c.addEventListener('mousedown', (e) => {
      if (!this.ativo || this.ehToque) return;
      if (!travado()) { c.requestPointerLock?.(); return; }
      if (e.button === 0) this.atirando = true;
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.atirando = false; });
    addEventListener('mousemove', (e) => {
      if (!this.ativo || !travado()) return;
      this.girar(e.movementX * 0.0024, e.movementY * 0.0024);
    });
  }

  // ---------------- toque (celular) ----------------
  configurarToque() {
    const camada = document.getElementById('toque');
    const base = document.getElementById('joyBase');
    const bolinha = document.getElementById('joyBola');
    let joy = null;   // { id, x, y }
    let olhar = null; // { id, x, y }
    const RAIO = 55;

    camada.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.clientX < innerWidth * 0.45 && !joy) {
        joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
        base.style.display = 'block';
        base.style.left = e.clientX + 'px';
        base.style.top = e.clientY + 'px';
        bolinha.style.transform = 'translate(-50%,-50%)';
      } else if (!olhar) {
        olhar = { id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      camada.setPointerCapture?.(e.pointerId);
    });
    camada.addEventListener('pointermove', (e) => {
      if (joy && e.pointerId === joy.id) {
        let dx = e.clientX - joy.x, dy = e.clientY - joy.y;
        const d = Math.hypot(dx, dy);
        if (d > RAIO) { dx = (dx / d) * RAIO; dy = (dy / d) * RAIO; }
        bolinha.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        this.lado = dx / RAIO;
        this.frente = -dy / RAIO;
      } else if (olhar && e.pointerId === olhar.id) {
        this.girar((e.clientX - olhar.x) * 0.0065, (e.clientY - olhar.y) * 0.0065);
        olhar.x = e.clientX; olhar.y = e.clientY;
      }
    });
    const soltar = (e) => {
      if (joy && e.pointerId === joy.id) {
        joy = null; this.lado = 0; this.frente = 0;
        base.style.display = 'none';
      }
      if (olhar && e.pointerId === olhar.id) olhar = null;
    };
    camada.addEventListener('pointerup', soltar);
    camada.addEventListener('pointercancel', soltar);

    const botao = (id, aoApertar, aoSoltar, mirar = false) => {
      const b = document.getElementById(id);
      let ultimo = null;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('apertado');
        b.setPointerCapture?.(e.pointerId);
        ultimo = { x: e.clientX, y: e.clientY };
        aoApertar();
      });
      // segurando ATIRAR e arrastando o dedo, também dá para mirar
      if (mirar) {
        b.addEventListener('pointermove', (e) => {
          if (!ultimo) return;
          e.stopPropagation();
          this.girar((e.clientX - ultimo.x) * 0.0065, (e.clientY - ultimo.y) * 0.0065);
          ultimo = { x: e.clientX, y: e.clientY };
        });
      }
      const fim = (e) => { e.stopPropagation(); ultimo = null; b.classList.remove('apertado'); aoSoltar?.(); };
      b.addEventListener('pointerup', fim);
      b.addEventListener('pointercancel', fim);
    };
    botao('btnAtirar', () => { this.atirando = true; }, () => { this.atirando = false; }, true);
    botao('btnPular', () => { this.querPular = true; });
  }
}
