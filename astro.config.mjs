import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import sitemap from '@astrojs/sitemap';

// Страницы собираются заранее (статика), API заявок работает на Node
export default defineConfig({
  site: 'https://ooowhite.ru',
  output: 'static',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  integrations: [sitemap({ filter: (p) => !p.includes('/api/') })],
  server: { host: true, port: 4321 },
});
