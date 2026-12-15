// Куда ведут кнопки «Позвонить ИИ».
// Пока виджет Доброслова не вписан (site.json → contactsPage.widget.src) — на демо-звонок dobroslov.tech в новой вкладке.
// Когда вписан — на страницу «Контакты», где звонок идёт прямо с нашего сайта.
import site from '../data/site.json';
export const widgetReady = !!site.contactsPage.widget.src;
export function callLink(x: { href: string; external?: boolean }) {
  return widgetReady ? { href: '/kontakty/#call' } : { href: x.href, ...(x.external ? { target: '_blank', rel: 'noopener' } : {}) };
}
