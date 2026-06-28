export interface CartItem {
  productId: string
  name: string
  price: number
  imageFolder: string
  imageSrc: string   // 加入購物車時由 server component 解析，避免 client 讀 fs
  quantity: number
}
