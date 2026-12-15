// Ударения: в site.json ударная гласная отмечается обратной кавычкой после неё («у`чим»).
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** «у`чим» → у<span class="v">ч</span>… (знак ударения над гласной) */
export const stress = (s: string) => esc(s).replace(/(.)`/gu, '<span class="v">$1</span>');
/** текст без отметок ударения — для aria-label, title, data-text */
export const plain = (s: string) => s.replace(/`/g, '');
/** каждое слово — в <span class="w"> (говорящий заголовок) */
export const words = (s: string) => s.split(' ').map((w) => `<span class="w">${stress(w)}</span>`).join(' ');
/** номер строки 01, 02… */
export const n2 = (i: number) => String(i + 1).padStart(2, '0');
/** сборка для GitHub Pages: без сервера (нет /api/say, звонка, форм) */
export const STATIC_DEMO = import.meta.env.PUBLIC_STATIC_DEMO === '1';
