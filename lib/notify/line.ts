/**
 * LINE Messaging API push（LINE Notify 已於 2025-03-31 停止服務，不再使用）。
 * 需要 LINE 官方帳號＋Messaging API channel：
 * - LINE_CHANNEL_ACCESS_TOKEN：Channel access token（機密）
 * - LINE_OWNER_USER_ID：店主的 userId（店主須先把官方帳號加為好友）
 */
import type { SendResult } from './types'

export function isLineConfigured(): boolean {
  return !!(process.env.LINE_CHANNEL_ACCESS_TOKEN && process.env.LINE_OWNER_USER_ID)
}

export async function pushLineToOwner(text: string): Promise<SendResult> {
  if (!isLineConfigured()) return { status: 'skipped', detail: '未設定 LINE_CHANNEL_ACCESS_TOKEN／LINE_OWNER_USER_ID' }
  try {
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        to: process.env.LINE_OWNER_USER_ID,
        messages: [{ type: 'text', text }],
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      const body = (await res.text()).slice(0, 200)
      return { status: 'failed', detail: `LINE HTTP ${res.status} ${body}` }
    }
    return { status: 'sent' }
  } catch (err) {
    return { status: 'failed', detail: `LINE ${err instanceof Error ? err.message : String(err)}`.slice(0, 200) }
  }
}
