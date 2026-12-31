// Все задания описаны данными. Нового кода для нового задания не нужно.
import type { Who } from '../world/defs';

export type StepType = 'flag' | 'reach' | 'talk' | 'count';
export interface Step {
  /** Короткая цель (не длиннее 6 слов) и картинка. */
  g: string; i: string;
  type: StepType;
  /** flag: выражение; reach: id метки; talk: id жителя; count: группа. */
  v: string; n?: number;
  who?: Who | 'both' | 'any';
  /** id предмета, к которому ведёт метка и подсказка (по умолчанию v). */
  at?: string;
  /** Кто нужен для подсказки третьей ступени. */
  hint?: Who | 'both';
  set?: string[]; tod?: string; cs?: string; give?: string;
  /** После шага оба героя оказываются у этой метки (после сценки). */
  warp?: string;
}
export interface Quest { id: string; name: string; d: number; main: boolean; giver?: string; req?: string; icon: string; steps: Step[]; give?: string }
export interface Puzzle { id: string; q: string; mira: string[]; cat: string[] }

const f = (g: string, i: string, v: string, x: Partial<Step> = {}): Step => ({ g, i, type: 'flag', v, ...x });
const talk = (g: string, i: string, v: string, x: Partial<Step> = {}): Step => ({ g, i, type: 'talk', v, ...x });
const reach = (g: string, i: string, v: string, x: Partial<Step> = {}): Step => ({ g, i, type: 'reach', v, ...x });
const count = (g: string, i: string, v: string, n: number, x: Partial<Step> = {}): Step => ({ g, i, type: 'count', v, n, ...x });

