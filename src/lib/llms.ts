// Тексты для нейросетей (llms.txt / llms-full.txt) собираются из тех же данных, что и сайт
import site from '../data/site.json';
import { getCollection } from 'astro:content';

const u = site.site.url;
const c = site.company;

export function short(): string {
  return [
    `# ${c.name}`,
    '',
    `> ${site.site.description}`,
    '',
    '## Страницы',
    `- [Главная](${u}/): технологии, платформы, контакты`,
    `- [Новости](${u}/novosti/)`,
    `- [Школа речевых технологий](${u}/shkola/)`,
    `- [Реквизиты и документы](${u}/rekvizity/)`,
    `- [Контакты](${u}/kontakty/)`,
    `- [Полное описание компании](${u}/llms-full.txt)`,
    '',
    '## Платформы',
    `- [Голосарь](${site.links.golosar}): ${site.platforms.golosar.sub}`,
    `- [Доброслов](${site.links.dobroslov}): ${site.platforms.dobroslov.sub}`,
  ].join('\n');
}

export async function full(): Promise<string> {
  const news = (await getCollection('news')).sort((a, b) => +b.data.date - +a.data.date);
  const p = site.platforms;
  const L: string[] = [];
  L.push(`# ${c.name} — ${c.tagline}`, '', site.site.description, '');
  L.push('## О компании', ...site.about.points.map((x) => `- ${x}`), `- ${site.about.missionLabel}: ${site.about.mission}`, '');
  L.push(`## ${site.timeline.title}`, ...site.timeline.items.map((t) => `- ${t.date}: ${t.text}`), '');
  L.push(`## ${site.core.title}`, site.core.lead, ...site.core.features.map((x) => `- ${x}`), '');
  L.push(`## ${site.tech.title}`, ...site.tech.items.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push(`## Платформа ${p.golosar.name} (${site.links.golosar})`, p.golosar.lead,
    ...p.golosar.directions.map((d) => `- ${d.name} (${p.statuses[d.status as 'work' | 'test']}): ${d.text} — ${d.href}`),
    ...p.golosar.soon.map((d) => `- ${d.name} (${p.statuses.soon}): ${d.text}`), '');
  L.push(`## Платформа ${p.dobroslov.name} (${site.links.dobroslov})`, p.dobroslov.lead, `Для кого: ${p.dobroslov.audiences.join(', ')}.`, '');
  L.push(`## ${site.partners.title}`, ...site.partners.items.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push(`## ${site.security.title}`, ...site.security.items.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push(`## ${site.school.title}`, site.school.page.lead, ...site.school.page.how.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push('## Новости', ...news.map((n) => `- ${n.data.dateLabel}: ${n.data.title}. ${n.data.summary}`), '');
  L.push('## Контакты и реквизиты',
    `- Почта: ${site.contacts.email}`, `- Телефон: ${site.contacts.phone} (${site.contacts.hours})`,
    `- ${c.fullName}, ИНН ${c.inn}, КПП ${c.kpp}, ОГРН ${c.ogrn}`, `- Адрес: ${c.address}`,
    `- Участник «Сколково» ${c.skolkovo}; Московский инновационный кластер, ${c.mik}`);
  return L.join('\n');
}
