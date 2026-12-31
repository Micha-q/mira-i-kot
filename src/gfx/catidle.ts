// Поведение Мрака в покое (ТЗ 3.0, C3): кот не стоит столбом, а живёт.
// Здесь только выбор занятия и позы; сами кости двигает SkinCat.
export type IdleKind = '' | 'look' | 'sniff' | 'meow' | 'shake' | 'bow' | 'arch' | 'sit' | 'lick' | 'wash' | 'scratch' | 'watch' | 'loaf' | 'nap';
export type Posture = 'stand' | 'sit' | 'loaf' | 'nap';
/** Занятия стоя, сидя и позы отдыха: всего 13 состояний, не считая хвоста, взгляда и «прицельной» раскачки. */
export const STAND: IdleKind[] = ['look', 'sniff', 'meow', 'shake', 'bow', 'arch'];
export const SEATED: IdleKind[] = ['lick', 'wash', 'scratch', 'watch'];
export const ALL_IDLE: IdleKind[] = [...STAND, 'sit', ...SEATED, 'loaf', 'nap'];
// Готовые движения (look, sniff, meow) идут в родном темпе модели: 5,0, 4,2 и 2,6 с.
export const IDLE_DUR: Record<string, number> = { look: 5, sniff: 4.2, meow: 2.6, shake: 1.6, bow: 4, arch: 3.6, lick: 4.4, wash: 4.2, scratch: 3, watch: 4.4 };
export const SIT_AFTER = 16, LOAF_AFTER = 100, NAP_AFTER = 150;
/** Сколько кот встаёт, прежде чем начать занятие стоя. */
export const RISE = 1.3;
const BASE: Record<Posture, IdleKind> = { stand: '', sit: 'sit', loaf: 'loaf', nap: 'nap' };

export class IdleBrain {
  kind: IdleKind = ''; posture: Posture = 'stand'; t = 0; dur = 0; idleT = 0; private gap = 3; private last: IdleKind = ''; private next: IdleKind = ''; private meowT = 0; private used: Record<string, number> = {};
  reset(rnd: () => number) { this.kind = ''; this.posture = 'stand'; this.t = 0; this.idleT = 0; this.next = ''; this.gap = 2.4 + rnd() * 1.8; }
  /** Что кот делает сейчас. seated: игра сама усадила кота (ждёт Миру). */
  update(dt: number, idle: boolean, seated: boolean, rnd: () => number): IdleKind {
    this.meowT -= dt;
    if (!idle) { if (this.idleT > 0 || this.kind) this.reset(rnd); return ''; }
    this.idleT += dt; if (seated && this.posture === 'stand') this.posture = 'sit';
    if (this.kind) { this.t += dt; if (this.t >= this.dur) { this.last = this.kind; this.kind = ''; this.gap = 2 + rnd() * 2.4; } }
    else if ((this.gap -= dt) <= 0) {
      if (this.next) { this.kind = this.next; this.next = ''; this.t = 0; this.dur = IDLE_DUR[this.kind]; }
      else if (this.posture === 'stand' && this.idleT > SIT_AFTER) { this.posture = 'sit'; this.gap = 2.4 + rnd(); }
      else if (this.posture === 'sit' && this.idleT > LOAF_AFTER) { this.posture = 'loaf'; this.gap = 5; }
      else if (this.posture === 'loaf' && this.idleT > NAP_AFTER) this.posture = 'nap';
      else if (this.posture === 'stand' || this.posture === 'sit') {
        // Стоя кот выбирает занятия стоя, сидя сначала сидячие, потом встаёт потянуться. Сначала идут занятия, которых ещё не было.
        const sitting = this.posture === 'sit', pool = (seated ? SEATED : sitting ? [...SEATED, ...STAND] : STAND).filter((k) => k !== this.last && (k !== 'meow' || this.meowT <= 0));
        const least = Math.min(...pool.map((k) => this.used[k] ?? 0)), all = pool.filter((k) => (this.used[k] ?? 0) === least), calm = all.filter((k) => SEATED.includes(k)), fresh = sitting && calm.length ? calm : all;
        const pick = fresh[Math.min(fresh.length - 1, Math.floor(rnd() * fresh.length))]; this.used[pick] = (this.used[pick] ?? 0) + 1; if (pick === 'meow') this.meowT = 25;
        // Сидящий кот сначала спокойно встаёт и только потом потягивается или отряхивается.
        if (sitting && STAND.includes(pick)) { this.posture = 'stand'; this.next = pick; this.gap = RISE; } else { this.kind = pick; this.t = 0; this.dur = IDLE_DUR[pick]; }
      } else this.gap = 3;
    }
    return this.kind || BASE[this.posture];
  }
}

