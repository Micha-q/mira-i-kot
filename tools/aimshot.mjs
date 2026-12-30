// Кадр прицельного прыжка: Q=high node tools/shot.mjs aim 1180 550 ./aimshot.mjs
export default async function (p, name) {
  await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click();
  await p.waitForFunction(() => window.__mira.mode === 'play');
  await p.evaluate(async () => { for (let i = 1; i <= 5; i++) await window.__mira.gfx.prepare?.(i); });
  // Места для кадра: невысокие опоры рядом со стартом, с открытым подходом.
  const views = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : await p.evaluate(() => {
    const s = window.__mira.sim, c = s.cat, out = [];
    for (const b of s.w.boxes) {
      if (b.g !== 'w' || b.frame || b.mv || b.when || b.gable || b.bounce || b.y0 > 0.05) continue;
      const top = b.y1, sx = b.x1 - b.x0, sz = b.z1 - b.z0; if (top < 0.45 || top > 1.2 || sx < 0.9 || sz < 0.9 || sx > 5 || sz > 5) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; if (Math.hypot(cx - 106, cz - 96) > 70 || !s.w.free('cat', cx, top + 0.05, cz, c.r, c.h)) continue;
      const D = 2.3, sides = [[cx, b.z0 - D, 0], [cx, b.z1 + D, Math.PI], [b.x0 - D, cz, Math.PI / 2], [b.x1 + D, cz, -Math.PI / 2]];
      const sd = sides.find(([x, z, f]) => [0.4, 1.2, 2.2, 3.4, 4.6].every((k) => s.w.free('cat', x - Math.sin(f) * k, 0.05, z - Math.cos(f) * k, c.r + 0.3, 1.6)) && s.zoneAt(x, z) < 0); if (!sd) continue;
      out.push([sd[0], sd[1], sd[2] + Math.PI + 0.55, 'k' + out.length, sd[2], 0.62]); if (out.length >= 6) break;
    }
    return out;
  });
  for (const [x, z, yaw, tag, face, pow] of views) {
    const out = await p.evaluate(([x, z, yaw, face, pow]) => {
      const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null);
      if (!g.frameOrig) { g.frameOrig = g.frame.bind(g); g.frame = () => {}; s.tickOrig = s.tick.bind(s); s.tick = () => {}; }
      Object.assign(s.cat, { x, y: .02, z, vx: 0, vy: 0, vz: 0, yaw: face, state: 'move', ground: true, gbox: null, prep: 0, aim: 0, lock: false, jb: 0 }); Object.assign(s.mira, { x: x - Math.sin(face) * 2.4 + Math.cos(face) * 1.3, y: .1, z: z - Math.cos(face) * 2.4 - Math.sin(face) * 1.3, mode: 'wait', yaw: face });
      s.active = 'cat'; g.yaw = yaw; g.pitch = .2; g.cine = null;
      const tk = (i) => { s.tickOrig(1 / 60, { mx: 0, mz: 0, jump: false, jumpHeld: false, act: false, swap: false, call: false, assist: true, ...i }); s.events.length = 0; };
      const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {};
      for (let i = 0; i < 30; i++) tk({}); g.snapCamera(); g.cullT = 0; tk({ jump: true, jumpHeld: true });
      for (let i = 0; i < 70; i++) { tk({ jumpHeld: true, mx: Math.sin(face) * pow, mz: Math.cos(face) * pow }); if (i % 6 === 0) g.frameOrig(.1, .1, { dx: 0, dy: 0 }); }
      g.renderer.render = render; g.frameOrig(.02, .02, { dx: 0, dy: 0 });
      return [s.cat.aim, s.aimN, ...s.aimEnd];
    }, [x, z, yaw, face, pow]);
    console.log(tag, out.map((v) => +v.toFixed(2)).join(' ')); await p.screenshot({ path: `/tmp/shots/${name}-${tag}.png`, timeout: 90000 });
  }
}
