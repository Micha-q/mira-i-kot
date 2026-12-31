// Надёжное нажатие пальцем. Safari не присылает click, если палец во время касания чуть сдвинулся,
// а страница запрещает прокрутку. Поэтому кнопка срабатывает по отпусканию пальца, а запоздавший click гасится.
export const TAP_SLOP = 16;
export function fastTap(root: Document | HTMLElement = document) {
  let id = -1, btn: HTMLButtonElement | null = null, x = 0, y = 0, done = -1e9;
  const drop = () => { id = -1; btn = null; };
  root.addEventListener('pointerdown', (ev) => {
    const e = ev as PointerEvent; if (e.pointerType === 'mouse') return;
    const b = (e.target as HTMLElement).closest?.('button') as HTMLButtonElement | null;
    if (!b || b.dataset.hold) { drop(); return; } id = e.pointerId; btn = b; x = e.clientX; y = e.clientY;
  }, true);
  root.addEventListener('pointerup', (ev) => {
    const e = ev as PointerEvent; if (e.pointerId !== id || !btn) return; const b = btn; drop();
    if (!b.isConnected || b.disabled || Math.hypot(e.clientX - x, e.clientY - y) > TAP_SLOP) return;
    const r = b.getBoundingClientRect(), m = 10; if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
    done = e.timeStamp; b.click();
  }, true);
  root.addEventListener('pointercancel', (ev) => { if ((ev as PointerEvent).pointerId === id) drop(); }, true);
  // Настоящий click от того же касания пришёл следом: действие уже выполнено, второй раз не нужно.
  root.addEventListener('click', (ev) => { const e = ev as MouseEvent; if (e.isTrusted && e.detail > 0 && e.timeStamp - done < 600) { e.stopPropagation(); e.preventDefault(); } }, true);
}
