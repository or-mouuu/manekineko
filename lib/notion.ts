import { Client } from '@notionhq/client'
import type { PageObjectResponse } from '@notionhq/client/build/src/api-endpoints'
import type { Product, BlogPost, Stock, Category } from './types'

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

export async function getProductsFromNotion(): Promise<Product[]> {
  const response = await notion.databases.query({
    database_id: process.env.NOTION_PRODUCTS_DB_ID!,
    filter: { property: '上架', checkbox: { equals: true } },
    sorts: [{ property: '商品ID', direction: 'ascending' }],
  })

  return response.results
    .filter((r): r is PageObjectResponse => r.object === 'page' && 'properties' in r)
    .map(page => {
      const p = page.properties
      return {
        id:          propText(p['商品ID']) || page.id,
        name:        propTitle(p['商品名稱']),
        slug:        propText(p['商品ID']) || page.id,
        category:    propSelect(p['分類']) as Category,
        price:       propNumber(p['售價（NT$）']) ?? 0,
        salePrice:   propNumber(p['特價（NT$）']),
        stock:       toStock(propSelect(p['庫存'])),
        material:    propText(p['材質']),
        size:        propText(p['尺寸']),
        description: propText(p['商品文案']),
        imageFolder: propText(p['圖片資料夾']),
        imageUrls:   parseUrls(propText(p['商品圖片網址'])),
        published:   propCheckbox(p['上架']),
      }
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
