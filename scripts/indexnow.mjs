// Сообщить Яндексу (и другим поисковикам IndexNow) об адресах сайта после обновления.
// Запускается из deploy/update.sh после сборки. Ключ — site.json → seo.indexNowKey, файл ключа — public/<ключ>.txt
import fs from 'node:fs';
const site = JSON.parse(fs.readFileSync(new URL('../src/data/site.json', import.meta.url)));
const key = site.seo.indexNowKey;
const host = new URL(site.site.url).host;
const xml = fs.readFileSync(new URL('../dist/client/sitemap-0.xml', import.meta.url), 'utf8');
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const r = await fetch('https://yandex.com/indexnow', {
  method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `${site.site.url}/${key}.txt`, urlList }),
});
console.log(`IndexNow: ${r.status}, адресов ${urlList.length}`);
