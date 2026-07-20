import { readFileSync, existsSync } from 'fs'
import path from 'path'
import type { Product } from './types'

interface ManifestImage {
  original: string
  sizes: {
    lg: { avif: string; webp: string }
    md: { avif: string; webp: string }
    sm: { avif: string; webp: string }
  }
}

interface ManifestEntry {
  folder: string
  images: ManifestImage[]
}

let _manifest: ManifestEntry[] | null = null

function loadManifest(): ManifestEntry[] {
  // 正式環境快取；開發環境每次重讀，跑完 convert-styled 直接重整瀏覽器即可看到
  if (_manifest && process.env.NODE_ENV === 'production') return _manifest
  const manifestPath = path.join(process.cwd(), 'public/images/products/manifest.json')
  if (!existsSync(manifestPath)) return []
  try {
    const data: ManifestEntry[] = JSON.parse(readFileSync(manifestPath, 'utf-8'))
    _manifest = data
    return data ?? []
  } catch {
    return []
  }
}

export type ImageSize = 'sm' | 'md' | 'lg'

export interface ProductImageSet {
  avif: string
  webp: string
  alt: string
}

export function getProductImages(folder: string, size: ImageSize = 'md'): ProductImageSet[] {
  const manifest = loadManifest()
  const entry = manifest.find(m => m.folder === folder)
  if (!entry || entry.images.length === 0) return []

  return entry.images.map((img, i) => ({
    avif: `/images/products/${folder}/${img.sizes[size].avif}`,
    webp: `/images/products/${folder}/${img.sizes[size].webp}`,
    alt: `商品圖片 ${i + 1}`,
  }))
}

export function getFirstProductImage(folder: string, size: ImageSize = 'md'): ProductImageSet | null {
  const images = getProductImages(folder, size)
  return images[0] ?? null
}

// Cloudinary URL → 加入尺寸與格式轉換參數
function cloudinarySet(url: string, alt: string, size: ImageSize): ProductImageSet {
  const sizeMap = { sm: 'w_450', md: 'w_900', lg: 'w_1800' }
  if (url.includes('res.cloudinary.com/') && url.includes('/upload/')) {
    const [base, rest] = url.split('/upload/')
    return {
      avif: `${base}/upload/${sizeMap[size]},f_avif,q_auto/${rest}`,
      webp: `${base}/upload/${sizeMap[size]},f_webp,q_auto/${rest}`,
      alt,
    }
  }
  return { avif: url, webp: url, alt }
}

// 優先使用 imageUrls（Cloudinary），fallback 到本地資料夾
export function getProductFirstImage(product: Product, size: ImageSize = 'md'): ProductImageSet | null {
  if (product.imageUrls?.length) {
    return cloudinarySet(product.imageUrls[0], product.name, size)
  }
  return getFirstProductImage(product.imageFolder, size)
}

export function getProductAllImages(product: Product, size: ImageSize = 'md'): ProductImageSet[] {
  if (product.imageUrls?.length) {
    return product.imageUrls.map((url, i) =>
      cloudinarySet(url, `${product.name} 圖片 ${i + 1}`, size)
    )
  }
  return getProductImages(product.imageFolder, size)
}

