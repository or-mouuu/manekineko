/**
 * Notion 訂單資料庫實作（NOTION_ORDERS_DB_ID）。
 * 資料庫需先由店主依 docs/notion-orders-db.md 或 scripts/setup-notion-orders.mjs 建立。
 */
import { Client } from '@notionhq/client'
import type { PageObjectResponse } from '@notionhq/client/build/src/api-endpoints'
import { ORDER_PROPS as P } from './schema'
import { SHIPPING_METHOD_LABEL } from './types'
import type { Order, OrderPatch, OrderStore, ShippingMethod } from './types'

type Props = Record<string, unknown>

/** Notion rich_text 單段上限 2000 字，長文字切段 */
function rt(text: string | undefined) {
  const s = text ?? ''
  const chunks: { text: { content: string } }[] = []
  for (let i = 0; i < s.length; i += 2000) chunks.push({ text: { content: s.slice(i, i + 2000) } })
  return { rich_text: chunks }
}
const sel = (v: string | undefined) => ({ select: v ? { name: v } : null })
const num = (v: number | undefined) => ({ number: typeof v === 'number' ? v : null })
const date = (v: string | undefined) => ({ date: v ? { start: v } : null })

function readText(prop: unknown): string {
  const p = prop as { title?: { plain_text: string }[]; rich_text?: { plain_text: string }[] } | undefined
  return (p?.title ?? p?.rich_text ?? []).map(r => r.plain_text).join('')
}
const readSelect = (prop: unknown) => (prop as { select?: { name?: string } | null })?.select?.name ?? ''
const readNumber = (prop: unknown) => (prop as { number?: number | null })?.number ?? 0
const readDate = (prop: unknown) => (prop as { date?: { start?: string } | null })?.date?.start ?? ''
const readPhone = (prop: unknown) => (prop as { phone_number?: string | null })?.phone_number ?? ''
const readEmail = (prop: unknown) => (prop as { email?: string | null })?.email ?? ''

const METHOD_FROM_LABEL: Record<string, ShippingMethod> = {
  [SHIPPING_METHOD_LABEL.seven]: 'seven',
  [SHIPPING_METHOD_LABEL.post]: 'post',
}

function patchToProps(patch: OrderPatch): Props {
  const props: Props = {}
  if (patch.paymentStatus !== undefined) props[P.paymentStatus.name] = sel(patch.paymentStatus)
  if (patch.itemsTotal !== undefined) props[P.itemsTotal.name] = num(patch.itemsTotal)
  if (patch.shippingFee !== undefined) props[P.shippingFee.name] = num(patch.shippingFee)
  if (patch.total !== undefined) props[P.total.name] = num(patch.total)
  if (patch.recipient) {
    props[P.name.name] = rt(patch.recipient.name)
    props[P.phone.name] = { phone_number: patch.recipient.phone || null }
    props[P.email.name] = { email: patch.recipient.email || null }
    props[P.note.name] = rt(patch.recipient.note)
  }
  if (patch.shipping) {
    props[P.shippingMethod.name] = sel(SHIPPING_METHOD_LABEL[patch.shipping.method])
    props[P.storeName.name] = rt(patch.shipping.storeName)
    props[P.storeId.name] = rt(patch.shipping.storeId)
    props[P.zip.name] = rt(patch.shipping.zip)
    props[P.address.name] = rt(patch.shipping.address)
  }
  if (patch.tradeNo !== undefined) props[P.ecpayTradeNo.name] = rt(patch.tradeNo)
  if (patch.paidAt !== undefined) props[P.paidAt.name] = date(patch.paidAt)
  if (patch.paymentType !== undefined) props[P.paymentType.name] = rt(patch.paymentType)
  if (patch.paymentNote !== undefined) props[P.paymentNote.name] = rt(patch.paymentNote)
  if (patch.notifyLine !== undefined) props[P.notifyLine.name] = sel(patch.notifyLine)
  if (patch.notifyEmail !== undefined) props[P.notifyEmail.name] = sel(patch.notifyEmail)
  if (patch.notifyCustomer !== undefined) props[P.notifyCustomer.name] = sel(patch.notifyCustomer)
  if (patch.notifyError !== undefined) props[P.notifyError.name] = rt(patch.notifyError)
  if (patch.shipmentStatus !== undefined) props[P.shipmentStatus.name] = sel(patch.shipmentStatus)
  if (patch.trackingNo !== undefined) props[P.trackingNo.name] = rt(patch.trackingNo)
  return props
}

