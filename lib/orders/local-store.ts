/**
 * 本機開發用訂單儲存：寫入專案目錄下 .data/orders.json（已列入 .gitignore）。
 * Vercel 的檔案系統不可持久，正式環境禁止使用（見 lib/orders/index.ts）。
 */
import { promises as fs } from 'fs'
import path from 'path'
import type { Order, OrderPatch, OrderStore } from './types'

const FILE = path.join(process.cwd(), '.data', 'orders.json')

async function readAll(): Promise<Record<string, Order>> {
  try {
    return JSON.parse(await fs.readFile(FILE, 'utf8')) as Record<string, Order>
  } catch {
    return {}
  }
}

async function writeAll(all: Record<string, Order>): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true })
  await fs.writeFile(FILE, JSON.stringify(all, null, 2), 'utf8')
}

export class LocalFileOrderStore implements OrderStore {
  readonly name = 'local-file'

  async create(order: Order) {
    const all = await readAll()
    if (all[order.merchantTradeNo]) throw new Error(`訂單編號重複：${order.merchantTradeNo}`)
    all[order.merchantTradeNo] = order
    await writeAll(all)
  }

  async get(no: string) {
    return (await readAll())[no] ?? null
  }

  async update(no: string, patch: OrderPatch) {
    const all = await readAll()
    if (!all[no]) throw new Error(`找不到訂單：${no}`)
    all[no] = { ...all[no], ...patch }
    await writeAll(all)
  }
}
