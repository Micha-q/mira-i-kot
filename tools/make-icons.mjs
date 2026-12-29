// Рисует значки приложения из одного SVG. Запуск: node tools/make-icons.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3a7a"/><stop offset=".62" stop-color="#6a5fb8"/><stop offset="1" stop-color="#ff9a6a"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<g fill="#fff" opacity=".9"><circle cx="76" cy="84" r="5"/><circle cx="210" cy="52" r="4"/><circle cx="420" cy="70" r="5"/><circle cx="330" cy="120" r="3"/><circle cx="130" cy="160" r="3"/></g>
<circle cx="400" cy="150" r="46" fill="#ffe9a0"/><circle cx="400" cy="150" r="74" fill="#ffe9a0" opacity=".22"/>
<path d="M0 512V372h70v-52h64v40h52v-78h84v58h56v-44h74v70h112v146z" fill="#1c2440"/>
<g fill="#ffd45e"><rect x="22" y="398" width="16" height="20" rx="3"/><rect x="90" y="344" width="16" height="20" rx="3"/><rect x="204" y="308" width="16" height="20" rx="3"/><rect x="240" y="352" width="16" height="20" rx="3"/><rect x="346" y="330" width="16" height="20" rx="3"/><rect x="430" y="400" width="16" height="20" rx="3"/></g>
<g transform="translate(96 150)"><circle cx="36" cy="150" r="30" fill="#5a3a2a"/><circle cx="204" cy="150" r="30" fill="#5a3a2a"/><path d="M40 300c0-56 36-80 80-80s80 24 80 80z" fill="#f2c84b"/><circle cx="120" cy="140" r="78" fill="#f6c9a0"/><path d="M40 132c0-58 38-84 80-84s80 26 80 84c-26-4-42-22-50-44-22 26-64 44-110 44z" fill="#5a3a2a"/><circle cx="92" cy="150" r="10" fill="#1c2440"/><circle cx="148" cy="150" r="10" fill="#1c2440"/><circle cx="74" cy="176" r="12" fill="#f59a8a" opacity=".6"/><circle cx="166" cy="176" r="12" fill="#f59a8a" opacity=".6"/><path d="M100 180q20 16 40 0" stroke="#1c2440" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<g transform="translate(290 268)"><path d="M14 96L20 10l56 42zM166 96L160 10l-56 42z" fill="#14141c"/><ellipse cx="90" cy="120" rx="88" ry="76" fill="#14141c"/><ellipse cx="56" cy="112" rx="19" ry="23" fill="#ffd23a"/><ellipse cx="124" cy="112" rx="19" ry="23" fill="#ffd23a"/><ellipse cx="56" cy="112" rx="6.5" ry="19" fill="#14141c"/><ellipse cx="124" cy="112" rx="6.5" ry="19" fill="#14141c"/><path d="M82 142h16l-8 10z" fill="#f59ab0"/></g>
</svg>`;
mkdirSync('public/icons', { recursive: true }); writeFileSync('public/icons/icon.svg', svg);
const b = await chromium.launch();
for (const [name, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['apple-touch-icon.png', 180, 0], ['icon-maskable-512.png', 512, 48]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<body style="margin:0;background:#2b3a7a"><div style="width:${size}px;height:${size}px;padding:${pad}px;box-sizing:border-box;background:linear-gradient(#2b3a7a,#6a5fb8 62%,#ff9a6a)">${svg.replace('<svg ', `<svg width="${size - pad * 2}" height="${size - pad * 2}" `)}</div></body>`);
  await p.screenshot({ path: 'public/icons/' + name }); await p.close();
}
await b.close();
