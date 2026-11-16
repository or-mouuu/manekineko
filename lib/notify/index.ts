/**
 * 新訂單（付款成功）通知：店主 LINE、店主 Email、顧客確認信（預設關閉）。
 * - 訂單已先存檔，通知失敗不影響訂單與付款回應。
 * - 每個通道的結果寫回訂單（未發送／已發送／失敗／略過＋錯誤摘要）。
 * - 已發送的通道不會重送；重試入口（/api/admin/orders/[no]/notify）呼叫同一函式。
 */
import { getOrderStore, type NotifyStatus, type Order, type OrderPatch } from '../orders'
import { pushLineToOwner } from './line'
import { sendEmail } from './email'
import { ownerLineText, ownerEmail, customerEmail } from './templates'
import type { SendResult } from './types'

const toStatus = (r: SendResult): NotifyStatus =>
  r.status === 'sent' ? '已發送' : r.status === 'skipped' ? '略過' : '失敗'

export interface NotifySummary {
  line: NotifyStatus
  email: NotifyStatus
  customer: NotifyStatus
  errors: string[]
}

export async function notifyOrderPaid(merchantTradeNo: string): Promise<NotifySummary | null> {
  const store = await getOrderStore()
  if (!store) return null
  const order = await store.get(merchantTradeNo)
  if (!order) return null
  if (order.paymentStatus !== '已付款') {
    console.warn('[notify] 訂單未付款，不發送新訂單通知', merchantTradeNo)
    return null
  }

  const errors: string[] = []
  const run = async (current: NotifyStatus | undefined, send: () => Promise<SendResult>, label: string) => {
    if (current === '已發送') return current
    const result = await send()
    if (result.status !== 'sent') {
      const msg = `${label}：${result.detail}`
      if (result.status === 'failed') errors.push(msg)
      console[result.status === 'failed' ? 'error' : 'warn']('[notify]', merchantTradeNo, msg)
    }
    return toStatus(result)
  }

  const line = await run(order.notifyLine, () => pushLineToOwner(ownerLineText(order)), 'LINE')
  const email = await run(order.notifyEmail, () => sendOwnerEmail(order), '店主Email')
  const customer = await run(order.notifyCustomer, () => sendCustomerEmail(order), '顧客確認信')

  const patch: OrderPatch = {
    notifyLine: line,
    notifyEmail: email,
    notifyCustomer: customer,
    notifyError: errors.join('；').slice(0, 1000),
  }
  try {
    await store.update(merchantTradeNo, patch)
  } catch (err) {
    console.error('[notify] 寫回通知狀態失敗', merchantTradeNo, err)
  }
  return { line, email, customer, errors }
}

async function sendOwnerEmail(order: Order): Promise<SendResult> {
  const to = process.env.OWNER_EMAIL
  if (!to) return { status: 'skipped', detail: '未設定 OWNER_EMAIL' }
  const { subject, text } = ownerEmail(order)
  return sendEmail({ to, subject, text, replyTo: order.recipient.email || undefined })
}

async function sendCustomerEmail(order: Order): Promise<SendResult> {
  if (process.env.NOTIFY_CUSTOMER_EMAIL !== 'true') {
    return { status: 'skipped', detail: '顧客確認信未開啟（NOTIFY_CUSTOMER_EMAIL）' }
  }
  if (!order.recipient.email) return { status: 'skipped', detail: '訂單沒有顧客 Email' }
  const { subject, text } = customerEmail(order)
  return sendEmail({ to: order.recipient.email, subject, text, replyTo: process.env.OWNER_EMAIL || undefined })
}
