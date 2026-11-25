import { menuIndex, type ISODate } from '../src/lib/menu'
import { buildDailyMenuMessage } from './message'
import { sendTelegramMessage } from './telegram'

export const CHECK_PATH = '/__check/telegram'

async function telegramCall(bot: string, method: string, params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`https://api.telegram.org/bot${bot}/${method}${qs ? `?${qs}` : ''}`)
  const body = (await res.json()) as { ok: boolean; description?: string; result?: unknown }
  return body
}

/** Constant-time string compare, so the endpoint can't be used to guess the token byte by byte. */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [ha, hb] = await Promise.all(
    [a, b].map((s) => crypto.subtle.digest('SHA-256', enc.encode(s)))
  )
  // Fixed-length digests + XOR accumulate: no early exit (portable, unlike Workers-only timingSafeEqual).
  const [va, vb] = [new Uint8Array(ha), new Uint8Array(hb)]
  let diff = 0
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i]
  return diff === 0
}

/**
 * Verifies the deployed Telegram secrets without waiting for the cron.
 *
 * Auth: `Authorization: Bearer <TELEGRAM_BOT_TOKEN>`. Whoever holds the bot token can already
 * post as the bot, so this grants nothing new, and a 401 means the deployed token differs from yours.
 *
 * - `POST /__check/telegram`        → `getMe` + `getChat` (no message sent)
 * - `POST /__check/telegram?send=1` → also sends a test message with today's (or the next) menu
 */
export async function handleTelegramCheck(request: Request, env: Env, today: ISODate) {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405 })

  const auth = request.headers.get('authorization') ?? ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
  if (!env.TELEGRAM_BOT_TOKEN || !(await safeEqual(token, env.TELEGRAM_BOT_TOKEN))) {
    return new Response('Unauthorized', { status: 401 })
  }

  const report: Record<string, unknown> = {}
  const fail = (status: number) => Response.json({ ok: false, ...report }, { status })

  const me = await telegramCall(env.TELEGRAM_BOT_TOKEN, 'getMe')
  report.bot = me.ok ? (me.result as { username: string }).username : `error: ${me.description}`
  if (!me.ok) return fail(502)

  if (!env.TELEGRAM_CHAT_ID) {
    report.chat = 'error: TELEGRAM_CHAT_ID is not set'
    return fail(500)
  }
  const chat = await telegramCall(env.TELEGRAM_BOT_TOKEN, 'getChat', {
    chat_id: env.TELEGRAM_CHAT_ID,
  })
  if (!chat.ok) {
    report.chat = `error: ${chat.description}`
    return fail(502)
  }
  const c = chat.result as { type: string; title?: string; first_name?: string }
  report.chat = { type: c.type, name: c.title ?? c.first_name }

  if (new URL(request.url).searchParams.get('send') === '1') {
    const day = menuIndex.schoolDays.find((d) => d.date >= today) ?? menuIndex.schoolDays.at(-1)
    const text = day ? buildDailyMenuMessage(day) : 'No hay menú cargado.'
    try {
      await sendTelegramMessage(
        env.TELEGRAM_BOT_TOKEN,
        env.TELEGRAM_CHAT_ID,
        `🧪 <i>Mensaje de prueba</i>\n\n${text}`
      )
      report.sent = day?.date ?? true
    } catch (err) {
      report.sent = `error: ${(err as Error).message}`
      return fail(502)
    }
  }

  return Response.json({ ok: true, ...report })
}
