/**
 * 統一資料來源
 * - 有設定 NOTION_SECRET + NOTION_PRODUCTS_DB_ID → 從 Notion 讀；
 *   讀取失敗時「不」改用 mock，回傳空清單與 unavailable 狀態，前台顯示「暫停販售」。
 * - 完全沒設定 Notion（本機開發）→ 使用 mock-data.ts，商品標記為示範（isDemo），
 *   正式環境中示範商品一律不可下單。
 */
import type { Product, BlogPost, Catalog } from './types'
import { evaluateOrderable } from './orderability'

export const hasNotion = !!(process.env.NOTION_SECRET && process.env.NOTION_PRODUCTS_DB_ID)
const hasBlogNotion = hasNotion && !!process.env.NOTION_BLOG_DB_ID

// ── 商品 ─────────────────────────────────────────────────────────────────────

export async function fetchCatalog(): Promise<Catalog> {
  if (hasNotion) {
    const { getProductsFromNotion } = await import('./notion')
    try {
      return { status: 'ok', products: await getProductsFromNotion() }
    } catch (err) {
      console.error('[content] Notion 商品讀取失敗，暫停販售（不改用 mock）', err)
      return { status: 'unavailable', products: [] }
    }
  }
  const { MOCK_PRODUCTS } = await import('./mock-data')
  return {
    status: 'demo',
    products: MOCK_PRODUCTS.map(p => evaluateOrderable({ ...p, isDemo: true })),
  }
}

export async function fetchProducts(category?: string): Promise<Product[]> {
  const { products } = await fetchCatalog()
  return category ? products.filter(p => p.category === category) : products
}

export async function fetchProduct(id: string): Promise<Product | null> {
  const products = await fetchProducts()
  return products.find(p => p.id === id) ?? null
}

export async function fetchAllProductIds(): Promise<string[]> {
  const products = await fetchProducts()
  return products.map(p => p.id)
}

// ── 部落格 ───────────────────────────────────────────────────────────────────

export async function fetchBlogPosts(): Promise<BlogPost[]> {
  if (hasBlogNotion) {
    const { getBlogPostsFromNotion } = await import('./notion')
    try {
      return await getBlogPostsFromNotion()
    } catch (err) {
      console.error('[content] Notion 部落格讀取失敗，使用 mock data', err)
    }
  }
  const { MOCK_BLOG_POSTS } = await import('./mock-data')
  return MOCK_BLOG_POSTS.filter(p => p.published)
}

export async function fetchBlogPost(slug: string): Promise<BlogPost | null> {
  const posts = await fetchBlogPosts()
  return posts.find(p => p.slug === slug) ?? null
}

export async function fetchAllBlogSlugs(): Promise<string[]> {
  const posts = await fetchBlogPosts()
  return posts.map(p => p.slug)
}

// ── 部落格文章內容 ────────────────────────────────────────────────────────────

export async function fetchBlogContent(post: BlogPost) {
  if (!hasBlogNotion) return null
  const { getNotionBlocks } = await import('./notion')
  try {
    return await getNotionBlocks(post.id)
  } catch (err) {
    console.error('[content] Notion block 讀取失敗', err)
    return null
  }
}
