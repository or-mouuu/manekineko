import { Client } from '@notionhq/client'
import type { PageObjectResponse } from '@notionhq/client/build/src/api-endpoints'
import type { Product, RawProduct, BlogPost, Stock, Category } from './types'
import { evaluateOrderable } from './orderability'

const notion = new Client({ auth: process.env.NOTION_SECRET })

// ── 屬性存取 helpers ──────────────────────────────────────────────────────────

// Notion 屬性為多型別 union，這裡只取用需要的欄位，以寬鬆型別讀取（缺值時回傳預設值）
type RichText = { plain_text: string }
type LooseProp = {
  title?: RichText[]
  rich_text?: RichText[]
  number?: number | null
  select?: { name?: string } | null
  checkbox?: boolean
  date?: { start?: string } | null
} | undefined

function propTitle(prop: unknown): string {
  return (prop as LooseProp)?.title?.map((r) => r.plain_text).join('') ?? ''
}
function propText(prop: unknown): string {
  return (prop as LooseProp)?.rich_text?.map((r) => r.plain_text).join('') ?? ''
}
function propNumber(prop: unknown): number | null {
  const n = (prop as LooseProp)?.number
  return typeof n === 'number' ? n : null
}
function propSelect(prop: unknown): string {
  return (prop as LooseProp)?.select?.name ?? ''
}
function propCheckbox(prop: unknown): boolean {
  return (prop as LooseProp)?.checkbox ?? false
}
function propDate(prop: unknown): string {
  return (prop as LooseProp)?.date?.start ?? ''
}
function parseUrls(text: string): string[] | null {
  const urls = text.split(/[\n,]/).map(u => u.trim()).filter(u => u.startsWith('http'))
  return urls.length > 0 ? urls : null
}

function toStock(value: string): Stock {
  if (value === '數量有限') return 'limited'
  if (value === '售完') return 'out'
  return 'in'
}

// ── 商品 ─────────────────────────────────────────────────────────────────────

/** 庫存欄位名稱與「售完」選項（付款成功後標記售完時沿用） */
export const STOCK_PROPERTY = '庫存'
export const STOCK_SOLD_OUT = '售完'

/** 可為 select 或文字欄位的值 */
function propSelectOrText(prop: unknown): string {
  return propSelect(prop) || propText(prop)
}

async function queryAllPages(
  args: Omit<Parameters<typeof notion.databases.query>[0], 'start_cursor' | 'page_size'>,
): Promise<PageObjectResponse[]> {
  const pages: PageObjectResponse[] = []
  let cursor: string | undefined
  do {
    const res = await notion.databases.query({
      ...args,
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    })
    pages.push(...res.results.filter(
      (r): r is PageObjectResponse => r.object === 'page' && 'properties' in r,
    ))
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)
  return pages
}

export async function getProductsFromNotion(): Promise<Product[]> {
  const pages = await queryAllPages({
    database_id: process.env.NOTION_PRODUCTS_DB_ID!,
    filter: { property: '上架', checkbox: { equals: true } },
    sorts: [{ property: '商品ID', direction: 'ascending' }],
  })

  const raw: RawProduct[] = pages.map(page => {
    const p = page.properties
    const orderableProp = p['可下單'] as LooseProp
    return {
      id:          propText(p['商品ID']) || page.id,
      name:        propTitle(p['商品名稱']),
      slug:        propText(p['商品ID']) || page.id,
      category:    propSelect(p['分類']) as Category,
      price:       propNumber(p['售價（NT$）']) ?? 0,
      salePrice:   propNumber(p['特價（NT$）']),
      stock:       toStock(propSelect(p[STOCK_PROPERTY])),
      material:    propText(p['材質']),
      size:        propText(p['尺寸']),
      description: propText(p['商品文案']),
      imageFolder: propText(p['圖片資料夾']),
      imageUrls:   parseUrls(propText(p['商品圖片網址'])),
      published:   propCheckbox(p['上架']),
      pageId:      page.id,
      shippingRule: propSelectOrText(p['配送規則']),
      // 「可下單」欄位為可選；欄位不存在時保持 undefined，改依售價與配送規則判斷
      orderableFlag: orderableProp && typeof orderableProp.checkbox === 'boolean'
        ? orderableProp.checkbox
        : undefined,
    }
  })

  // 商品ID 重複檢查：重複者記錄錯誤並全部排除下單（避免查價或標售完對錯商品）
  const counts = new Map<string, number>()
  raw.forEach(r => counts.set(r.id, (counts.get(r.id) ?? 0) + 1))
  const dupIds = [...counts].filter(([, n]) => n > 1).map(([id]) => id)
  if (dupIds.length > 0) {
    console.error('[notion] 商品ID 重複，已排除下單：', dupIds.join(', '))
  }

  return raw.map(r => {
    const product = evaluateOrderable(r)
    if (counts.get(r.id)! > 1) {
      return { ...product, orderable: false, unorderableReason: '商品ID重複，請店主修正' }
    }
    return product
  })
}

