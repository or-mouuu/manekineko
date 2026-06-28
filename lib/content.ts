/**
 * 統一資料來源
 * - 有設定 NOTION_SECRET + NOTION_PRODUCTS_DB_ID → 從 Notion 讀
 * - 否則 → 使用 mock-data.ts（本地開發用）
 */
import type { Product, BlogPost } from './types'

const hasNotion = !!(process.env.NOTION_SECRET && process.env.NOTION_PRODUCTS_DB_ID)
const hasBlogNotion = hasNotion && !!process.env.NOTION_BLOG_DB_ID

// ── 商品 ─────────────────────────────────────────────────────────────────────

export async function fetchProducts(category?: string): Promise<Product[]> {
  let products: Product[]

  if (hasNotion) {
    const { getProductsFromNotion } = await import('./notion')
    try {
      products = await getProductsFromNotion()
    } catch (err) {
      console.error('[content] Notion 商品讀取失敗，使用 mock data', err)
      const { MOCK_PRODUCTS } = await import('./mock-data')
      products = MOCK_PRODUCTS
    }
  } else {
    const { MOCK_PRODUCTS } = await import('./mock-data')
    products = MOCK_PRODUCTS
  }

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
