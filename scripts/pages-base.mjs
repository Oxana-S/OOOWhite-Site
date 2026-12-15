// Для просмотра на GitHub Pages сайт живёт не в корне, а в папке /<репозиторий>/.
// Скрипт дописывает эту папку ко всем внутренним ссылкам в готовых файлах.
// Использование: node scripts/pages-base.mjs dist/client /OOOWhite-Site
import fs from 'node:fs';
import path from 'node:path';

const [dir, base] = process.argv.slice(2);
if (!dir || !base) { console.error('usage: pages-base.mjs <dir> </base>'); process.exit(1); }

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : [p];
});

let n = 0;
for (const f of walk(dir)) {
  if (!/\.(html|css)$/.test(f)) continue;
  const s = fs.readFileSync(f, 'utf8');
  const out = s
    .replace(/(href|src|action|data-src)="\/(?!\/)/g, `$1="${base}/`)
    .replace(/url\(\/(?!\/)/g, `url(${base}/`);
  if (out !== s) { fs.writeFileSync(f, out); n++; }
}
console.log(`pages-base: ${n} файлов, папка ${base}`);
