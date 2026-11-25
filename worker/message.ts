import { formatLongDate, type ISODate, type SchoolDay } from '../src/lib/menu'
import { SITE_URL } from '../src/lib/site'

export const dayUrl = (date: ISODate) => `${SITE_URL}/dia/${date}/`

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

/** Telegram HTML message with the day's lunch, total kcal and a link to the web. */
export function buildDailyMenuMessage(day: SchoolDay): string {
  const { first_course, main_course, dessert, nutrition } = day.menu.school_lunch
  return [
    `🍽️ <b>Menú del comedor</b>`,
    `<i>${escapeHtml(formatLongDate(day.date))}</i>`,
    '',
    `🥗 <b>Primero:</b> ${escapeHtml(first_course)}`,
    `🍝 <b>Segundo:</b> ${escapeHtml(main_course)}`,
    `🍎 <b>Postre:</b> ${escapeHtml(dessert)}`,
    '',
    `🔥 <b>Total:</b> ${nutrition.energy_kcal} kcal`,
    '',
    `<a href="${dayUrl(day.date)}">Ver el menú de hoy en la web</a>`,
  ].join('\n')
}