export const QUESTS: Quest[] = [
  { id: 'o1', name: 'Последний огонёк', d: 1, main: true, icon: '✨', steps: [
    f('Мира, открой окно', '🪟', 'win1', { hint: 'mira' }),
    f('Мрак, скинь ключ с карниза', '🔑', 'key1_down', { at: 'key1', hint: 'cat' }),
    f('Открой дверь ключом', '🚪', 'door1', { hint: 'mira' }),
    talk('Покажи маме след', '👩', 'mama_o1', { cs: 'o1' }),
  ] },
  { id: 'o2', name: 'Голубятня', d: 1, main: true, icon: '🕊️', steps: [
    talk('Найди папу у голубятни', '👨', 'papa_o2'),
    f('Крути вентиль. Мрак — наверх', '🔧', 'ogon2', { hint: 'both', set: ['open2'], tod: 'day', cs: 'o2' }),
  ] },
  { id: 'o3', name: 'Следы на прилавках', d: 2, main: true, icon: '🐾', steps: [
    talk('Мама ждёт на рынке', '👩', 'mama_o3'),
    f('Подкати тележку. Мрак — за хлебом', '🥖', 'bread_down', { at: 'bread', hint: 'both' }),
    f('Отнеси хлеб маме', '🥖', 'bread_mama', { hint: 'both', cs: 'o3' }),
  ] },
  { id: 'o4', name: 'Сквозь пекарню', d: 2, main: true, icon: '🔥', steps: [
    talk('Загляни к пекарю', '🧑‍🍳', 'baker'),
    f('Мрак, открой заслонку', '🔥', 'damper', { hint: 'cat' }),
    f('Мира, раздуй печь', '💨', 'damper&bellows', { at: 'bellows', hint: 'mira', cs: 'o4' }),
  ] },
  { id: 'o5', name: 'Трамвай не едет', d: 2, main: true, icon: '🚋', steps: [
    talk('Папа чинит трамвай', '👨', 'papa_o5'),
    f('Принеси предохранитель', '🔌', 'tramfuse', { hint: 'both' }),
    f('Переведи обе стрелки', '🔀', 'sw1&sw2', { at: 'sw1', hint: 'both', set: ['open3', 'tram'], cs: 'o5' }),
  ] },
  { id: 'o6', name: 'Оранжерея', d: 3, main: true, icon: '🌸', steps: [
    talk('Мама ждёт у оранжереи', '👩', 'mama_o6', { give: 'm_scarf' }),
    f('Открой створки. Мрак — по балкам', '🌸', 'ff1&ff2&ff3', { at: 'ghcrank', hint: 'both', cs: 'o6' }),
  ] },
  { id: 'o7', name: 'Колесо обозрения', d: 3, main: true, icon: '🎡', steps: [
    talk('Папа ждёт у колеса', '👨', 'papa_o7'),
    f('Найди шестерёнку', '⚙️', 'wheelgear', { hint: 'both' }),
    f('Держи рычаг. Мрак — наверх', '🎡', 'ogon7', { hint: 'both', set: ['open4'], tod: 'afternoon', cs: 'o7' }),
  ] },
  { id: 'o8', name: 'Туман в порту', d: 4, main: true, icon: '🏮', steps: [
    talk('Мама машет фонарём', '👩', 'mama_o8', { tod: 'fog' }),
    f('Свети Мраку. Он ищет следы', '🐾', 'tr3', { at: 'tr1', hint: 'both' }),
    f('Повесь фонарь на причале', '🏮', 'lamphook', { hint: 'mira', tod: 'sunset', cs: 'o8' }),
  ] },
  { id: 'o9', name: 'Кран и контейнеры', d: 4, main: true, icon: '🏗️', steps: [
    f('Построй мост краном', '🏗️', 'whdoor', { at: 'crane1', hint: 'both' }),
    f('Включи рубильник на складе', '⚡', 'whpower', { at: 'wcrate', hint: 'both' }),
    f('Зажги маяк', '💡', 'beacon', { hint: 'mira', set: ['open5'], cs: 'o9' }),
  ] },
  { id: 'o10', name: 'Крыши старого города', d: 5, main: true, icon: '🏘️', steps: [
    talk('Папа ждёт в старом городе', '👨', 'papa_o10'),
    f('Почини мост на акведуке', '🪵', 'plankslot', { at: 'plank', hint: 'mira' }),
    f('Мрак, позвони в колокол', '🔔', 'o10bell', { hint: 'cat' }),
    reach('Поднимись к Мраку', '🪜', 'o10meet', { who: 'both', hint: 'both', tod: 'evening', cs: 'o10' }),
  ] },
  { id: 'o11', name: 'Обсерватория', d: 5, main: true, icon: '🔭', steps: [
    reach('Иди к обсерватории', '🔭', 'obs'),
    f('Крути телескоп. Мрак ловит луч', '✨', 'reflect', { at: 'tele', hint: 'both', set: ['ctopen'], cs: 'o11' }),
  ] },
  { id: 'o12', name: 'Часовая башня', d: 5, main: true, icon: '🕰️', steps: [
    reach('Иди к часовой башне', '🕰️', 'ctdoor'),
    f('Подними Мрака лебёдкой', '🪜', 'ctladder', { at: 'ctwinch', hint: 'both' }),
    f('Мрак — на плиту. Мира — выше', '⚙️', 'ctgear', { at: 'ctplate', hint: 'both' }),
    reach('Встретьтесь под колоколом', '🔔', 'cttop', { who: 'both', hint: 'both' }),
    f('Мрак, позови духа', '🔔', 'ctbell', { hint: 'cat', set: ['lights'], tod: 'festival', cs: 'finale', warp: 'ctout' }),
    talk('Мама ждёт на площади', '👩', 'mama_o12', { cs: 'credits' }),
  ] },
  { id: 'epi', name: 'Эпилог', d: 1, main: true, icon: '🏠', steps: [
    talk('Вернись домой к папе', '🏠', 'papa_epi'),
    reach('Зайдите домой вместе', '🏮', 'home', { who: 'both', cs: 'epi' }),
  ] },
  // ---- побочные ----
  { id: 'p1', name: 'Мяч на крыше', d: 1, main: false, giver: 'kid1', icon: '⚽', give: 'c_cap', steps: [
    f('Мрак, скинь мяч с гаража', '⚽', 'ball1_down', { at: 'ball1', hint: 'cat' }), f('Верни мяч мальчику', '⚽', 'p1slot', { hint: 'mira' })] },
  { id: 'p2', name: 'Носки на верёвках', d: 1, main: false, giver: 'gran1', icon: '🧦', give: 'm_beret', steps: [
    count('Собери носки с верёвок', '🧦', 'sock', 5, { hint: 'cat' }), f('Отнеси корзину бабушке', '🧺', 'p2slot', { at: 'basket', hint: 'mira' })] },
  { id: 'p3', name: 'Пять котят', d: 1, main: false, giver: 'catmom', icon: '🐱', give: 'c_bow', steps: [count('Найди пять котят', '🐱', 'kit', 5)] },
  { id: 'p4', name: 'Кормушки с мамой', d: 1, main: false, giver: 'mama_p4', icon: '🐦', give: 'm_green', steps: [
    count('Насыпь зёрна в кормушки', '🌾', 'feed', 3, { hint: 'mira' }), talk('Посиди с мамой', '👩', 'mama_p4')] },
  { id: 'p5', name: 'Пирог целым', d: 2, main: false, giver: 'baker', req: 'o4.done', icon: '🥧', give: 'm_chef', steps: [
    f('Донеси пирог дедушке', '🥧', 'p5slot', { at: 'pie', hint: 'both' })] },
  { id: 'p6', name: 'Рыба для котов', d: 2, main: false, giver: 'catlady', icon: '🐟', give: 'c_fish', steps: [
    count('Собери пять рыбок', '🐟', 'fish', 5), talk('Отнеси рыбу хозяйке котов', '🐈', 'catlady')] },
  { id: 'p7', name: 'Шляпа музыканта', d: 2, main: false, giver: 'musician', icon: '🎩', give: 'c_tophat', steps: [
    f('Мрак, достань шляпу с дерева', '🎩', 'hat1_down', { at: 'hat1', hint: 'cat' }), f('Верни шляпу музыканту', '🎩', 'p7slot', { hint: 'mira' })] },
  { id: 'p8', name: 'Флажки', d: 2, main: false, giver: 'flagman', icon: '🚩', give: 'm_red', steps: [
    f('Мира, повесь флажки на столб', '🚩', 'p8a', { at: 'garland', hint: 'mira' }), f('Мрак, привяжи на крыше', '🚩', 'p8b', { hint: 'cat' })] },
  { id: 'p9', name: 'Змей на дереве', d: 3, main: false, giver: 'kid3', icon: '🪁', give: 'm_blue', steps: [
    f('Держи катушку. Мрак — на ветку', '🪁', 'kite_down', { at: 'spool', hint: 'both' }), f('Верни змея', '🪁', 'p9slot', { hint: 'mira' })] },
  { id: 'p10', name: 'Лодочная гонка', d: 3, main: false, giver: 'kid3b', icon: '⛵', give: 'm_sailor', steps: [1, 2, 3, 4, 5].map((k) => reach('Беги за корабликом', '⛵', `cp${k}`)) },
  { id: 'p11', name: 'Утята идут за Мраком', d: 3, main: false, giver: 'duckmom', icon: '🦆', give: 'c_leaf', steps: [
    count('Мрак, собери утят', '🐥', 'duck', 4, { hint: 'cat' }), reach('Приведи утят к маме-утке', '🦆', 'duckhome', { who: 'cat', hint: 'cat' })] },
  { id: 'p12', name: 'Фотоохота', d: 3, main: false, giver: 'watcher', icon: '📷', give: 'm_pink', steps: [
    count('Сфотографируй пять птиц', '📷', 'bird', 5, { hint: 'mira' }), talk('Покажи снимки', '📷', 'watcher')] },
  { id: 'p13', name: 'Удочка с папой', d: 4, main: false, giver: 'papa_p13', icon: '🎣', give: 'm_straw', steps: [
    count('Найди три части удочки', '🎣', 'rod', 3, { hint: 'mira' }), talk('Отнеси папе', '👨', 'papa_p13'), reach('Порыбачь на причале', '🐟', 'fishspot', { who: 'mira', hint: 'mira' })] },
  { id: 'p14', name: 'Башня из ящиков', d: 4, main: false, giver: 'docker', icon: '📦', give: 'c_sailor', steps: [
    f('Мира, подвинь ящик', '📦', 'c14a', { hint: 'mira' }), f('Подними Мрака. Флаг — наверх', '🚩', 'p14top', { at: 'c14hook', hint: 'both' })] },
  { id: 'p15', name: 'Бутылка с картой', d: 4, main: false, giver: 'sailor', icon: '🍾', give: 'm_pirate', steps: [
    count('Найди бутылку у причала', '🍾', 'bottle', 1), reach('Найди место с крестиком', '❌', 'p15x')] },
  { id: 'p16', name: 'Чайка на маяке', d: 4, main: false, giver: 'keeper', icon: '🕊️', give: 'c_scarf', steps: [
    f('Подними Мрака. Разбуди чайку', '🕊️', 'gull', { at: 'p16bell', hint: 'both' })] },
  { id: 'p17', name: 'Колокольчики', d: 5, main: false, giver: 'bellman', icon: '🎐', give: 'c_bell', steps: [
    f('Держи ручку. Мрак — к колокольчикам', '🎐', 'p17b1&p17b2&p17b3', { at: 'p17tune', hint: 'both' })] },
  { id: 'p18', name: 'Вишнёвое варенье', d: 5, main: false, giver: 'jamgirl', icon: '🍒', give: 'c_cherry', steps: [
    talk('Найди бабушку на террасе', '🍒', 'granjam'), talk('Отнеси варенье девочке', '🍒', 'jamgirl')] },
  { id: 'p19', name: 'Экскурсия по крышам', d: 5, main: false, giver: 'tourist', req: 'o10.done', icon: '🗺️', give: 'c_crown', steps: [1, 2, 3, 4, 5].map((k) => reach('Покажи крышу с флажком', '🚩', `p19m${k}`)) },
  { id: 'p20', name: 'Фонари всей улицы', d: 5, main: false, giver: 'lamplighter', icon: '🏮', give: 'c_star', steps: [
    f('Держи вентиль. Мрак зажигает', '🏮', 'p20l1&p20l2&p20l3&p20l4', { at: 'p20gas', hint: 'both' })] },
  // Высотки: по одному заданию на район, наверх ведут ящики, кондиционеры, леса, труба, плющ и провод.
  { id: 'p21', name: 'Запертая мансарда', d: 1, main: false, giver: 'h1npc', icon: '🚪', give: 'm_violet', steps: [
    f('Мрак, открой дверь через люк', '🔓', 'h1door', { hint: 'cat' }), f('Мира, открой сундук в мансарде', '🎁', 'h1chest', { hint: 'mira' })] },
  { id: 'p22', name: 'Флаг на башне', d: 2, main: false, giver: 'h2npc', icon: '🚩', give: 'c_bluecap', steps: [
    f('Мира, подними мачту на башне', '🚩', 'h2mast', { hint: 'mira' }), f('Мрак, расправь флаг', '🚩', 'h2flag', { hint: 'cat' })] },
  { id: 'p23', name: 'Носки на высоте', d: 3, main: false, giver: 'h3npc', icon: '🧦', give: 'm_stripe', steps: [
    count('Мрак, собери носки на высоте', '🧦', 'hsock', 4, { hint: 'cat' }), f('Мира, натяни верёвку на крыше', '🧺', 'h3line', { hint: 'mira' })] },
  { id: 'p24', name: 'Котёнок в мансарде', d: 4, main: false, giver: 'h4npc', icon: '🐱', give: 'c_sunbow', steps: [
    f('Мрак, открой дверь через люк', '🔓', 'h4door', { hint: 'cat' }), count('Мира, забери котёнка', '🐱', 'h4kit', 1, { hint: 'mira' }), talk('Верни котёнка хозяину', '🐱', 'h4npc')] },
  { id: 'p25', name: 'Вдвоём на башне', d: 5, main: false, giver: 'h5npc', icon: '🏙️', give: 'm_sun', steps: [
    reach('Поднимитесь на башню вдвоём', '🏙️', 'h5top', { who: 'both', hint: 'both' })] },
];
export const MAIN = QUESTS.filter((q) => q.main).map((q) => q.id);
export const QBY: Record<string, Quest> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

