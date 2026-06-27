import Link from 'next/link'
import type { Product } from '@/lib/types'
import type { ProductImageSet } from '@/lib/images'

interface Props {
  product: Product
  image: ProductImageSet | null
}

export default function ProductCard({ product, image }: Props) {
  return (
    <Link href={`/shop/${product.id}`} className="group block">
      {/* Image */}
      <div className="aspect-square bg-ink overflow-hidden mb-3 relative">
        {image ? (
          <picture>
            <source srcSet={image.avif} type="image/avif" />
            <source srcSet={image.webp} type="image/webp" />
            <img
              src={image.webp}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </picture>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="font-serif text-warm/30 text-3xl">招</span>
          </div>
        )}

        {product.stock === 'out' && (
          <div className="absolute inset-0 bg-ink/60 flex items-center justify-center">
            <span className="text-warm/80 text-xs tracking-widest">已售完</span>
          </div>
        )}
      </div>

      {/* Info */}
      <p className="font-serif text-sm leading-snug mb-1 group-hover:text-gold transition-colors">
        {product.name}
      </p>
      <p className="text-xs text-charcoal/60 mb-1">{product.material}・{product.size}</p>

      <div className="flex items-center gap-2">
        {product.salePrice ? (
          <>
            <span className="text-sm text-vermillion">NT$ {product.salePrice.toLocaleString()}</span>
            <span className="text-xs text-warm line-through">NT$ {product.price.toLocaleString()}</span>
          </>
        ) : (
          <span className="text-sm text-charcoal">NT$ {product.price.toLocaleString()}</span>
        )}
        {product.stock === 'limited' && (
          <span className="text-xs text-vermillion tracking-wide">數量有限</span>
        )}
      </div>
    </Link>
  )
}
