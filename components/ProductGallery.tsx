'use client'

import { useState } from 'react'
import type { ProductImageSet } from '@/lib/images'

interface Props {
  images: ProductImageSet[]
  productName: string
}

export default function ProductGallery({ images, productName }: Props) {
  const [current, setCurrent] = useState(0)

  if (images.length === 0) {
    return (
      <div className="aspect-square bg-warm/30 flex items-center justify-center">
        <span className="font-serif text-stone text-6xl">招</span>
      </div>
    )
  }

  const img = images[current]

  return (
    <div className="space-y-3">
      {/* Main image：切換時交叉淡入 */}
      <div className="aspect-square bg-warm/30 overflow-hidden">
        <picture key={current}>
          <source srcSet={img.avif} type="image/avif" />
          <source srcSet={img.webp} type="image/webp" />
          <img
            src={img.webp}
            alt={`${productName} — ${img.alt}`}
            className="w-full h-full object-cover animate-fade-in"
          />
        </picture>
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((thumb, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`aspect-square bg-warm/30 overflow-hidden border-2 transition-colors ease-soft ${
                i === current ? 'border-gold' : 'border-transparent hover:border-stone'
              }`}
            >
              <picture>
                <source srcSet={thumb.avif} type="image/avif" />
                <source srcSet={thumb.webp} type="image/webp" />
                <img
                  src={thumb.webp}
                  alt={thumb.alt}
                  className="w-full h-full object-cover"
                />
              </picture>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
