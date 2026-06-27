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
      <div className="aspect-square bg-ink flex items-center justify-center">
        <span className="font-serif text-warm/20 text-6xl">招</span>
      </div>
    )
  }

  const img = images[current]

  return (
    <div className="space-y-3">
      {/* Main image */}
      <div className="aspect-square bg-ink overflow-hidden">
        <picture>
          <source srcSet={img.avif} type="image/avif" />
          <source srcSet={img.webp} type="image/webp" />
          <img
            src={img.webp}
            alt={`${productName} — ${img.alt}`}
            className="w-full h-full object-cover"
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
              className={`aspect-square bg-ink overflow-hidden border-2 transition-colors ${
                i === current ? 'border-gold' : 'border-transparent hover:border-warm'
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
