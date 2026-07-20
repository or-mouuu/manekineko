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
