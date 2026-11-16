export type Stock = 'in' | 'limited' | 'out'
export type Category = '招財貓' | '古道具・雜貨'

export interface Product {
  id: string
  name: string
  slug: string
  category: Category
  price: number
  salePrice: number | null
  stock: Stock
  material: string
  size: string
  description: string
  imageFolder: string
  imageUrls?: string[] | null  // Cloudinary 或其他 CDN 網址（優先於 imageFolder）
  published: boolean
  /** Notion 頁面 ID（付款後標記售完用；mock 為 undefined） */
  pageId?: string
  /** 配送規則（Notion 可選欄位「配送規則」，未設定為空字串） */
  shippingRule?: string
  /** Notion 可選欄位「可下單」；欄位不存在時為 undefined */
  orderableFlag?: boolean
  /** 示範商品（未連接 Notion 的 mock 資料） */
  isDemo?: boolean
  /** 是否可線上下單（伺服器端依售價、庫存、配送規則、可下單欄位判斷） */
  orderable: boolean
  /** 不可下單原因（可下單時為 null） */
  unorderableReason: string | null
}

/** 原始商品資料（尚未判斷可否下單） */
export type RawProduct = Omit<Product, 'orderable' | 'unorderableReason'>

/** 商品清單狀態：ok＝正常；unavailable＝正式環境讀取失敗（暫停販售）；demo＝本機示範資料 */
export type CatalogStatus = 'ok' | 'unavailable' | 'demo'

export interface Catalog {
  status: CatalogStatus
  products: Product[]
}

export interface BlogPost {
  id: string
  title: string
  slug: string
  category: string
  excerpt: string
  publishedAt: string
  published: boolean
}
