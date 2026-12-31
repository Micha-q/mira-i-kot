// Тело кота поверх симуляции: наклон по опоре, упор носом в стену, край уступа, мягкая ступенька, крен в повороте.
// Симуляция (скорости, прыжки, маршруты) не меняется: считается только то, как тело стоит на том, что под ним.
import type { World, Support, Body } from '../sim/phys';
import type { Hero } from '../sim/sim';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Половина длины и ширины опоры лап. */
export const PAW_L = 0.23, PAW_W = 0.085;
const NOSE = 0.31, DROP = 0.4;

export class CatBody {
  pitch = 0; roll = 0; yaw = 0; x = 0; y = 0; z = 0; speed = 0;
  private px = 0; private py = 0; private pz = 0; private pyaw = 0; private pg = false; private live = false;
  private step = 0; private off = 0; private dyaw = 0; private lean = 0; private nod = 0; private ps = 0;
  private sup: Support = { y: 0, box: null, wire: false };
  private probe: Body = { who: 'cat', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.1, h: 0.26, ground: false, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0 };
  reset() { this.live = false; }
  private at(w: World, x: number, z: number, y: number): number | null { const s = w.support('cat', x, z, 0.04, y, DROP, this.sup); return s.wire || y - s.y > DROP ? null : s.y; }
  update(dt: number, h: Hero, w: World) {
    const k = (r: number) => (dt > 0 ? 1 - Math.exp(-dt * r) : 1);
    const jump = !this.live || Math.hypot(h.x - this.px, h.z - this.pz) > 1.5 || dt <= 0;
    if (jump) { this.step = this.off = this.dyaw = this.lean = this.nod = this.pitch = this.roll = 0; this.ps = h.speed; this.speed = h.speed; this.pyaw = h.yaw; this.px = h.x; this.py = h.y; this.pz = h.z; this.pg = h.ground; this.live = true; }
    const ddx = h.x - this.px, ddz = h.z - this.pz, dl = Math.hypot(ddx, ddz), real = dt > 0 ? dl / dt : h.speed;
    const stand = h.state === 'move' && h.ground && !h.gwire, flat = stand && !h.gbox?.mv;
    // Ступенька: тело не подскакивает на высоту порога за один кадр.
    if (flat && this.pg && !jump) { const dy = h.y - this.py; if (Math.abs(dy) > 0.05 + dl * 1.3 && Math.abs(dy) <= 0.5) this.step = clamp(this.step - dy, -0.5, 0.5); } else if (!stand) this.step = 0;
    this.step *= Math.exp(-dt * 15); if (Math.abs(this.step) < 0.002) this.step = 0;
    // Бег вдоль стены: тело смотрит туда, куда на самом деле движется, а не в стену.
    let ty = 0; const pressed = stand && !!h.hit && h.speed > 1;
    if (pressed && real > 0.9) { const d = wrap(Math.atan2(ddx, ddz) - h.yaw); if (Math.abs(d) < 1.75) ty = d * 0.9; }
    this.dyaw += (ty - this.dyaw) * k(ty ? 10 : 14); this.yaw = h.yaw + this.dyaw;
    // Упёрся в стену: лапы не бегут на месте.
    const sv = stand && h.speed > 0.4 && !h.gbox?.mv ? Math.min(h.speed, real * 1.15) : h.speed; this.speed += (sv - this.speed) * k(sv < this.speed ? 12 : 20);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = fz, rz = -fx;
    let tp = 0, tr = 0, to = 0;
    if (stand) {
      const yf = this.at(w, h.x + fx * PAW_L, h.z + fz * PAW_L, h.y), yb = this.at(w, h.x - fx * PAW_L, h.z - fz * PAW_L, h.y);
      const yl = this.at(w, h.x + rx * PAW_W, h.z + rz * PAW_W, h.y), yr = this.at(w, h.x - rx * PAW_W, h.z - rz * PAW_W, h.y);
      // Наклон по опоре: на скате крыши и на пороге лапы стоят на поверхности.
      tp = clamp(Math.atan2((yb ?? h.y) - (yf ?? h.y), PAW_L * 2), -0.62, 0.62); tr = clamp(Math.atan2((yl ?? h.y) - (yr ?? h.y), PAW_W * 2) * 0.8, -0.5, 0.5);
      // Край уступа: передние лапы не висят в воздухе, тело отходит от кромки.
      if (yf === null && yb !== null) { let t = PAW_L; while (t > 0.04 && this.at(w, h.x + fx * t, h.z + fz * t, h.y) === null) t -= 0.045; to = -(PAW_L - t); }
      else if (yb === null && yf !== null) { let t = PAW_L; while (t > 0.04 && this.at(w, h.x - fx * t, h.z - fz * t, h.y) === null) t -= 0.045; to = PAW_L - t; }
      // Нос и грудь не входят в стену: проверяем точку перед телом тем же расчётом, что и столкновения.
      const p = this.probe, nx = h.x + fx * NOSE, nz = h.z + fz * NOSE; p.x = nx; p.z = nz; p.y = Math.max(h.y, yf ?? h.y) + 0.1; p.hit = null;
      if (w.lateral(p, 0.35)) { const back = -((p.x - nx) * fx + (p.z - nz) * fz); if (back > 0.005) to = Math.min(to, -Math.min(0.27, back)); }
    }
    this.off += (to - this.off) * k(to < this.off ? 22 : 9);
    // Крен в повороте и кивок при разгоне и торможении.
    const rate = dt > 0 ? wrap(h.yaw - this.pyaw) / dt : 0, acc = dt > 0 ? (this.speed - this.ps) / dt : 0;
    this.lean += ((stand ? clamp(-rate * this.speed * 0.011, -0.2, 0.2) : 0) - this.lean) * k(7);
    this.nod += ((stand ? clamp(-acc * 0.0035, -0.05, 0.07) : 0) - this.nod) * k(9);
    this.pitch += (tp - this.pitch) * k(stand ? 13 : 7); this.roll += (tr - this.roll) * k(stand ? 13 : 7);
    this.x = h.x + fx * this.off; this.z = h.z + fz * this.off; this.y = h.y + this.step;
    this.px = h.x; this.py = h.y; this.pz = h.z; this.pyaw = h.yaw; this.pg = h.ground; this.ps = this.speed;
  }
  get rx() { return this.pitch + this.nod; }
  get rzz() { return this.roll + this.lean; }
}
