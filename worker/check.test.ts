import { afterEach, describe, expect, it, vi } from 'vitest'
import { CHECK_PATH, handleTelegramCheck } from './check'

const env = { TELEGRAM_BOT_TOKEN: 'secret', TELEGRAM_CHAT_ID: '-100' } as Env
const req = (query = '', token = 'secret') =>
  new Request(`https://x${CHECK_PATH}${query}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
  })

function mockTelegram(overrides: Record<string, unknown> = {}) {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    const method = new URL(url).pathname.split('/').pop()!
    calls.push(method)
    const body = overrides[method] ?? {
      ok: true,
      result: method === 'getMe' ? { username: 'bot' } : { type: 'group', title: 'Familia' },
    }
    return Response.json(body)
  })
  return calls
}

afterEach(() => vi.unstubAllGlobals())

describe('handleTelegramCheck', () => {
  it('rejects a wrong token without calling Telegram', async () => {
    const calls = mockTelegram()
    const res = await handleTelegramCheck(req('', 'nope'), env, '2026-11-25')
    expect(res.status).toBe(401)
    expect(calls).toEqual([])
  })

  it('dry run checks bot and chat without sending', async () => {
    const calls = mockTelegram()
    const res = await handleTelegramCheck(req(), env, '2026-11-25')
    expect(await res.json()).toEqual({
      ok: true,
      bot: 'bot',
      chat: { type: 'group', name: 'Familia' },
    })
    expect(calls).toEqual(['getMe', 'getChat'])
  })

  it('reports a bad chat id', async () => {
    mockTelegram({ getChat: { ok: false, description: 'Bad Request: chat not found' } })
    const res = await handleTelegramCheck(req(), env, '2026-11-25')
    expect(res.status).toBe(502)
    expect(await res.json()).toMatchObject({
      ok: false,
      chat: 'error: Bad Request: chat not found',
    })
  })

  it('sends a test message with ?send=1', async () => {
    const calls = mockTelegram()
    const res = await handleTelegramCheck(req('?send=1'), env, '2026-11-25')
    expect(await res.json()).toMatchObject({ ok: true, sent: '2026-11-25' })
    expect(calls).toEqual(['getMe', 'getChat', 'sendMessage'])
  })
})
