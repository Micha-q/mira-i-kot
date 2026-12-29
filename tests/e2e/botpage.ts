// Тестовый игрок для браузера: проходит сюжет в настоящей игре через её же обработчик событий.
import { Bot } from '../unit/bot';
import { MAIN_PLAY } from '../unit/walk';

declare global { interface Window { __mira: any; __bot: { step(i: number): string; count: number } } }

const m = window.__mira;
const bot = new Bot(false, m.sim, (inp) => { m.run(1, inp); if (m.cs) m.skipCs(); });
window.__bot = {
  count: MAIN_PLAY.length,
  step(i: number) {
    try { m.ui.close(); MAIN_PLAY[i](bot); m.skipCs(); return ''; } catch (e: any) {
      const s = m.sim; return `${MAIN_PLAY[i].name}: ${e.message} | Мира ${s.mira.x.toFixed(1)},${s.mira.y.toFixed(1)},${s.mira.z.toFixed(1)} ${s.mira.state} | Мрак ${s.cat.x.toFixed(1)},${s.cat.y.toFixed(1)},${s.cat.z.toFixed(1)} ${s.cat.state}`;
    }
  },
};