/** 付款成功後將商品標為售完（庫存欄位設為「售完」） */
export async function markProductSoldOut(pageId: string): Promise<void> {
  await notion.pages.update({
    page_id: pageId,
    properties: { [STOCK_PROPERTY]: { select: { name: STOCK_SOLD_OUT } } },
  })
}

// ── 部落格列表 ────────────────────────────────────────────────────────────────

export async function getBlogPostsFromNotion(): Promise<BlogPost[]> {
  const response = await notion.databases.query({
    database_id: process.env.NOTION_BLOG_DB_ID!,
    filter: { property: '發布', checkbox: { equals: true } },
    sorts: [{ property: '發布日期', direction: 'descending' }],
  })

  return response.results
    .filter((r): r is PageObjectResponse => r.object === 'page' && 'properties' in r)
    .map(page => {
      const p = page.properties
      return {
        id:          page.id,      // Notion page ID，用來之後抓 block 內容
        title:       propTitle(p['文章標題']),
        slug:        propText(p['Slug']) || page.id,
        category:    propSelect(p['分類']),
        excerpt:     propText(p['摘要']),
        publishedAt: propDate(p['發布日期']),
        published:   propCheckbox(p['發布']),
      }
    })
}

// ── 文章 Block 內容 ───────────────────────────────────────────────────────────

export interface RichTextItem {
  plain_text: string
  href: string | null
  annotations: {
    bold: boolean
    italic: boolean
    strikethrough: boolean
    underline: boolean
    code: boolean
    color: string
  }
}

export interface NotionBlock {
  id: string
  type: string
  has_children: boolean
  paragraph?:           { rich_text: RichTextItem[]; color: string }
  heading_1?:           { rich_text: RichTextItem[] }
  heading_2?:           { rich_text: RichTextItem[] }
  heading_3?:           { rich_text: RichTextItem[] }
  bulleted_list_item?:  { rich_text: RichTextItem[] }
  numbered_list_item?:  { rich_text: RichTextItem[] }
  quote?:               { rich_text: RichTextItem[] }
  callout?:             { rich_text: RichTextItem[]; icon?: { type: string; emoji?: string } }
  code?:                { rich_text: RichTextItem[]; language: string }
  image?:               {
    type: 'external' | 'file'
    external?: { url: string }
    file?: { url: string }
    caption: RichTextItem[]
  }
  divider?: Record<string, never>
}

export async function getNotionBlocks(pageId: string): Promise<NotionBlock[]> {
  const blocks: NotionBlock[] = []
  let cursor: string | undefined

  do {
    const res = await notion.blocks.children.list({
      block_id: pageId,
      page_size: 100,
      ...(cursor ? { start_cursor: cursor } : {}),
    })
    blocks.push(...(res.results as NotionBlock[]))
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined
  } while (cursor)

  return blocks
}
