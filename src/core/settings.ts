// Настройки игры: хранятся отдельно от сохранений, чтобы действовать сразу во всех ячейках.
export interface Settings {
  music: number; sfx: number; quality: 'auto' | 'high' | 'low'; cam: number; invertY: boolean; btn: number; lefty: boolean;
  lessMotion: boolean; bigText: boolean; hints: boolean; breakMin: number; installSeen: boolean; perf: boolean; letterSeen: boolean;
}
export const DEFAULTS: Settings = { music: 0.6, sfx: 0.8, quality: 'auto', cam: 1, invertY: false, btn: 1, lefty: false, lessMotion: false, bigText: false, hints: true, breakMin: 0, installSeen: false, perf: false, letterSeen: false };
const KEY = 'mira.settings';
export function loadSettings(): Settings {
  try { const raw = JSON.parse(localStorage.getItem(KEY) || '{}'); const s: any = { ...DEFAULTS }; for (const k in DEFAULTS) if (typeof raw[k] === typeof (DEFAULTS as any)[k]) s[k] = raw[k]; return s; } catch { return { ...DEFAULTS }; }
}
export function saveSettings(s: Settings) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* хранилище недоступно: настройки живут до закрытия */ } }
