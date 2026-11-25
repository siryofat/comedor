import { menuIndex } from '../src/lib/menu'
import { CHECK_PATH, handleTelegramCheck } from './check'
import { buildDailyMenuMessage } from './message'
import { sendTelegramMessage } from './telegram'

const TIME_ZONE = 'Europe/Madrid'

function madridHour(d: Date): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(d)
  )
}

/** `YYYY-MM-DD` in Madrid, independent of the runtime's timezone (UTC on Workers). */
function madridISODate(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d)
}

export default {
  async fetch(request: Request, env: Env) {
    if (new URL(request.url).pathname === CHECK_PATH) {
      return handleTelegramCheck(request, env, madridISODate(new Date()))
    }
    return env.ASSETS.fetch(request)
  },
  async scheduled(controller: ScheduledController, env: Env) {
    const firedAt = new Date(controller.scheduledTime)
    // Two crons (06:00 and 07:00 UTC) cover summer and winter time: only the one at 08:00 Madrid sends.
    if (madridHour(firedAt) !== 8) return

    const today = madridISODate(firedAt)
    const day = menuIndex.getDay(today)
    if (!day) {
      console.log(`No school menu for ${today}, skipping`)
      return
    }

    await sendTelegramMessage(
      env.TELEGRAM_BOT_TOKEN,
      env.TELEGRAM_CHAT_ID,
      buildDailyMenuMessage(day)
    )
    console.log(`Daily menu sent for ${today}`)
  },
} satisfies ExportedHandler<Env>
