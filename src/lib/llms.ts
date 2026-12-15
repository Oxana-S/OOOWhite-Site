// Тексты для нейросетей (llms.txt / llms-full.txt) собираются из тех же данных, что и сайт
import site from '../data/site.json';
import { getCollection } from 'astro:content';
import { plain } from './text';

const u = site.site.url;
const c = site.company;
const H = site.home;
const p = H.platforms;

export function short(): string {
  return [
    `# ${c.name}`, '', `> ${site.site.description}`, '',
    '## Страницы',
    `- [Главная](${u}/): технологии, платформы, контакты`,
    `- [Новости](${u}/novosti/)`,
    `- [${site.schoolPage.title}](${u}/shkola/)`,
    `- [${site.requisitesPage.title}](${u}/rekvizity/)`,
    `- [${site.contactsPage.title}](${u}/kontakty/)`,
    `- [Полное описание компании](${u}/llms-full.txt)`, '',
    '## Платформы',
    `- [${p.golosar.name}](${site.links.golosar}): ${p.golosar.sub}`,
    `- [${p.dobroslov.name}](${site.links.dobroslov}): ${p.dobroslov.sub}`,
  ].join('\n');
}

export async function full(): Promise<string> {
  const news = (await getCollection('news')).sort((a, b) => +b.data.date - +a.data.date);
  const L: string[] = [];
  const st = p.statuses as Record<string, string>;
  L.push(`# ${c.name} — ${c.tagline}`, '', site.site.description, '', plain(H.hero.title), '');
  L.push(`## ${H.about.title}`, ...H.about.points.map((x) => `- ${x}`), `- ${H.about.quote}`, '');
  L.push(`## ${H.timeline.title}`, ...H.timeline.items.map((t) => `- ${t.date}: ${t.text}`), '');
  L.push(`## ${H.core.title}`, H.core.lead, ...H.core.features.map((x) => `- ${x}`), '');
  L.push(`## ${H.tech.title}`, ...H.tech.items.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push(`## Платформа ${p.golosar.name} (${site.links.golosar})`, p.golosar.lead,
    ...p.golosar.dirs.map((d) => `- ${d.name} (${st[d.status]}): ${d.text}${d.href ? ` — ${d.href}` : ''}`), '');
  L.push(`## Платформа ${p.dobroslov.name} (${site.links.dobroslov})`, p.dobroslov.lead, `Для кого: ${p.dobroslov.audiences.join(', ')}.`, '');
  L.push(`## ${H.partners.title}`, ...H.partners.items.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push(`## ${H.security.title}`, ...H.security.items.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push(`## ${site.schoolPage.title}`, site.schoolPage.lead, ...site.schoolPage.steps.map((t) => `- ${t.title}: ${t.text}`),
    `${site.schoolPage.whoTitle}:`, ...site.schoolPage.who.map((t) => `- ${t.title}: ${t.text}`), '');
  L.push('## Новости', ...news.map((n) => `- ${n.data.dateLabel}: ${n.data.title}. ${n.data.summary}`), '');
  L.push('## Контакты и реквизиты',
    `- Почта: ${site.contacts.emails.join(', ')}`, `- Телефоны: ${site.contacts.phones.map((p) => p.label).join(', ')} (${site.contacts.hours})`,
    `- ${c.fullName}, ИНН ${c.inn}, КПП ${c.kpp}, ОГРН ${c.ogrn}`, `- Адрес: ${c.address}`,
    `- Участник «Сколково» ${c.skolkovo}; Московский инновационный кластер, ${c.mik}`);
  return L.join('\n');
}
