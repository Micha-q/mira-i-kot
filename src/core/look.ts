// Ключи лежат в wear выбранной ячейки. Отсутствующие и старые значения безопасны.
export const choices = {
  style: ['Причёска', 'Прямые', 'Волны', 'Зачёс назад'],
  length: ['Длина', 'Каре', 'Чуть ниже плеч', 'До лопаток'],
  hair: ['Волосы', 'Шоколад', 'Чёрные', 'Каштан', 'Медные', 'Мёд', 'Слива'],
  shirt: ['Верх', 'Свитер', 'Тельняшка', 'Реглан', 'В горошек'],
  fabric: ['Цвет верха', 'Ваниль', 'Коралл', 'Мята', 'Сирень', 'Море', 'Манго'],
  pants: ['Брюки', 'Джинсы', 'Вельвет', 'С лампасами', 'Светлые'],
  shoes: ['Обувь', 'Кеды', 'Ботинки', 'Кроссовки'],
  leather: ['Цвет обуви', 'Молоко', 'Вишня', 'Индиго', 'Мята', 'Лимон', 'Сирень']
} as const;
export type Feature=keyof typeof choices;
export const swatches = {
  hair: [0x301e24,0x171624,0x693e2c,0xad5029,0xdba96a,0x62375c],
  fabric:[0xffefcf,0xf06454,0x53b9a6,0xb395ed,0x3687c4,0xf5ac2d],
  leather:[0xfff5dc,0xcb394b,0x344377,0x43b5a1,0xf9bc36,0xa978d8]
};
export function choice(w:Record<string,string>,f:Feature){
  const n=Number(w['look.'+f]);return Number.isInteger(n)&&n>=0&&n<choices[f].length-1?n:f==='length'?1:0;
}
