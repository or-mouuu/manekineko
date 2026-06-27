import { Client } from '@notionhq/client'
import type { Product, BlogPost } from './types'

const notion = new Client({ auth: process.env.NOTION_SECRET })

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[（）・\s]+/g, '-')
    .replace(/[^\w-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function getText(prop: any): string {
  if (!prop) return ''
  if (prop.type === 'rich_text') return prop.rich_text.map((r: any) => r.plain_text).join('')
  if (prop.type === 'title') return prop.title.map((r: any) => r.plain_text).join('')
  return ''
}

function getSelect(prop: any): string {
  return prop?.select?.name ?? ''
}

function getNumber(prop: any): number | null {
  return prop?.number ?? null
}

function getCheckbox(prop: any): boolean {
  return prop?.checkbox ?? false
}

export async function getProducts(): Promise<Product[]> {
  const response = await notion.databases.query({
    database_id: process.env.NOTION_PRODUCTS_DB_ID!,
    filter: { property: '上架', checkbox: { equals: true } },
    sorts: [{ property: '商品ID', direction: 'ascending' }],
  })

  return response.results.map((page: any) => {
    const p = page.properties
    const name = getText(p['商品名稱'])
    return {
      id: getText(p['商品ID']),
      name,
      slug: slugify(name),
      category: getSelect(p['分類']) as Product['category'],
      price: getNumber(p['售價（NT$）']) ?? 0,
      salePrice: getNumber(p['特價（NT$）']),
      stock: (getSelect(p['庫存']) || 'in') as Product['stock'],
      material: getText(p['材質']),
      size: getText(p['尺寸']),
      description: getText(p['商品文案']),
      imageFolder: getText(p['圖片資料夾']),
      published: getCheckbox(p['上架']),
    }
  })
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const response = await notion.databases.query({
    database_id: process.env.NOTION_BLOG_DB_ID!,
    filter: { property: '發布', checkbox: { equals: true } },
    sorts: [{ property: '發布日期', direction: 'descending' }],
  })

  return response.results.map((page: any) => {
    const p = page.properties
    const title = getText(p['文章標題'])
    return {
      id: page.id,
      title,
      slug: getText(p['Slug']) || slugify(title),
      category: getSelect(p['分類']),
      excerpt: getText(p['摘要']),
      publishedAt: p['發布日期']?.date?.start ?? '',
      published: getCheckbox(p['發布']),
    }
  })
}
