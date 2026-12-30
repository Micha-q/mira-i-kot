// Проверка бюджетов из раздела 12 ТЗ: сайт до 300 МБ, файл до 25 МБ.
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const LIMIT_SITE = 300 * 1024 * 1024, LIMIT_FILE = 25 * 1024 * 1024;
const blob=readFileSync('dist/chars/cat.glb');
const model=JSON.parse(blob.subarray(20,20+blob.readUInt32LE(12)).toString());
if(!model.skins?.length ||
   !['Hips','Spine','Neck','Head','Tail1','HindLeftUpperLeg','FrontRightFoot'].every(name=>model.nodes.some(n=>n.name===name)) ||
   !['Idle','LookAround','Walk','Trot','Run','Attack','Jump'].every(name=>model.animations?.some(a=>a.name===name))){
  throw Error('У Мрака нет скелета или анимаций. Нужна анимированная модель.');
}
let total = 0, worst = ['', 0];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f), s = statSync(p);
    if (s.isDirectory()) walk(p); else { total += s.size; if (s.size > worst[1]) worst = [p, s.size]; }
  }
})('dist');
const mb = (n) => (n / 1048576).toFixed(2) + ' МБ';
console.log(`Размер сайта: ${mb(total)} (предел 300 МБ). Самый большой файл: ${worst[0]} — ${mb(worst[1])}`);
if (total > LIMIT_SITE || worst[1] > LIMIT_FILE) { console.error('Бюджет превышен'); process.exit(1); }