type P3 = [number, number, number];
export type PoseMap = Record<string, P3>;
const env = (t: number, d: number, a = 0.8) => { const s = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }; return Math.min(s(t / a), s((d - t) / a)); };
const SIDES = ['Left', 'Right'] as const;

/** Позы «на полу»: сидит, вылизывает лапу, умывается, чешет ухо, буханка, сон. Возвращает высоту и сдвиг таза. */
export function floorPose(P: PoseMap, kind: IdleKind, time: number, t: number, hz0: number): P3 {
  const br = Math.sin(time * 1.7) * 0.01;
  if (kind === 'nap') { const b = Math.sin(time * 1.2) * 0.012; P.Hips = [0.02, 0.5, 0]; P.Spine = [0.05 + b, -0.5, 0]; P.Chest = [0.05, -0.55, 0]; P.Neck = [0.25, -0.55, 0]; P.Head = [0.3, -0.5, 0.2];
    for (const s of SIDES) { P[`Front${s}UpperLeg`] = [-1.25, 0, 0]; P[`Front${s}LowerLeg`] = [2.3, 0, 0]; P[`Front${s}Foot`] = [-1.9, 0, 0]; P[`Front${s}Toes`] = [0, 0, 0]; P[`Hind${s}UpperLeg`] = [-1.3, 0, s === 'Left' ? -0.35 : 0.35]; P[`Hind${s}LowerLeg`] = [2.5, 0, 0]; P[`Hind${s}Foot`] = [-1.45, 0, 0]; P[`Hind${s}Toes`] = [0.3, 0, 0]; }
    P.Tail1 = [0.9, 1.0, 0]; P.Tail2 = [0, 1.1, 0]; P.Tail3 = [0, 1.0, 0]; return [0, 0.058 + b * 0.2, hz0]; }
  if (kind === 'loaf') { // «буханка»: лапы поджаты, голова поднята, глаза щурятся
    P.Hips = [0.03, 0, 0]; P.Spine = [-0.06 + br, 0, 0]; P.Chest = [-0.1, 0, 0]; P.Neck = [-0.22, 0, 0]; P.Head = [0.2 + br, Math.sin(time * 0.31) * 0.22, 0];
    for (const s of SIDES) { P[`Front${s}UpperLeg`] = [-1.2, 0, s === 'Left' ? 0.18 : -0.18]; P[`Front${s}LowerLeg`] = [2.35, 0, 0]; P[`Front${s}Foot`] = [-1.9, 0, 0]; P[`Front${s}Toes`] = [0, 0, 0]; P[`Hind${s}UpperLeg`] = [-1.3, 0, s === 'Left' ? -0.3 : 0.3]; P[`Hind${s}LowerLeg`] = [2.5, 0, 0]; P[`Hind${s}Foot`] = [-1.45, 0, 0]; P[`Hind${s}Toes`] = [0.3, 0, 0]; }
    P.Tail1 = [0.85, 0.9, 0]; P.Tail2 = [0, 1.0, 0]; P.Tail3 = [0, 0.9 + Math.sin(time * 0.9) * 0.2, 0]; return [0, 0.066 + br * 0.2, hz0]; }
  // сидит
  P.Hips = [-0.92, 0, 0]; P.Spine = [-0.1 + br, 0, 0]; P.Chest = [0.22, 0, 0]; P.Neck = [0.5, 0, 0]; P.Head = [0.38 + br, Math.sin(time * 0.45) * 0.3, 0];
  for (const s of SIDES) { P[`Front${s}UpperLeg`] = [0.86, 0, 0]; P[`Front${s}LowerLeg`] = [0.06, 0, 0]; P[`Front${s}Foot`] = [-0.08, 0, 0]; P[`Front${s}Toes`] = [0, 0, 0]; P[`Hind${s}UpperLeg`] = [-0.62, 0, s === 'Left' ? -0.3 : 0.3]; P[`Hind${s}LowerLeg`] = [2.35, 0, 0]; P[`Hind${s}Foot`] = [-1.5, 0, 0]; P[`Hind${s}Toes`] = [0.5, 0, 0]; }
  P.Tail1 = [1.25, 0.5, 0]; P.Tail2 = [0.25, 0.7, 0]; P.Tail3 = [0, 0.7 + Math.sin(time * 1.3) * 0.25, 0];
  const d = IDLE_DUR[kind] ?? 1, e = kind === 'sit' ? 0 : env(t, d), mixTo = (n: string, v: P3) => { const a = P[n]; a[0] += (v[0] - a[0]) * e; a[1] += (v[1] - a[1]) * e; a[2] += (v[2] - a[2]) * e; };
  if (kind === 'lick') { const lap = Math.sin(t * 6); // вылизывает переднюю лапу
    mixTo('FrontRightUpperLeg', [-0.55, 0, -0.22]); mixTo('FrontRightLowerLeg', [1.75, 0, 0]); mixTo('FrontRightFoot', [-0.75 + lap * 0.12, 0, 0]);
    mixTo('Chest', [0.34, 0, 0]); mixTo('Neck', [0.78, 0.1, 0]); mixTo('Head', [0.78 + lap * 0.13, 0.16, 0.1]); }
  else if (kind === 'wash') { const rub = Math.sin(t * 4.6); // умывается лапой
    mixTo('FrontLeftUpperLeg', [-0.72 + rub * 0.2, 0, 0.3]); mixTo('FrontLeftLowerLeg', [2.0 - rub * 0.25, 0, 0]); mixTo('FrontLeftFoot', [-1.0, 0, 0]);
    mixTo('Neck', [0.62, -0.12, 0]); mixTo('Head', [0.62 + rub * 0.08, -0.2, -0.3 - rub * 0.1]); }
  else if (kind === 'scratch') { const k = Math.sin(t * 19); // чешет за ухом задней лапой
    mixTo('Hips', [-0.9, 0, 0.1]); mixTo('Spine', [-0.08, 0, 0.1]); mixTo('HindRightUpperLeg', [-1.75, 0, 0.5]); mixTo('HindRightLowerLeg', [1.2 + k * 0.2, 0, 0]); mixTo('HindRightFoot', [-0.5 + k * 0.25, 0, 0]);
    mixTo('Neck', [0.62, 0.3, 0.2]); mixTo('Head', [0.5, 0.42, 0.55 + k * 0.04]); }
  else if (kind === 'watch') { const s = Math.sin(t * 1.45), tilt = Math.max(-1, Math.min(1, s * 1.6)); // с любопытством наклоняет голову то влево, то вправо
    mixTo('Neck', [0.42, 0, 0]); mixTo('Head', [0.3, s * 0.12, 0.3 * tilt * (1.5 - 0.5 * tilt * tilt)]); mixTo('Tail3', [0, 0.7 + Math.sin(t * 5) * 0.4, 0]); }
  return [0, 0.085, hz0 + 0.02];
}