function pageToOrder(page: PageObjectResponse): Order {
  const p = page.properties
  let lines: Order['lines'] = []
  try {
    lines = JSON.parse(readText(p[P.itemsJson.name]) || '[]')
  } catch {
    console.error('[orders] 商品資料JSON 解析失敗', page.id)
  }
  return {
    merchantTradeNo: readText(p[P.tradeNo.name]),
    createdAt: readDate(p[P.createdAt.name]),
    lines,
    itemsTotal: readNumber(p[P.itemsTotal.name]),
    shippingFee: readNumber(p[P.shippingFee.name]),
    total: readNumber(p[P.total.name]),
    recipient: {
      name: readText(p[P.name.name]),
      phone: readPhone(p[P.phone.name]),
      email: readEmail(p[P.email.name]),
      note: readText(p[P.note.name]),
    },
    shipping: {
      method: METHOD_FROM_LABEL[readSelect(p[P.shippingMethod.name])] ?? 'post',
      storeName: readText(p[P.storeName.name]),
      storeId: readText(p[P.storeId.name]),
      zip: readText(p[P.zip.name]),
      address: readText(p[P.address.name]),
    },
    paymentStatus: (readSelect(p[P.paymentStatus.name]) || '待付款') as Order['paymentStatus'],
    tradeNo: readText(p[P.ecpayTradeNo.name]) || undefined,
    paidAt: readDate(p[P.paidAt.name]) || undefined,
    paymentType: readText(p[P.paymentType.name]) || undefined,
    paymentNote: readText(p[P.paymentNote.name]) || undefined,
    notifyLine: (readSelect(p[P.notifyLine.name]) || undefined) as Order['notifyLine'],
    notifyEmail: (readSelect(p[P.notifyEmail.name]) || undefined) as Order['notifyEmail'],
    notifyCustomer: (readSelect(p[P.notifyCustomer.name]) || undefined) as Order['notifyCustomer'],
    notifyError: readText(p[P.notifyError.name]) || undefined,
    shipmentStatus: (readSelect(p[P.shipmentStatus.name]) || undefined) as Order['shipmentStatus'],
    trackingNo: readText(p[P.trackingNo.name]) || undefined,
  }
}

export class NotionOrderStore implements OrderStore {
  readonly name = 'notion'
  private notion: Client

  constructor(private databaseId: string, secret: string) {
    this.notion = new Client({ auth: secret })
  }

  private async findPage(no: string): Promise<PageObjectResponse | null> {
    const res = await this.notion.databases.query({
      database_id: this.databaseId,
      filter: { property: P.tradeNo.name, title: { equals: no } },
      page_size: 2,
    })
    const pages = res.results.filter(
      (r): r is PageObjectResponse => r.object === 'page' && 'properties' in r,
    )
    if (pages.length > 1) console.error('[orders] 訂單編號在 Notion 中重複', no)
    return pages[0] ?? null
  }

  async create(order: Order) {
    if (await this.findPage(order.merchantTradeNo)) {
      throw new Error(`訂單編號重複：${order.merchantTradeNo}`)
    }
    const itemsText = order.lines
      .map(l => `${l.productId} ${l.name} ×${l.quantity}　NT$${l.unitPrice}`)
      .join('\n')
    const properties = {
      [P.tradeNo.name]: { title: [{ text: { content: order.merchantTradeNo } }] },
      [P.createdAt.name]: date(order.createdAt),
      [P.itemsText.name]: rt(itemsText),
      [P.itemsJson.name]: rt(JSON.stringify(order.lines)),
      ...patchToProps(order),
    }
    await this.notion.pages.create({
      parent: { database_id: this.databaseId },
      properties: properties as Parameters<Client['pages']['create']>[0]['properties'],
    })
  }

  async get(no: string) {
    const page = await this.findPage(no)
    return page ? pageToOrder(page) : null
  }

  async update(no: string, patch: OrderPatch) {
    const page = await this.findPage(no)
    if (!page) throw new Error(`找不到訂單：${no}`)
    await this.notion.pages.update({
      page_id: page.id,
      properties: patchToProps(patch) as Parameters<Client['pages']['update']>[0]['properties'],
    })
  }
}
