'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from './CartProvider'
import type { Product } from '@/lib/types'

interface Props {
  product: Product
  imageSrc: string  // 由 server component 解析後傳入，避免 client 讀 fs
}

export default function AddToCartButton({ product, imageSrc }: Props) {
  const { addItem, items } = useCart()
  const router = useRouter()
  const [flash, setFlash] = useState(false)

  const inCart = items.some(i => i.productId === product.id)

  if (product.stock === 'out') {
    return (
      <div className="w-full py-4 bg-warm/30 text-charcoal/60 text-sm tracking-wider text-center">
        此商品已售完
      </div>
    )
  }

  if (!product.orderable) {
    return (
      <div className="w-full py-4 bg-warm/30 text-charcoal/60 text-sm tracking-wider text-center">
        暫不開放線上訂購
        {product.unorderableReason && (
          <span className="block text-xs mt-1 text-charcoal/50">{product.unorderableReason}</span>
        )}
      </div>
    )
  }

  if (inCart) {
    return (
      <button
        onClick={() => router.push('/cart')}
        className="w-full py-4 border border-gold text-gold font-serif tracking-widest text-sm hover:bg-gold hover:text-ink transition-colors"
      >
        已在購物車 — 前往結帳
      </button>
    )
  }

  const handleAdd = () => {
    addItem({
      productId: product.id,
      name: product.name,
      price: product.salePrice ?? product.price,
      imageFolder: product.imageFolder,
      imageSrc,
    })
    setFlash(true)
    setTimeout(() => setFlash(false), 2000)
  }

  return (
    <button
      onClick={handleAdd}
      className="w-full py-4 bg-ink text-cream font-serif tracking-widest text-sm hover:bg-charcoal transition-colors"
    >
      {flash
        ? '✓ 已加入購物車'
        : product.stock === 'limited'
          ? '加入購物車（數量有限）'
          : '加入購物車'}
    </button>
  )
}