/** 29 головоломок на двоих: в каждой есть действие только для Миры и только для Мрака. */
export const PUZZLES: Puzzle[] = [
  { id: 'z1', q: 'o1', mira: ['win1', 'door1'], cat: ['key1'] }, { id: 'z2', q: 'o2', mira: ['valve1'], cat: ['ogon2'] },
  { id: 'z3', q: 'o3', mira: ['cart1'], cat: ['bread'] }, { id: 'z4', q: 'o3', mira: ['bread_mama'], cat: ['yard3'] },
  { id: 'z5', q: 'o4', mira: ['bellows'], cat: ['damper'] }, { id: 'z6', q: 'o5', mira: ['tramfuse'], cat: ['fuse'] }, { id: 'z7', q: 'o5', mira: ['sw1'], cat: ['sw2'] },
  { id: 'z8', q: 'o6', mira: ['ghcrank'], cat: ['ff1', 'ff2', 'ff3'] }, { id: 'z9', q: 'o7', mira: ['wheelgear'], cat: ['gear1'] }, { id: 'z10', q: 'o7', mira: ['wheel'], cat: ['ogon7'] },
  { id: 'z11', q: 'o8', mira: ['lantern', 'lamphook'], cat: ['tr1', 'tr2', 'tr3'] }, { id: 'z12', q: 'o9', mira: ['crane1'], cat: ['whdoor'] }, { id: 'z13', q: 'o9', mira: ['wcrate'], cat: ['whpower'] },
  { id: 'z14', q: 'o10', mira: ['plankslot'], cat: ['o10bell'] }, { id: 'z15', q: 'o11', mira: ['tele'], cat: ['reflect'] },
  { id: 'z16', q: 'o12', mira: ['ctwinch'], cat: ['ctladder'] }, { id: 'z17', q: 'o12', mira: ['ctgear'], cat: ['ctplate'] },
  { id: 'z18', q: 'p2', mira: ['basket', 'p2slot'], cat: ['sock1', 'sock2', 'sock3', 'sock4', 'sock5'] }, { id: 'z19', q: 'p5', mira: ['pie', 'p5slot'], cat: ['p5plate'] },
  { id: 'z20', q: 'p8', mira: ['p8a'], cat: ['p8b'] }, { id: 'z21', q: 'p9', mira: ['spool'], cat: ['kite'] }, { id: 'z22', q: 'p14', mira: ['c14a', 'c14hook'], cat: ['p14top'] },
  { id: 'z23', q: 'p16', mira: ['p16bell'], cat: ['gull'] }, { id: 'z24', q: 'p17', mira: ['p17tune'], cat: ['p17b1', 'p17b2', 'p17b3'] }, { id: 'z25', q: 'p20', mira: ['p20gas'], cat: ['p20l1', 'p20l2', 'p20l3', 'p20l4'] },
  { id: 'z26', q: 'p21', mira: ['h1chest'], cat: ['h1door'] }, { id: 'z27', q: 'p22', mira: ['h2mast'], cat: ['h2flag'] },
  { id: 'z28', q: 'p23', mira: ['h3line'], cat: ['hsock1', 'hsock2', 'hsock3', 'hsock4'] }, { id: 'z29', q: 'p24', mira: ['h4kit1'], cat: ['h4door'] },
];

