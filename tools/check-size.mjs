// Проверка бюджетов из раздела 12 ТЗ: сайт до 300 МБ, файл до 25 МБ.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const LIMIT_SITE = 300 * 1024 * 1024, LIMIT_FILE = 25 * 1024 * 1024;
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
