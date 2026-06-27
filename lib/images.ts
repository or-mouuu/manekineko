import { readFileSync, existsSync } from 'fs'
import path from 'path'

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
  if (_manifest) return _manifest
  const manifestPath = path.join(process.cwd(), 'public/images/products/manifest.json')
  if (!existsSync(manifestPath)) return []
  try {
    _manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'))
    return _manifest ?? []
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
