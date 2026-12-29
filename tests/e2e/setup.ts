// Собирает тестового игрока в один файл, чтобы запустить его внутри страницы игры.
import { build } from 'vite';
import { fileURLToPath } from 'node:url';

export default async function globalSetup() {
  await build({
    configFile: false, logLevel: 'error',
    build: { outDir: fileURLToPath(new URL('./.tmp', import.meta.url)), emptyOutDir: true, minify: false, target: 'es2022', lib: { entry: fileURLToPath(new URL('./botpage.ts', import.meta.url)), formats: ['iife'], name: 'MiraBot', fileName: () => 'bot.js' } },
  });
}