export interface Outfit { id: string; who: Who; slot: 'hat' | 'neck' | 'jacket'; name: string; shape: string; col: number; src: string }
const o = (id: string, who: Who, slot: Outfit['slot'], name: string, shape: string, col: number, src: string): Outfit => ({ id, who, slot, name, shape, col, src });
/** 29 вещей Мрака и 18 вещей Миры. src — за что даётся: задание, число искорок (s…) или сундук на высотке (h…). */
export const OUTFITS: Outfit[] = [
  o('c_cap', 'cat', 'hat', 'Кепка', 'cap', 0xe85d4a, 'p1'), o('c_bow', 'cat', 'neck', 'Бантик', 'bow', 0xf28ab2, 'p3'), o('c_fish', 'cat', 'neck', 'Рыбка на шнурке', 'tag', 0x4aa3df, 'p6'),
  o('c_tophat', 'cat', 'hat', 'Цилиндр', 'tophat', 0x2b2b3a, 'p7'), o('c_leaf', 'cat', 'hat', 'Листик', 'leaf', 0x6cc070, 'p11'), o('c_sailor', 'cat', 'hat', 'Бескозырка', 'sailor', 0xffffff, 'p14'),
  o('c_scarf', 'cat', 'neck', 'Полосатый шарфик', 'scarf', 0xd8493c, 'p16'), o('c_bell', 'cat', 'neck', 'Колокольчик', 'bell', 0xf2c84b, 'p17'), o('c_cherry', 'cat', 'hat', 'Вишенки', 'cherry', 0xc8243a, 'p18'),
  o('c_crown', 'cat', 'hat', 'Корона', 'crown', 0xf2c84b, 'p19'), o('c_star', 'cat', 'neck', 'Звёздочка', 'star', 0xfff0a0, 'p20'),
  o('c_s6', 'cat', 'neck', 'Красный ошейник', 'collar', 0xe85d4a, 's6'), o('c_s12', 'cat', 'hat', 'Панамка', 'bucket', 0xf2b63c, 's12'), o('c_s18', 'cat', 'neck', 'Синий ошейник', 'collar', 0x4aa3df, 's18'),
  o('c_s24', 'cat', 'hat', 'Колпак повара', 'chef', 0xffffff, 's24'), o('c_s30', 'cat', 'neck', 'Зелёный бант', 'bow', 0x6cc070, 's30'), o('c_s36', 'cat', 'hat', 'Шляпа волшебника', 'cone', 0x6a4fb3, 's36'),
  o('c_s42', 'cat', 'neck', 'Жёлтый шарфик', 'scarf', 0xf2c84b, 's42'), o('c_s48', 'cat', 'hat', 'Пропеллер', 'prop', 0x4aa3df, 's48'), o('c_s54', 'cat', 'hat', 'Цветок', 'flower', 0xf28ab2, 's54'),
  o('m_scarf', 'mira', 'neck', 'Мамин шарф', 'scarf', 0xd8493c, 'o6'), o('m_beret', 'mira', 'hat', 'Берет', 'beret', 0xc8243a, 'p2'), o('m_green', 'mira', 'jacket', 'Зелёная куртка', 'jacket', 0x6cc070, 'p4'),
  o('m_chef', 'mira', 'hat', 'Колпак пекаря', 'chef', 0xffffff, 'p5'), o('m_red', 'mira', 'jacket', 'Красная куртка', 'jacket', 0xe85d4a, 'p8'), o('m_blue', 'mira', 'jacket', 'Синяя куртка', 'jacket', 0x4aa3df, 'p9'),
  o('m_sailor', 'mira', 'hat', 'Бескозырка', 'sailor', 0xffffff, 'p10'), o('m_pink', 'mira', 'jacket', 'Розовая куртка', 'jacket', 0xf28ab2, 'p12'), o('m_straw', 'mira', 'hat', 'Соломенная шляпа', 'bucket', 0xe8cf8a, 'p13'),
  o('m_pirate', 'mira', 'hat', 'Треуголка', 'tophat', 0x3a2f2a, 'p15'),
  o('m_violet', 'mira', 'jacket', 'Сиреневая куртка', 'jacket', 0x9b7fd1, 'p21'), o('c_bluecap', 'cat', 'hat', 'Синяя кепка', 'cap', 0x3f6fd8, 'p22'), o('m_stripe', 'mira', 'neck', 'Голубой шарф', 'scarf', 0x4aa3df, 'p23'),
  o('c_sunbow', 'cat', 'neck', 'Жёлтый бантик', 'bow', 0xf2c84b, 'p24'), o('m_sun', 'mira', 'hat', 'Жёлтая панама', 'bucket', 0xf2c84b, 'p25'),
  o('m_h1', 'mira', 'hat', 'Синий берет', 'beret', 0x3f6fd8, 'h1'), o('m_h2', 'mira', 'jacket', 'Жёлтая куртка', 'jacket', 0xf2c84b, 'h2'), o('m_h3', 'mira', 'hat', 'Шляпа трубочиста', 'tophat', 0x2b2b3a, 'h3'),
  o('m_h4', 'mira', 'jacket', 'Морская куртка', 'jacket', 0x2f4f7a, 'h4'), o('m_h5', 'mira', 'hat', 'Сиреневый берет', 'beret', 0x9b7fd1, 'h5'),
  o('c_h1', 'cat', 'hat', 'Колпак верхолаза', 'cone', 0xe85d4a, 'h1'), o('c_h2', 'cat', 'neck', 'Серебряный колокольчик', 'bell', 0xd8dde4, 'h2'), o('c_h3', 'cat', 'hat', 'Зелёная кепка', 'cap', 0x6cc070, 'h3'),
  o('c_h4', 'cat', 'neck', 'Морской шарфик', 'scarf', 0x2f4f7a, 'h4'), o('c_h5', 'cat', 'hat', 'Золотой цилиндр', 'tophat', 0xf2c84b, 'h5'),
  o('c_s60', 'cat', 'neck', 'Золотой ошейник', 'collar', 0xf2c84b, 's60'), o('c_s66', 'cat', 'hat', 'Розовый пропеллер', 'prop', 0xf28ab2, 's66'),
];

