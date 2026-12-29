// Управление: плавающий джойстик слева, поворот камеры справа, клавиатура и геймпад.
import type { Settings } from './settings';

export class Controls {
  sx = 0; sy = 0; lookX = 0; lookY = 0; lookIdle = 9;
  private jumpP = false; private actP = false; private swapP = false; private callP = false; private pauseP = false; private mapP = false; jumpHeld = false;
  private stickId = -1; private ox = 0; private oy = 0; private lookId = -1; private lx = 0; private ly = 0; private keys = new Set<string>(); private padPrev: boolean[] = [];
  private base: HTMLDivElement; private knob: HTMLDivElement; enabled = false; touchUsed = false;

  constructor(private layer: HTMLElement, private st: Settings) {
    this.base = document.createElement('div'); this.base.className = 'stick'; this.knob = document.createElement('div'); this.knob.className = 'knob'; this.base.appendChild(this.knob); layer.appendChild(this.base);
    const R = () => 56 * this.st.btn;
    layer.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return; if (e.pointerType !== 'mouse') this.touchUsed = true; const w = window.innerWidth; const left = this.st.lefty ? e.clientX > w * 0.55 : e.clientX < w * 0.45;
      if (left && this.stickId < 0) { this.stickId = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.base.style.transform = `translate(${this.ox}px, ${this.oy}px)`; this.base.classList.add('on'); this.knob.style.transform = ''; }
      else if (!left && this.lookId < 0) { this.lookId = e.pointerId; this.lx = e.clientX; this.ly = e.clientY; }
      try { layer.setPointerCapture(e.pointerId); } catch { /* старый Safari */ } e.preventDefault();
    });
    layer.addEventListener('pointermove', (e) => {
      if (e.pointerId === this.stickId) { let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const r = R(), l = Math.hypot(dx, dy); if (l > r) { this.ox += (dx / l) * (l - r); this.oy += (dy / l) * (l - r); this.base.style.transform = `translate(${this.ox}px, ${this.oy}px)`; dx = (dx / l) * r; dy = (dy / l) * r; } this.knob.style.transform = `translate(${dx}px, ${dy}px)`; const ll = Math.min(l, r), m = ll / r, dead = 0.12, want = m < dead ? 0 : (m - dead) / (1 - dead); this.sx = ll > 1e-3 ? (dx / ll) * want : 0; this.sy = ll > 1e-3 ? (-dy / ll) * want : 0; }
      else if (e.pointerId === this.lookId) { const s = 0.0052 * this.st.cam; this.lookX += (e.clientX - this.lx) * s; this.lookY += (e.clientY - this.ly) * s * 0.8 * (this.st.invertY ? -1 : 1); this.lx = e.clientX; this.ly = e.clientY; this.lookIdle = 0; }
    });
    const up = (e: PointerEvent) => { if (e.pointerId === this.stickId) { this.stickId = -1; this.sx = this.sy = 0; this.base.classList.remove('on'); } if (e.pointerId === this.lookId) this.lookId = -1; };
    layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up); layer.addEventListener('lostpointercapture', up);
    layer.addEventListener('wheel', (e) => { e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) { if (e.code === 'Tab' || e.code === 'Space') e.preventDefault(); return; } this.keys.add(e.code);
      if (e.code === 'Space') { this.jumpP = true; e.preventDefault(); } else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'KeyF') this.actP = true; else if (e.code === 'KeyQ' || e.code === 'Tab') { this.swapP = true; e.preventDefault(); } else if (e.code === 'KeyC' || e.code === 'KeyR') this.callP = true; else if (e.code === 'Escape' || e.code === 'KeyP') this.pauseP = true; else if (e.code === 'KeyM') this.mapP = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code)); window.addEventListener('blur', () => { this.keys.clear(); this.release(); });
    // Safari: без масштабирования, выделения и системных жестов поверх игры
    for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false } as any);
    document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  }
  release() { this.stickId = -1; this.lookId = -1; this.sx = this.sy = 0; this.jumpHeld = false; this.base.classList.remove('on'); }
  press(k: 'jump' | 'act' | 'swap' | 'call') { if (k === 'jump') this.jumpP = true; else if (k === 'act') this.actP = true; else if (k === 'swap') this.swapP = true; else this.callP = true; }
  /** Читает состояние за кадр. Нажатия отдаются один раз. */
  poll(dt: number) {
    let x = this.sx, y = this.sy, jh = this.jumpHeld; const k = this.keys; this.lookIdle += dt;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if (k.has('KeyD') || k.has('ArrowRight')) x += 1; if (k.has('KeyW') || k.has('ArrowUp')) y += 1; if (k.has('KeyS') || k.has('ArrowDown')) y -= 1; if (k.has('Space')) jh = true;
    if (k.has('KeyJ')) { this.lookX -= dt * 2; this.lookIdle = 0; } if (k.has('KeyL')) { this.lookX += dt * 2; this.lookIdle = 0; } if (k.has('KeyI')) this.lookY -= dt * 1.4; if (k.has('KeyK')) this.lookY += dt * 1.4;
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let pad: Gamepad | null = null; for (const p of pads) if (p && p.connected) { pad = p; break; }
    if (pad) {
      const ax = (i: number) => { const v = pad!.axes[i] ?? 0; return Math.abs(v) < 0.18 ? 0 : v; }; x += ax(0); y -= ax(1); const rx = ax(2), ry = ax(3); if (rx || ry) { this.lookX += rx * dt * 2.6 * this.st.cam; this.lookY += ry * dt * 1.6 * (this.st.invertY ? -1 : 1); this.lookIdle = 0; }
      const b = (i: number) => !!pad!.buttons[i]?.pressed, edge = (i: number) => { const v = b(i), was = this.padPrev[i]; this.padPrev[i] = v; return v && !was; };
      if (edge(0)) this.jumpP = true; if (b(0)) jh = true; if (edge(2)) this.actP = true; if (edge(3) || edge(5)) this.swapP = true; if (edge(1) || edge(4)) this.callP = true; if (edge(9)) this.pauseP = true; if (edge(8)) this.mapP = true;
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const o = { x, y, jump: this.jumpP, jumpHeld: jh || this.jumpP, act: this.actP, swap: this.swapP, call: this.callP, pause: this.pauseP, map: this.mapP, lookX: this.lookX, lookY: this.lookY };
    this.jumpP = this.actP = this.swapP = this.callP = this.pauseP = this.mapP = false; this.lookX = this.lookY = 0; return o;
  }
}
