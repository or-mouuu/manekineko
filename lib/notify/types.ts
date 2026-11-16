export type SendResult =
  | { status: 'sent' }
  | { status: 'skipped'; detail: string }
  | { status: 'failed'; detail: string }

export interface EmailMessage {
  to: string
  subject: string
  text: string
  replyTo?: string
}

/** 可替換的 Email 寄送服務介面 */
export interface EmailProvider {
  readonly name: string
  send(msg: EmailMessage): Promise<SendResult>
}