/** Время суток по сюжету. */
export const TODS = ['morning', 'day', 'afternoon', 'fog', 'sunset', 'evening', 'festival'] as const;
export type Tod = (typeof TODS)[number];

/** Реплики жителей: одна короткая фраза или картинки. */
export const SAY: Record<string, string> = {
  mama_o1: '🐾✨ → 🕊️', papa_o2: '🔧 Крути вентиль!', mama_o3: '🥖 Принеси хлеб', baker: '❄️ Печь остыла', papa_o5: '🔌 Нужен предохранитель',
  mama_o6: '🧣 Надень шарф', papa_o7: '⚙️ Где шестерёнка?', mama_o8: '🏮 Возьми фонарь', papa_o10: '👆 Вам на крыши', papa_o10b: '🪜 Поднимайся!',
  mama_o12: '🎆 Какой праздник!', papa_epi: '🏮 Фонарик для духа', mama_p4: '🌾 Покормим птиц?', papa_p13: '🎣 Удочка сломалась',
  kid1: '⚽ Мяч на крыше!', gran1: '🧦 Носки улетели', catmom: '🐱🐱🐱🐱🐱 ?', seller: '🍎🍐🥕', catlady: '🐟 Рыбки бы котам', musician: '🎩 Шляпу сдуло',
  flagman: '🚩 Помоги с флажками', gramps: '🥧 Жду пирог', kid3: '🪁 Змей застрял', kid3b: '⛵ Догони кораблик!', duckmom: '🐥🐥🐥🐥 ?', watcher: '📷 Сними пять птиц',
  docker: '📦 Флаг — на самый верх', sailor: '🍾 Ищи бутылку', keeper: '🕊️ Чайка проспала', bellman: '🎐 Настрой колокольчики', jamgirl: '🍒 Где варенье?',
  granjam: '🍒 Вот варенье', tourist: '🗺️ Покажи крыши', lamplighter: '🏮 Зажги улицу',
  h1npc: '🚪 Мансарда захлопнулась', h2npc: '🚩 Флаг на башне упал', h3npc: '🧦 Носки унесло наверх', h4npc: '🐱 Котёнок заперся наверху', h5npc: '🏙️ Гляньте на город сверху',
};
export const THANKS = ['Спасибо!', 'Ура!', 'Вот здорово!', 'Молодцы!', 'Как хорошо!'];

