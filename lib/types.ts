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
