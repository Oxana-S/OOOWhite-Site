import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Новости: один файл .md на новость в src/content/news
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    dateLabel: z.string(),
    summary: z.string(),
    more: z.object({ label: z.string(), href: z.string() }).optional(),
  }),
});

export const collections = { news };