/** Сценки: кадры с камерой и облачками. at — id предмета, жителя или героя. */
export interface Beat { at: string; say?: string; who?: string; dur: number; fx?: string }
export const CUTSCENES: Record<string, Beat[]> = {
  intro: [{ at: 'biglight1', say: '✨', dur: 2.2, fx: 'fly' }, { at: 'cat', say: '❗', who: 'cat', dur: 1.6 }, { at: 'mira', say: 'Огонёк улетел!', who: 'mira', dur: 2.2 }],
  o1: [{ at: 'mama_o1', say: '🤗', who: 'mama_o1', dur: 1.8 }, { at: 'biglight2', say: '🐾 → 🕊️', dur: 2.2 }],
  o2: [{ at: 'ogon2', say: '✨', dur: 2, fx: 'light' }, { at: 'biglight2', say: '🐾 → 🧺', dur: 2.2 }],
  o3: [{ at: 'mama_o3', say: '🥪 Держи бутерброд', who: 'mama_o3', dur: 2.2 }, { at: 'cat', say: '🐾⬆️', who: 'cat', dur: 1.8 }],
  o4: [{ at: 'bellows', say: '🔥', dur: 1.6, fx: 'light' }, { at: 'biglight4', say: '✨', dur: 2 }],
  o5: [{ at: 'papa_o5', say: '🚋 Поехали!', who: 'papa_o5', dur: 2 }, { at: 'tram2', say: '🚋 → 🌳', dur: 2.2 }],
  o6: [{ at: 'ghcrank', say: '🌸✨', dur: 2, fx: 'light' }, { at: 'cat', say: '🔧 ❓', who: 'cat', dur: 2 }],
  o7: [{ at: 'ogon7', say: '✨', dur: 2, fx: 'light' }, { at: 'papa_o7', say: '👍', who: 'papa_o7', dur: 1.6 }, { at: 'mira', say: '🐾 → ⚓', who: 'mira', dur: 2 }],
  o8: [{ at: 'lamphook', say: '🏮✨', dur: 2, fx: 'light' }, { at: 'cat', say: '🐱💡 Я помню!', who: 'cat', dur: 2.6 }],
  o9: [{ at: 'beacon', say: '💡', dur: 1.6, fx: 'light' }, { at: 'biglight9', say: '✨ → 🏘️', dur: 2.2 }],
  o10: [{ at: 'o10meet', say: '👻 ❓', dur: 2.2, fx: 'spirit' }, { at: 'cat', say: '😺', who: 'cat', dur: 1.6 }, { at: 'mira', say: 'Он убежал…', who: 'mira', dur: 2 }],
  o11: [{ at: 'reflect', say: '✨⭐✨', dur: 2.2, fx: 'light' }, { at: 'ctdoor', say: '⭐ → 🕰️', dur: 2.4 }],
  finale: [{ at: 'ctbell', say: '🔔', dur: 1.6 }, { at: 'cttop', say: '👻 Меня не звали…', dur: 2.6, fx: 'spirit' }, { at: 'mira', say: 'Пойдём с нами!', who: 'mira', dur: 2.2 }, { at: 'cttop', say: '👻 ✨✨✨', dur: 2.4, fx: 'lights' }, { at: 'biglight12', say: '🎆', dur: 2.6, fx: 'lights' }],
  credits: [{ at: 'mama_o12', say: '🤗', who: 'mama_o12', dur: 2 }, { at: 'biglight12', say: '🎆🎆🎆', dur: 3, fx: 'lights' }],
  epi: [{ at: 'papa_epi', say: '🏮', who: 'papa_epi', dur: 2.2 }, { at: 'home', say: '👻 😊', dur: 2.6, fx: 'spirit' }, { at: 'cat', say: 'Мур!', who: 'cat', dur: 1.8 }],
};
