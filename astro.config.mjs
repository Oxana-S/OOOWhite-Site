import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

// Страницы собираются заранее (статика), API заявок работает на Node
export default defineConfig({
  site: 'https://ooowhite.ru',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (p) => !p.includes('/api/') && !p.includes('/admin') })],
  // формы админки защищены своим токеном (src/middleware.ts); проверка Origin мешает за прокси nginx
  security: { checkOrigin: false },
  server: { host: true, port: 4321 },
});
