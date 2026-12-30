// «Окно» к герою (ТЗ 3.0, C5): всё, что оказалось между камерой и героем, растворяется точками.
// Листва, прохожие и мелкие предметы больше не закрывают кота; стены по-прежнему обходит сама камера.
import * as THREE from 'three';

/** x, y — герой в координатах камеры; z — расстояние до него; w — радиус окна (0 выключает). */
export const SEE = { value: new THREE.Vector4(0, 0, 1, 0) };
/** Плоскость под лапами героя в координатах камеры: землю и опору не трогаем. */
export const SEE_UP = { value: new THREE.Vector4(0, 1, 0, 0) };
type Sh = { uniforms: Record<string, { value: unknown }> };
/** Подключает окно к материалу со своим onBeforeCompile. */
export const see = (s: Sh) => { s.uniforms.uSee = SEE; s.uniforms.uSeeUp = SEE_UP; };

let done = false;
export function installSee() {
  if (done) return; done = true; const C = THREE.ShaderChunk;
  C.clipping_planes_pars_vertex += '\nvarying vec3 vSeeV;';
  C.clipping_planes_vertex += '\nvSeeV = mvPosition.xyz;';
  C.clipping_planes_pars_fragment += '\nvarying vec3 vSeeV; uniform vec4 uSee; uniform vec4 uSeeUp;';
  C.clipping_planes_fragment += `
#ifndef DEPTH_PACKING
if (uSee.w > 0.0) {
  float seeD = -vSeeV.z, seeR = length(vSeeV.xy - uSee.xy * clamp(seeD / uSee.z, 0.0, 1.0));
  float seeA = (1.0 - smoothstep(uSee.w * 0.5, uSee.w, seeR)) * (1.0 - smoothstep(uSee.z - uSee.w * 1.3, uSee.z - uSee.w * 0.62, seeD)) * smoothstep(0.0, 0.12, dot(uSeeUp.xyz, vSeeV) + uSeeUp.w);
  if (seeA > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < seeA * 1.06) discard;
}
#endif`;
  // Материалы без своих правок получают окно по умолчанию.
  THREE.Material.prototype.onBeforeCompile = function (s) { see(s as unknown as Sh); };
}
const v = new THREE.Vector3(), up = new THREE.Vector3();
/** Каждый кадр: где герой относительно камеры. radius 0 — окно закрыто (сценки, меню). */
export function aimSee(cam: THREE.Camera, x: number, y: number, z: number, feet: number, radius: number) {
  if (radius <= 0) { SEE.value.w = 0; return; }
  cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse; v.set(x, y, z).applyMatrix4(inv);
  if (v.z > -0.6) { SEE.value.w = 0; return; }
  SEE.value.set(v.x, v.y, -v.z, radius);
  up.set(0, 1, 0).transformDirection(inv); v.set(0, feet, 0).applyMatrix4(inv); SEE_UP.value.set(up.x, up.y, up.z, -up.dot(v));
}
