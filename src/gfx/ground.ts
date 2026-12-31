// Земля районов: мощёные переулки, тротуары с бордюром, дворы, газоны, площади, вода.
import { CELL, N, type District } from '../world/defs';
import { KERB, bend } from '../world/dress';
import { rng } from '../world/layout';
import { GB, mix, shade } from './gb';

const WALK = 0xcbbfab, CURB = 0xe4d9bf, LINE = 0xf4f1e8;
export function drawGround(g: GB, d: District, cellAt: (x: number, z: number) => string, fills: Set<number>): GB {
  const { ox, oz, pal } = d.def; const water = new GB(); const r = rng(d.def.seed * 7919 + 13);
  const cell = (c: number, rr: number) => (c >= 0 && rr >= 0 && c < N && rr < N ? d.cells[rr][c] : cellAt(ox + c * CELL + 5, oz + rr * CELL + 5));
  const wet = (ch: string) => ch === '~' || ch === ' '; const road = (c: number, rr: number) => cell(c, rr) === '=';
  const yard = d.yard ?? []; const yk = (c: number, rr: number) => (c >= 0 && rr >= 0 && c < N && rr < N ? yard[rr * N + c] ?? 0 : 0); const isG = (c: number, rr: number) => { const o = cell(c, rr); return o === ',' || (o === '.' && yk(c, rr) === 2) || wet(o); };
  const asphalt = mix(pal.road, 0x73788a, 0.69), grass = mix(pal.grass, 0x86c260, 0.5); const cr2 = rng(d.def.seed * 4421 + 9);
  const pav = (x0: number, z0: number, x1: number, z1: number, y: number, col: number, step = 1) => { const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.flat(x0 + ((x1 - x0) * i) / nx + 0.015, z0 + ((z1 - z0) * j) / nz + 0.015, x0 + ((x1 - x0) * (i + 1)) / nx - 0.015, z0 + ((z1 - z0) * (j + 1)) / nz - 0.015, y, shade(col, 0.965 + (((i * 7 + j * 13 + ((x0 + z0) | 0)) % 5) * 0.016))); g.flat(x0, z0, x1, z1, y - 0.006, shade(col, 0.8)); };
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    const ch = d.cells[rr][c]; const x = ox + c * CELL, z = oz + rr * CELL; const j = 0.98 + r() * 0.04; const cr = rng(d.def.seed * 311 + rr * 20 + c);
    if (ch === '~') { g.flat(x, z, x + CELL, z + CELL, -1.7, 0x3f6f7a); water.flat(x, z, x + CELL, z + CELL, -0.45, 0x4fa6c8); continue; }
    const U = cell(c, rr - 1), D = cell(c, rr + 1), L = cell(c - 1, rr), R = cell(c + 1, rr);
    // набережная
    for (const [o, a, b] of [[L, [x, z + CELL], [x, z]], [R, [x + CELL, z], [x + CELL, z + CELL]], [U, [x, z], [x + CELL, z]], [D, [x + CELL, z + CELL], [x, z + CELL]]] as [string, number[], number[]][]) if (wet(o)) g.quad([b[0], -1.7, b[1]], [a[0], -1.7, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], 0xb9b2a4, 0.5, 0.5, 1, 1);
    if (ch === '=') {
      const stone=mix(pal.plaza,0x878694,.48);
      pav(x,z,x+CELL,z+CELL,.008,shade(stone,j),1.26);
      const sU = U !== '=' && !wet(U), sD = D !== '=' && !wet(D), sL = L !== '=' && !wet(L), sR = R !== '=' && !wet(R); const SW = KERB, Y = 0.022;
      const horiz=L==='='&&R==='='&&(U==='=')!==(D==='=');
      const vert=U==='='&&D==='='&&(L==='=')!==(R==='=');
      if(horiz||vert){
        // Обе кромки строит одна сторона. Под дорогой нет прямых бордюров.
        if(horiz?U==='=':L==='='){
          const edge=horiz?z:x;
          const at=(t:number,w:number,y:number)=>{
            const u=(horiz?x:z)+t,v=edge+bend(u,edge)+w;
            return horiz?[u,y,v]:[v,y,u];
          };
          for(let i=0;i<10;i++){
            const strip=(a:number,b:number,ya:number,yb:number,color:number)=>{
              const q=[at(i,a,ya),at(i,b,yb),at(i+1,b,yb),at(i+1,a,ya)];
              if(vert)q.reverse();g.quad(q[0],q[1],q[2],q[3],color);
            };
            strip(-1.97,1.97,.013,.013,asphalt);
            for(const s of [-1,1]){
              const band=(a:number,b:number,h:number,k:number,col:number)=>
                s<0?strip(-b,-a,k,h,col):strip(a,b,h,k,col);
              band(1.97,2.19,.014,.014,0x797879);
              band(2.19,2.23,.014,.063,0x88857e);
              band(2.23,2.4,.063,.063,shade(CURB,.93+.045*(i%3)));
              band(2.4,2.44,.063,.01,0xb5ab9c);
              band(1.80,1.86,.016,.016,0xdcdaca);
            }
          }
          if((c+rr)%3===0){
            const [a,,b]=at(5,1.15,0);
            for(const [rad,col] of [[.32,0x46454a],[.28,0x77757a],[.21,0x56565d],[.19,0x69686b]])g.disc(a,.021-rad*.019,b,rad,col,16);
          }
        }
        continue;
      }
      if (sU) { pav(x, z, x + CELL, z + SW, Y, WALK, 1.6); g.box(x, 0, z + SW, x + CELL, 0.06, z + SW + 0.2, CURB, { ao: 0.2, noBot: true }); }
      if (sD) { pav(x, z + CELL - SW, x + CELL, z + CELL, Y, WALK, 1.6); g.box(x, 0, z + CELL - SW - 0.2, x + CELL, 0.06, z + CELL - SW, CURB, { ao: 0.2, noBot: true }); }
      const za = z + (sU ? SW + 0.2 : 0), zb = z + CELL - (sD ? SW + 0.2 : 0);
      if (sL) { pav(x, z + (sU ? SW : 0), x + SW, z + CELL - (sD ? SW : 0), Y, WALK, 1.6); g.box(x + SW, 0, za, x + SW + 0.2, 0.06, zb, CURB, { ao: 0.2, noBot: true }); }
      if (sR) { pav(x + CELL - SW, z + (sU ? SW : 0), x + CELL, z + CELL - (sD ? SW : 0), Y, WALK, 1.6); g.box(x + CELL - SW - 0.2, 0, za, x + CELL - SW, 0.06, zb, CURB, { ao: 0.2, noBot: true }); }
      for (const [dc, dr] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (!road(c + dc, rr) || !road(c, rr + dr) || road(c + dc, rr + dr) || wet(cell(c + dc, rr + dr))) continue; const x0 = dc < 0 ? x : x + CELL - SW, z0 = dr < 0 ? z : z + CELL - SW; pav(x0, z0, x0 + SW, z0 + SW, Y, WALK); g.box(x0 - (dc > 0 ? 0.2 : 0), 0, z0 - (dr > 0 ? 0.2 : 0), x0 + SW + (dc < 0 ? 0.2 : 0), 0.06, z0 + SW + (dr < 0 ? 0.2 : 0), CURB, { ao: 0.2, noBot: true, noTop: false }); pav(x0, z0, x0 + SW, z0 + SW, 0.062, WALK); }
      continue;
    }
    if (ch === ',' || (ch === '.' && yk(c, rr) === 2)) {
      g.flat(x, z, x + CELL, z + CELL, 0, shade(grass, j));
      for (let i = 0; i < 3; i++) g.disc(x + 1.5 + cr() * 7, 0.008 + i * 0.003, z + 1.5 + cr() * 7, 1 + cr() * 1.6, shade(grass, i % 2 ? 1.07 : 0.94), 9, 0.8 + cr() * 1.4);
      for (let i = 0; i < 6; i++) { const px = x + 0.2 + cr() * 9.6, pz = z + 0.2 + cr() * 9.6, h = 0.04 + cr() * 0.09; const c2 = shade(grass, 0.82 + cr() * 0.3); g.blade(px, pz, h, 0.05, cr() * 3.1, 0.6, c2); g.blade(px + 0.05, pz + 0.03, h * 0.8, 0.045, cr() * 3.1, -0.7, c2); }
      for (const [o, x0, z0, x1, z1] of [[isG(c, rr - 1), x, z, x + CELL, z + 0.2], [isG(c, rr + 1), x, z + CELL - 0.2, x + CELL, z + CELL], [isG(c - 1, rr), x, z, x + 0.2, z + CELL], [isG(c + 1, rr), x + CELL - 0.2, z, x + CELL, z + CELL]] as [boolean, number, number, number, number][]) if (!o) g.box(x0, 0, z0, x1, 0.07, z1, 0xe2ddd0, { ao: 0.15, noBot: true });
      continue;
    }
    if (ch === '_') { g.flat(x, z, x + CELL, z + CELL, 0, shade(0xe6d3a2, j)); for (let i = 0; i < 5; i++) g.disc(x + 1 + cr() * 8, 0.008, z + 1 + cr() * 8, 0.6 + cr(), shade(0xe6d3a2, i % 2 ? 1.05 : 0.95), 8, 0.3 + cr() * 0.5); continue; }
    if (ch === '#') { for (let a = 0; a < 10; a++) g.flat(x + a, z, x + a + 0.96, z + CELL, 0, shade(0xa98660, a % 2 ? 0.92 : 1.02)); g.flat(x, z, x + CELL, z + CELL, -0.02, shade(0xa98660, 0.6)); continue; }
    if (ch === ':') { const q = CELL / 5; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) g.flat(x + a * q + 0.02, z + b * q + 0.02, x + a * q + q - 0.02, z + b * q + q - 0.02, 0, shade(pal.plaza, ((a + b) % 2 ? 1.0 : 0.955) * j)); g.flat(x, z, x + CELL, z + CELL, -0.006, shade(pal.plaza, 0.78)); continue; }
    // дворы и участки
    if (ch === '.' && yk(c, rr) === 3) { const pc = shade(asphalt, 1.08 * j); g.flat(x, z, x + CELL, z + CELL, 0, pc); for (let i = 0; i <= 4; i++) g.flat(Math.max(x, x + i * 2.5 - 0.05), z + 2.2, Math.min(x + CELL, x + i * 2.5 + 0.05), z + 7.8, 0.012, LINE); for (let i = 0; i < 3; i++) g.flat(x + 0.4 + cr() * 7, z + 0.5 + cr() * 8, x + 1.6 + cr() * 8, z + 1.4 + cr() * 8.4, 0.008, shade(pc, 0.94)); continue; }
    const lk = cr(); const lot = fills.has(rr * N + c) ? (lk < 0.2 ? 0 : lk < 0.34 ? 1 : 3) : 3; const isB = ch !== '.';
    if (lot === 0 && !isB) { const gc = mix(grass, 0x9ab86a, 0.4); g.flat(x, z, x + CELL, z + CELL, 0, shade(gc, j)); for (let i = 0; i < 14; i++) { const px = x + 0.3 + cr() * 9.4, pz = z + 0.3 + cr() * 9.4; g.blade(px, pz, 0.14 + cr() * 0.2, 0.05, cr() * 3.1, 0.6, shade(gc, 0.84 + cr() * 0.3)); } for (let i = 0; i < 4; i++) g.disc(x + 1 + cr() * 8, 0.008, z + 1 + cr() * 8, 0.45, 0xd6cfc0, 8, 0.38); }
    else if (lot === 1 && !isB) { const gc = 0xdcd3c0; g.flat(x, z, x + CELL, z + CELL, 0, shade(gc, j)); for (let i = 0; i < 10; i++) g.disc(x + 0.6 + cr() * 8.8, 0.008, z + 0.6 + cr() * 8.8, 0.25 + cr() * 0.5, shade(gc, i % 2 ? 0.93 : 1.05), 7, 0.2 + cr() * 0.4); }
    else {
      // проулки между домами — тот же асфальт, что и на улице, только чуть светлее и в заплатках
      const base = isB ? mix(pal.ground, 0xa3a8b8, 0.62) : mix(asphalt, 0xa3a8b8, 0.3); g.flat(x, z, x + CELL, z + CELL, 0, shade(base, j * (isB ? 0.97 : 1)));
      const jc = shade(base, 0.86); if (isB) for (let i = 0; i < 4; i++) { g.flat(x + i * 2.5 - 0.02, z, x + i * 2.5 + 0.02, z + CELL, 0.01, jc); g.flat(x, z + i * 2.5 - 0.02, x + CELL, z + i * 2.5 + 0.02, 0.01, jc); }
      else for (let i = 0; i < 3; i++) { const px = x + 0.3 + cr() * 7, pz = z + 0.3 + cr() * 7; g.flat(px, pz, Math.min(x + CELL, px + 1 + cr() * 2.4), Math.min(z + CELL, pz + 0.7 + cr() * 1.8), 0.008, shade(base, i % 2 ? 0.93 : 1.05)); }
      if (!isB) { const k = cr(); const px = x + 2 + cr() * 6, pz = z + 2 + cr() * 6;
        if (k < 0.12) { g.disc(px, 0.014, pz, 0.36, 0x7a8088, 12); g.disc(px, 0.018, pz, 0.28, 0x8d939c, 10); }
        else if (k < 0.2) { g.flat(px - 0.3, pz - 0.2, px + 0.3, pz + 0.2, 0.014, 0x6a7078); for (let i = 0; i < 4; i++) g.flat(px - 0.25 + i * 0.14, pz - 0.16, px - 0.19 + i * 0.14, pz + 0.16, 0.018, 0x3a3f48); }
        else if (k < 0.3) { const cs = [0xf7b0c8, 0xb0d8f7, 0xf7e7a0, 0xbfe8b0]; for (let i = 0; i < 6; i++) { const a = i === 2 || i === 4 ? -0.3 : 0, w = i === 2 || i === 4 ? 1.2 : 0.6; g.flat(px - 0.3 + a, pz + i * 0.62, px - 0.3 + a + w, pz + i * 0.62 + 0.58, 0.014, mix(base, cs[i % 4], 0.7)); } }
        else if (k < 0.5) g.disc(px, 0.012, pz, 0.8 + cr(), shade(base, 0.94), 9, 0.5 + cr());
        // сорняки в швах
        for (let i = 0; i < 5; i++) { const wx = x + ((cr() * 4) | 0) * 2.5 + (cr() - 0.5) * 0.1, wz = z + cr() * CELL; g.blade(wx, wz, 0.1 + cr() * 0.12, 0.04, cr() * 3.1, 0.6, shade(grass, 0.9)); g.blade(wx + 0.04, wz + 0.02, 0.08 + cr() * 0.1, 0.035, cr() * 3.1, -0.6, shade(grass, 0.8)); }
      }
    }
  }
  // --- места: мощение переулков и площадей, газон сквера. Лежат поверх клеток, под ногами остаётся та же ровная земля ---
  const inD = (x: number, z: number) => { const c = Math.floor((x - ox) / CELL), rr = Math.floor((z - oz) / CELL); return c >= 0 && rr >= 0 && c < N && rr < N ? d.cells[rr][c] : ' '; };
  /** Точка лежит на проезжей части или бордюре: там мощение площади прерывается. */
  const onRoad = (x: number, z: number) => { const c = Math.floor((x - ox) / CELL), rr = Math.floor((z - oz) / CELL); if (inD(x, z) !== '=') return false; const Lr = cell(c - 1, rr) === '=', Rr = cell(c + 1, rr) === '=', Ur = cell(c, rr - 1) === '=', Dr = cell(c, rr + 1) === '=';
    if (Lr && Rr && Ur !== Dr) { const e = oz + (Ur ? rr : rr + 1) * CELL; return Math.abs(z - e - bend(x, e)) < 2.62; } if (Ur && Dr && Lr !== Rr) { const e = ox + (Lr ? c : c + 1) * CELL; return Math.abs(x - e - bend(z, e)) < 2.62; } return true; };
  const sett = mix(pal.plaza, 0xa49b90, 0.42), Y = 0.019;
  for (const pl of d.places ?? []) {
    if (pl.k === 'lane') {
      const hw = pl.w / 2 - 0.12;
      for (let i = 0; i + 1 < pl.pts.length; i++) {
        const [ax, az] = pl.pts[i], [bx, bz] = pl.pts[i + 1], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz, nz = tx, n = Math.max(1, Math.round(L / 0.92));
        for (let k = 0; k < n; k++) {
          const t0 = (L * k) / n, t1 = (L * (k + 1)) / n, mx = ax + tx * (t0 + t1) / 2, mz = az + tz * (t0 + t1) / 2; const ch = inD(mx, mz); if (ch !== '.' && ch !== ':') continue;
          const P = (t: number, o: number, y = Y) => [ax + tx * t + nx * o, y, az + tz * t + nz * o];
          const tone = shade(sett, 0.95 + 0.07 * (((k * 7 + i * 3) % 5) / 4));
          g.quad(P(t0 + 0.012, hw - 0.3), P(t1 - 0.012, hw - 0.3), P(t1 - 0.012, -hw + 0.3), P(t0 + 0.012, -hw + 0.3), tone);
          // водосток посередине и ряд крупного камня по краям
          g.quad(P(t0, 0.13, Y + 0.002), P(t1, 0.13, Y + 0.002), P(t1, -0.13, Y + 0.002), P(t0, -0.13, Y + 0.002), shade(sett, 0.8));
          for (const sgn of [-1, 1]) { const a = sgn * (hw - 0.3), b2 = sgn * hw; const q = [P(t0 + 0.02, Math.max(a, b2)), P(t1 - 0.02, Math.max(a, b2)), P(t1 - 0.02, Math.min(a, b2)), P(t0 + 0.02, Math.min(a, b2))]; g.quad(q[0], q[1], q[2], q[3], shade(sett, k % 2 ? 0.84 : 0.89)); }
        }
        if (i > 0) { const ch = inD(ax, az); if (ch === '.' || ch === ':') g.disc(ax, Y - 0.002, az, hw, shade(sett, 0.97), 14); }
      }
      continue;
    }
    const [x, z] = pl.pts[0], R = pl.r!, RZ = pl.rz ?? R;
    if (pl.k === 'square') {
      // круговая раскладка: кольца камня расходятся от середины площади
      const rings = Math.round(R / 1.15);
      for (let k = 0; k < rings; k++) {
        const r0 = (R * k) / rings, r1 = (R * (k + 1)) / rings - 0.03, n = Math.max(8, Math.round((Math.PI * (r0 + r1)) / 1.25)), tone = shade(sett, k % 2 ? 0.93 : 1.03), ph = k * 0.37;
        for (let j = 0; j < n; j++) { const a0 = ph + (j / n) * Math.PI * 2 + 0.012 / (r1 || 1), a1 = ph + ((j + 1) / n) * Math.PI * 2 - 0.012 / (r1 || 1), am = (a0 + a1) / 2, rm = (r0 + r1) / 2;
          if ([[r0, a0], [r0, a1], [r1, a0], [r1, a1], [rm, am]].some(([rr2, a]) => onRoad(x + Math.cos(a) * rr2, z + Math.sin(a) * rr2) || inD(x + Math.cos(a) * rr2, z + Math.sin(a) * rr2) === ',')) continue;
          const P = (rr2: number, a: number) => [x + Math.cos(a) * rr2, Y, z + Math.sin(a) * rr2];
          g.quad(P(r0, a0), P(r1, a0), P(r1, a1), P(r0, a1), shade(tone, 0.97 + 0.06 * (((j * 5 + k) % 4) / 3))); }
      }
      // тёмная кайма по краю
      { const n = 48; for (let j = 0; j < n; j++) { const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2; if (onRoad(x + Math.cos(am) * R, z + Math.sin(am) * R) || onRoad(x + Math.cos(am) * (R + 0.3), z + Math.sin(am) * (R + 0.3))) continue; const P = (rr2: number, a: number) => [x + Math.cos(a) * rr2, Y + 0.002, z + Math.sin(a) * rr2]; g.quad(P(R - 0.05, a0), P(R + 0.3, a0), P(R + 0.3, a1), P(R - 0.05, a1), shade(sett, 0.78)); } }
    } else {
      // сквер: газон с каменной каймой, дорожка крест-накрест
      const gc = shade(grass, 1.03), n = 40;
      g.disc(x, Y, z, R, gc, n, RZ); for (let i = 0; i < 7; i++) { const a = cr2() * 6.28, q = Math.sqrt(cr2()) * 0.75; g.disc(x + Math.cos(a) * R * q, Y + 0.003 + i * 0.001, z + Math.sin(a) * RZ * q, 0.9 + cr2() * 1.3, shade(gc, i % 2 ? 1.06 : 0.94), 9, 0.7 + cr2()); }
      for (let j = 0; j < n; j++) { const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2; const P = (k: number, a: number, y: number) => [x + Math.cos(a) * (R + k), y, z + Math.sin(a) * (RZ + k)];
        g.quad(P(0, a0, 0.075), P(0.24, a0, 0.075), P(0.24, a1, 0.075), P(0, a1, 0.075), shade(CURB, 0.93 + 0.05 * (j % 3))); g.quad(P(0.24, a0, 0.075), P(0.24, a0, 0), P(0.24, a1, 0), P(0.24, a1, 0.075), shade(CURB, 0.74)); g.quad(P(0, a0, 0.02), P(0, a0, 0.075), P(0, a1, 0.075), P(0, a1, 0.02), shade(CURB, 0.8)); }
      // дорожка вдоль и поперёк, круглая площадка посередине
      const pc = mix(pal.plaza, 0xe2d6bc, 0.5);
      g.flat(x - 0.85, z - RZ - 0.24, x + 0.85, z + RZ + 0.24, Y + 0.012, pc); g.flat(x - R - 0.24, z - 0.7, x + R + 0.24, z + 0.7, Y + 0.012, shade(pc, 0.97));
      g.disc(x, Y + 0.014, z, 2.1, shade(pc, 1.03), 20); g.disc(x, Y + 0.016, z, 1.2, shade(pc, 0.9), 16);
      for (let i = 0; i < 22; i++) { const a = cr2() * 6.28, q = 0.25 + Math.sqrt(cr2()) * 0.65, px = x + Math.cos(a) * R * q, pz = z + Math.sin(a) * RZ * q; if (Math.abs(px - x) < 1.1 || Math.abs(pz - z) < 1) continue; const h = 0.07 + cr2() * 0.1, c2 = shade(gc, 0.84 + cr2() * 0.28); g.blade(px, pz, h, 0.05, cr2() * 3.1, 0.6, c2); g.blade(px + 0.05, pz + 0.03, h * 0.8, 0.045, cr2() * 3.1, -0.7, c2); }
    }
  }
  return water;
}
