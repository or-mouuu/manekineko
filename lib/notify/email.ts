/**
 * Email 寄送：以 EMAIL_PROVIDER 選擇實作，目前提供 resend（HTTP API）。
 * 要換服務時新增一個 EmailProvider 實作並加入 getEmailProvider() 即可。
 *
 * 環境變數：EMAIL_PROVIDER=resend、RESEND_API_KEY、EMAIL_FROM（已驗證網域的寄件地址）、OWNER_EMAIL
 */
import type { EmailMessage, EmailProvider, SendResult } from './types'

class ResendProvider implements EmailProvider {
  readonly name = 'resend'
  constructor(private apiKey: string, private from: string) {}

  async send(msg: EmailMessage): Promise<SendResult> {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          from: this.from,
          to: [msg.to],
          subject: msg.subject,
          text: msg.text,
          ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) {
        const body = (await res.text()).slice(0, 200)
        return { status: 'failed', detail: `Resend HTTP ${res.status} ${body}` }
      }
      return { status: 'sent' }
    } catch (err) {
      return { status: 'failed', detail: `Resend ${err instanceof Error ? err.message : String(err)}`.slice(0, 200) }
    }
  }
}

/** 未設定或設定不完整時回傳 null（呼叫端記為「略過」） */
export function getEmailProvider(): EmailProvider | null {
  const provider = (process.env.EMAIL_PROVIDER ?? '').trim().toLowerCase()
  const from = process.env.EMAIL_FROM
  if (!provider || !from) return null
  if (provider === 'resend' && process.env.RESEND_API_KEY) {
    return new ResendProvider(process.env.RESEND_API_KEY, from)
  }
  console.error(`[notify] 不支援的 EMAIL_PROVIDER 或缺少金鑰：${provider}`)
  return null
}

export async function sendEmail(msg: EmailMessage): Promise<SendResult> {
  const provider = getEmailProvider()
  if (!provider) return { status: 'skipped', detail: '未設定 EMAIL_PROVIDER／EMAIL_FROM／金鑰' }
  return provider.send(msg)
}
