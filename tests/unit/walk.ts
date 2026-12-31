// Прохождение основных заданий тестовым игроком с настоящей физикой.
import { Bot } from './bot';
const must = (v: any, msg: string) => { if (!v) throw new Error('не вышло: ' + msg); };

export function playO1(b: Bot) {
  const s = b.sim;
  must(b.nav('mira', b.at('win1')[0] - 0.6, b.at('win1')[2]), 'к окну'); b.act('mira'); must(b.flag('win1'), 'окно открыто');
  must(b.nav('cat', 34.9, 32), 'к тумбе'); must(b.hop('cat', 36.05, 32, 1.5), 'на тумбу');
  must(b.walk('cat', 37.25, 32, { tol: 0.15 }), 'в окно'); must(b.walk('cat', 37.25, 37.2, { tol: 0.15 }), 'карниз 1'); must(b.walk('cat', 31.9, 37.25, { tol: 0.2 }), 'карниз 2');
  b.act('cat'); must(b.flag('key1_down'), 'ключ сбит');
  b.nav('mira', s.items.key1.x, s.items.key1.z, 0.8); b.act('mira'); must(s.mira.carry === 'key1', 'ключ взят');
  b.navTo('mira', 'door1', 0.9); b.act('mira'); must(b.flag('door1'), 'дверь открыта');
  must(b.navTo('mira', 'mama_o1', 1.6), 'к маме'); b.act('mira'); must(s.qs.o1 === -1, 'О1 пройдено');
}
export function playO2(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'papa_o2', 1.6), 'к папе'); b.act('mira'); must(s.qs.o2 === 1, 'поговорили');
  must(b.nav('cat', 163.6, 60, 0.5), 'на платформу'); b.stay('cat');
  must(b.navTo('mira', 'valve1', 1.0), 'к вентилю'); b.act('mira'); must(s.mira.state === 'hold', 'держит вентиль');
  b.use('cat'); b.idle(5); must(s.cat.y > 7, 'Мрак наверху ' + s.cat.y);
  must(b.walk('cat', 169, 60, { tol: 0.6 }), 'к огоньку'); b.act('cat'); must(s.qs.o2 === -1 && b.flag('open2'), 'О2 пройдено');
  b.stay('cat', false);
}
export function playO3(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'mama_o3', 1.6), 'к маме на рынок'); b.act('mira'); must(s.qs.o3 === 1, 'мама попросила хлеб');
  must(b.navTo('mira', 'cart1', 1.6), 'к тележке'); b.act('mira'); must(b.flag('cart1'), 'тележка'); b.idle(8);
  must(b.nav('cat', 219.6, 56.6, 0.3), 'к тележке кот'); must(b.hop('cat', 220.2, 55, 1.2), 'на тележку'); must(b.hop('cat',220.93,53.8,2.07),'на откидной столик'); must(b.hop('cat', 222.6, 55, 3), 'на прилавок');
  must(b.walk('cat', 238, 55), 'край Q'); must(b.walk('cat', 252.5, 55, { tol: 0.25 }), 'верёвка Q-R'); must(b.walk('cat', 260, 58), 'край R'); must(b.walk('cat', 260, 72.5, { tol: 0.25 }), 'верёвка R-X');
  must(b.walk('cat', 262.3, 75, { tol: 0.5 }), 'к хлебу'); b.act('cat'); must(b.flag('bread_down'), 'хлеб сбит');
  b.walk('cat', 270.5, 75, { time: 4 }); b.idle(1);
  must(b.nav('cat', 285, 81.6, 0.3), 'к лазу'); must(b.walk('cat', 285, 78.6, { tol: 0.3 }), 'в лаз'); must(b.walk('cat', 287.5, 72.5, { tol: 0.3 }), 'на плиту'); must(b.flag('yard3'), 'ворота');
  b.stay('cat');
  must(b.nav('mira', s.items.bread.x - 0.7, s.items.bread.z, 0.5), 'к хлебу Мира'); b.act('mira'); must(s.mira.carry === 'bread', 'хлеб взят');
  must(b.navTo('mira', 'bread_mama', 1.0), 'к маме с хлебом'); b.act('mira'); must(s.qs.o3 === -1, 'О3 пройдено');
  b.stay('cat', false);
}
export function playO4(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'baker', 1.6), 'к пекарю'); b.act('mira'); must(s.qs.o4 === 1, 'пекарь');
  must(b.nav('cat', 249.2, 30, 0.3), 'к лазу пекарни'); must(b.walk('cat', 246.5, 30, { tol: 0.3 }), 'в лаз'); must(b.walk('cat', 244.2, 27.3, { tol: 0.5 }), 'к заслонке'); b.act('cat'); must(b.flag('damper'), 'заслонка'); must(b.walk('cat', 246.5, 30, { tol: 0.3 }), 'обратно к лазу'); must(b.walk('cat', 249.2, 30, { tol: 0.4 }), 'из лаза');
  must(b.navTo('mira', 'bellows', 1.0), 'к мехам'); b.act('mira'); b.idle(0.3); must(s.qs.o4 === -1, 'О4 пройдено');
  b.walk('mira', s.mira.x - 1, s.mira.z, { time: 1 });
}
export function playO5(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'papa_o5', 1.6), 'к папе у трамвая'); b.act('mira'); must(s.qs.o5 === 1, 'папа');
  must(b.nav('cat', 350, 59.1, 0.25), 'к плющу E'); must(b.climb('cat', 0, 1, 6), 'по плющу');
  must(b.walk('cat', 342.3, 55), 'к проводу'); must(b.walk('cat', 325.3, 55, { tol: 0.3 }), 'по проводу'); b.act('cat'); must(b.flag('fuse_down'), 'предохранитель сбит');
  must(b.nav('mira', s.items.fuse.x, s.items.fuse.z + 0.8, 0.5), 'к предохранителю'); b.act('mira'); must(s.mira.carry === 'fuse', 'взят');
  must(b.navTo('mira', 'tramfuse', 1.0), 'к трамваю'); b.act('mira'); must(b.flag('tramfuse'), 'вставлен');
  must(b.navTo('mira', 'sw1', 1.0), 'к стрелке'); b.act('mira'); must(b.flag('sw1'), 'стрелка 1');
  b.walk('cat', 325.3, 53, { time: 2 }); b.idle(1);
  must(b.nav('cat', 330, 70.9, 0.25), 'к плющу U'); must(b.climb('cat', 0, -1, 6), 'по плющу U'); must(b.walk('cat', 336.6, 73.2, { tol: 0.6 }), 'к стрелке 2'); b.act('cat');
  must(s.qs.o5 === -1 && b.flag('open3') && b.flag('tram'), 'О5 пройдено');
}
export function playO6(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'mama_o6', 1.6), 'к маме у оранжереи'); b.act('mira'); must(s.qs.o6 === 1 && s.outfits.has('m_scarf'), 'шарф');
  must(b.nav('cat', 473.2, 27, 0.25), 'к шпалере'); must(b.climb('cat', -1, 0, 3.6), 'на балку'); b.stay('cat');
  must(b.navTo('mira', 'ghcrank', 1.0), 'к рукоятке'); b.act('mira'); must(s.mira.state === 'hold', 'держит');
  must(b.walk('cat', 479, 27, { tol: 0.4 }), 'ff1'); b.act('cat'); must(b.walk('cat', 490, 27, { tol: 0.4 }), 'ff2'); b.act('cat');
  must(b.walk('cat', 493, 27, { tol: 0.15 }), 'к перемычке'); must(b.walk('cat', 493, 33, { tol: 0.15 }), 'перемычка'); must(b.walk('cat', 481, 33, { tol: 0.4 }), 'ff3'); b.act('cat');
  must(s.qs.o6 === -1, 'О6 пройдено'); b.stay('cat', false);
  b.walk('cat', 481, 31, { time: 2 }); b.idle(1);
}
export function playO7(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'papa_o7', 1.6), 'к папе у колеса'); b.act('mira'); must(s.qs.o7 === 1, 'папа');
  must(b.nav('cat', 529.7, 100, 0.3), 'к ящику'); must(b.hop('cat', 530.7, 100, 1), 'на ящик'); must(b.hop('cat',531.22,98.95,1.94),'на второй ящик'); must(b.hop('cat', 532.4, 100, 2.8), 'на киоск'); b.act('cat'); must(b.flag('gear1_down'), 'шестерёнка сбита');
  must(b.nav('mira', s.items.gear1.x, s.items.gear1.z + 0.8, 0.5), 'к шестерёнке'); b.act('mira'); must(s.mira.carry === 'gear1', 'взята');
  must(b.navTo('mira', 'wheelgear', 1.0), 'к колесу'); b.act('mira'); must(b.flag('wheelgear'), 'вставлена');
  b.walk('cat', 532.4, 102, { time: 2 }); b.idle(1);
  must(b.nav('cat', 545, 91.6, 0.3), 'к ступеньке'); must(b.hop('cat', 545, 92.9, 1.2), 'на ступеньку'); must(b.hop('cat', 545, 94.8, 2.5), 'на кабинку'); b.stay('cat');
  must(b.navTo('mira', 'wheel', 1.0), 'к рычагу'); b.act('mira'); must(s.mira.state === 'hold', 'держит рычаг');
  b.use('cat'); let up = false; for (let i = 0; i < 60 * 60 && !up; i++) { b.tick(); up = s.cat.y > 20.25 && Math.abs(s.cat.x - 545) < 1.2; }
  must(up, 'кабинка наверху ' + s.cat.y); must(b.walk('cat', 545, 97.6, { tol: 0.5, time: 4 }), 'на площадку'); b.act('cat');
  must(s.qs.o7 === -1 && b.flag('open4'), 'О7 пройдено'); b.stay('cat', false);
}
export function playO8(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'mama_o8', 1.6), 'к маме в порт'); b.act('mira'); must(s.qs.o8 === 1 && s.tod === 'fog', 'туман');
  must(b.navTo('mira', 'lantern', 0.8), 'к фонарю'); b.act('mira'); must(s.mira.carry === 'lantern', 'фонарь взят');
  for (const t of ['tr1', 'tr2', 'tr3']) { const p = b.at(t); must(b.nav('mira', p[0] + 2, p[2] + 1, 0.6), 'Мира к ' + t); b.stay('mira'); must(b.nav('cat', p[0], p[2], 0.6), 'Мрак к ' + t); b.act('cat'); must(b.flag(t), t); b.stay('mira', false); }
  must(b.navTo('mira', 'lamphook', 1.0), 'к крюку'); b.act('mira'); must(s.qs.o8 === -1, 'О8 пройдено');
}
export function playO9(b: Bot) {
  const s = b.sim;
  b.stay('mira'); must(b.nav('cat', 521, 242.6, 0.3), 'к ступеням'); must(b.hop('cat', 521, 241.2, 1.45), 'ст1'); must(b.hop('cat', 521, 240.1, 2.9), 'ст2'); must(b.hop('cat', 521, 239, 4.35), 'ст3'); must(b.hop('cat', 521, 237.4, 5.8), 'на контейнеры');
  must(b.walk('cat', 521.6, 235), 'к краю'); b.stay('cat');
  must(b.navTo('mira', 'crane1', 1.0), 'к крану'); b.act('mira'); must(s.mira.state === 'hold', 'держит кран'); b.use('cat'); b.idle(8);
  must(b.walk('cat', 530.5, 235, { tol: 0.3 }), 'по мосту ' + s.cat.y); must(b.walk('cat', 533, 235, { tol: 0.4, time: 5 }), 'в лаз склада'); b.idle(1.5); must(s.cat.y < 0.1, 'Мрак на складе');
  must(b.navTo('cat', 'whdoor', 0.8), 'к засову'); b.act('cat'); must(b.flag('whdoor'), 'дверь склада'); b.stay('cat', false); b.stay('mira', false);
  must(b.navTo('mira', 'wcrate', 1.7), 'к ящику'); b.act('mira'); must(b.flag('wcrate'), 'ящик'); b.idle(11);
  must(b.nav('cat', 563.9, 241, 0.3), 'к ящику кот'); must(b.hop('cat', 565.2, 241, 1.2), 'на ящик'); must(b.hop('cat',565.94,239.62,2.35),'на высокую тару'); must(b.hop('cat', 567.2, 241, 3.6), 'на полку'); b.act('cat'); must(b.flag('whpower'), 'рубильник');
  must(b.navTo('mira', 'beacon', 1.0), 'к маяку'); b.act('mira'); must(s.qs.o9 === -1 && b.flag('open5'), 'О9 пройдено');
}
export function playO10(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'papa_o10', 1.6), 'к папе в старый город'); b.act('mira'); must(s.qs.o10 === 1, 'папа');
  must(b.nav('mira', 280, 269.3, 0.25), 'к лестнице D'); must(b.climb('mira', 0, 1, 7), 'на крышу D'); must(b.walk('mira', 280, 263.6, { tol: 0.5 }), 'к доске'); b.act('mira'); must(s.mira.carry === 'plank', 'доска');
  must(b.walk('mira', 288, 265), 'к акведуку'); must(b.walk('mira', 305, 265, { tol: 0.4 }), 'по акведуку'); b.act('mira'); must(b.flag('plankslot'), 'мостик');
  must(b.nav('cat', 280, 250.7, 0.25), 'к плющу D'); must(b.climb('cat', 0, -1, 7), 'плющ D'); must(b.walk('cat', 288, 265), 'кот к акведуку'); must(b.walk('cat', 331, 265, { tol: 0.4 }), 'по акведуку кот');
  must(b.walk('cat', 348, 270), 'к проводу E'); must(b.walk('cat', 362.6, 270, { tol: 0.3 }), 'провод E-F'); must(b.walk('cat', 365.2, 270, { tol: 0.5 }), 'к колоколу'); b.act('cat'); must(b.flag('o10bell'), 'колокол'); b.stay('cat');
  b.walk('mira', 305, 261.5, { time: 3 }); b.idle(1.5);
  must(b.nav('mira', 370, 279.3, 0.25), 'к лестнице F'); must(b.climb('mira', 0, 1, 9), 'на крышу F'); must(b.walk('mira', 373, 271), 'к метке'); b.stay('mira'); must(b.walk('cat', 372, 269), 'кот к метке'); b.stay('mira', false);
  must(s.qs.o10 === -1, 'О10 пройдено ' + s.qs.o10 + ' ' + JSON.stringify(b.at('o10meet'))); b.stay('cat', false);
}
export function playO11(b: Bot) {
  const s = b.sim;
  b.walk('mira', 373, 280.5, { time: 4 }); b.idle(1.5); must(b.nav('mira', 346, 257, 0.8), 'к обсерватории'); must(s.qs.o11 === 1, 'дошли');
  b.walk('cat', 372, 280.5, { time: 4 }); b.idle(1.5);
  must(b.nav('cat', 345, 219.7, 0.25), 'к плющу O'); must(b.climb('cat', 0, -1, 8), 'плющ O'); must(b.walk('cat', 334, 223), 'обход 1'); must(b.walk('cat', 334, 246.5), 'обход 2'); must(b.walk('cat', 345, 246.6, { tol: 0.5 }), 'к зеркалу'); b.stay('cat');
  must(b.navTo('mira', 'tele', 1.0), 'к телескопу'); b.act('mira'); must(s.mira.state === 'hold', 'крутит'); b.act('cat');
  must(s.qs.o11 === -1 && b.flag('ctopen'), 'О11 пройдено'); b.stay('cat', false);
  b.walk('cat', 345, 251, { time: 3 }); b.idle(1.5);
}
export function playO12(b: Bot) {
  const s = b.sim;
  must(b.nav('mira', 290, 350, 0.8), 'к башне'); must(s.qs.o12 === 1, 'у башни');
  must(b.nav('cat', 296, 334, 0.4), 'на подъёмник'); b.stay('cat');
  must(b.navTo('mira', 'ctwinch', 1.0), 'к лебёдке'); b.act('mira'); must(s.mira.state === 'hold', 'лебёдка'); b.use('cat'); b.idle(4); must(s.cat.y > 5, 'кот на 1 этаже ' + s.cat.y);
  must(b.walk('cat', 292, 334), 'с подъёмника'); must(b.walk('cat', 292, 338), 'по этажу'); must(b.walk('cat', 286, 344.6, { tol: 0.5 }), 'к крюку'); b.act('cat'); must(b.flag('ctladder'), 'лестница сброшена');
  must(b.walk('cat', 288, 339, { tol: 0.3 }), 'на плиту'); must(b.flag('ctplate'), 'плита'); b.stay('cat');
  must(b.nav('mira', 283.9, 345, 0.25), 'к лестнице 1'); must(b.climb('mira', -1, 0, 5), 'на 1 этаж');
  must(b.walk('mira', 291.5, 345.4), 'к решётке'); must(b.walk('mira', 296.3, 345.4, { tol: 0.2 }), 'за решётку'); must(b.climb('mira', 1, 0, 10), 'на 2 этаж');
  must(b.walk('mira', 290.6, 340.6, { tol: 0.6 }), 'к рычагу'); b.act('mira'); must(b.flag('ctgear'), 'механизм');
  const lift = s.w.mById.ctgearlift; b.use('cat'); must(b.walk('cat', 286.5, 334.5, { tol: 0.4 }), 'к шестерне');
  let ok = false; for (let i = 0; i < 40 * 60 && !ok; i++) { b.tick(); ok = lift.p[1] < 5.02 && lift.wait > 1.5; } must(ok, 'шестерня внизу');
  must(b.walk('cat', 284, 334, { tol: 0.3, time: 3 }), 'на шестерню'); ok = false; for (let i = 0; i < 40 * 60 && !ok; i++) { b.tick(); ok = s.cat.y > 15.95; } must(ok, 'кот наверху ' + s.cat.y);
  must(b.walk('cat', 288, 334, { tol: 0.4, time: 3 }), 'на 3 этаж'); b.stay('cat');
  must(b.walk('mira', 283.9, 345.4, { tol: 0.2 }), 'к лестнице 3'); must(b.climb('mira', -1, 0, 16), 'на 3 этаж Мира');
  must(b.walk('mira', 291, 341.5), 'к метке'); must(b.walk('cat', 292, 339), 'кот к метке'); must(s.qs.o12 === 4, 'встретились ' + s.qs.o12);
  must(b.walk('cat', 290, 339.2, { tol: 0.3 }), 'под балку'); must(b.hop('cat',288.66,338.88,17.08),'на сундук'); must(b.hop('cat', 290, 338, 18.2), 'на балку'); b.act('cat'); must(b.flag('lights') && s.tod === 'festival', 'финал');
  must(s.mira.y < 0.1 && s.cat.y < 0.1 && s.mira.mode === 'follow', 'после сценки герои на площади');
  must(b.navTo('mira', 'mama_o12', 1.6), 'к маме на площадь'); b.act('mira'); must(s.qs.o12 === -1, 'О12 пройдено');
}
export function playEpi(b: Bot) {
  const s = b.sim;
  must(b.navTo('mira', 'tram5', 2.5), 'к остановке'); b.use('mira'); b.tick(); s.tick(1 / 60, { mx: 0, mz: 0, jump: false, jumpHeld: false, act: true, swap: false, call: false });
  must(s.events.some((e) => e.t === 'tramMenu'), 'меню трамвая'); s.events.length = 0; s.travel(1); must(s.w.districtAt(s.mira.x, s.mira.z) === 1, 'приехали');
  must(b.navTo('mira', 'papa_epi', 1.6), 'к папе домой'); b.act('mira'); must(s.qs.epi === 1, 'папа');
  must(b.navTo('mira', 'home', 1.0), 'домой'); b.idle(8); if (s.qs.epi !== -1) must(b.nav('cat', s.mira.x + 1, s.mira.z, 0.8), 'кот домой'); must(s.qs.epi === -1 && b.flag('epi.done'), 'эпилог');
}
export const MAIN_PLAY = [playO1, playO2, playO3, playO4, playO5, playO6, playO7, playO8, playO9, playO10, playO11, playO12, playEpi];