/** Занятия стоя: добавки к углам костей поверх готовой анимации. */
export function standAdd(A: PoseMap, kind: IdleKind, t: number): number {
  const d = IDLE_DUR[kind] ?? 1; let dy = 0;
  if (kind === 'bow') { const e = env(t, d, 1.3), hold = 1 + Math.sin(t * 2.2) * 0.04; // потягивается, прогибая спину и вытягивая передние лапы
    A.Hips = [0.42 * e * hold, 0, 0]; A.Spine = [-0.1 * e, 0, 0]; A.Neck = [-0.5 * e, 0, 0]; A.Head = [-0.2 * e, 0, 0]; A.Tail1 = [-0.5 * e, 0, 0];
    for (const s of SIDES) { A[`Front${s}UpperLeg`] = [-1.05 * e, 0, 0]; A[`Front${s}LowerLeg`] = [-0.25 * e, 0, 0]; A[`Front${s}Foot`] = [0.3 * e, 0, 0]; A[`Hind${s}UpperLeg`] = [-0.42 * e, 0, 0]; } }
  else if (kind === 'arch') { const e = env(t, d, 1.2); dy = 0.034 * e; // выгибает спину дугой
    A.Hips = [-0.46 * e, 0, 0]; A.Spine = [0.5 * e, 0, 0]; A.Chest = [0.38 * e, 0, 0]; A.Neck = [0.1 * e, 0, 0]; A.Head = [-0.12 * e, 0, 0]; A.Tail1 = [-0.5 * e, 0, 0];
    for (const s of SIDES) { A[`Front${s}UpperLeg`] = [-0.42 * e, 0, 0]; A[`Hind${s}UpperLeg`] = [0.46 * e, 0, 0]; } }
  else if (kind === 'shake') { const e = env(t, d, 0.55), w = t * 14; // отряхивается от носа до хвоста, мягкой волной
    A.Head = [0, 0, Math.sin(w) * 0.15 * e]; A.Neck = [0, 0, Math.sin(w - 0.5) * 0.09 * e]; A.Chest = [0, 0, Math.sin(w - 1.1) * 0.09 * e]; A.Spine = [0, 0, Math.sin(w - 1.8) * 0.07 * e]; A.Hips = [0, 0, Math.sin(w - 2.5) * 0.04 * e]; A.Tail1 = [0, Math.sin(w - 3.1) * 0.25 * e, 0]; }
  return dy;
}
