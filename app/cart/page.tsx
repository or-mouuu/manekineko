'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useCart } from '@/components/CartProvider'
import { startCheckout } from '@/app/actions/checkout'
import CheckoutForm from '@/components/CheckoutForm'
import type { CheckoutFormInput } from '@/lib/orders/validate'

export default function CartPage() {
  const { items, removeItem, clear, totalPrice } = useCart()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [formValue, setFormValue] = useState<CheckoutFormInput>({ shippingMethod: 'seven' })
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // 售價已含運，運費固定 0（金額以伺服器重新查價為準）
  const shipping = 0

  const handleCheckout = () => {
    setError(null)
    setFieldErrors({})
    startTransition(async () => {
      try {
        // 只送商品 ID；價格由伺服器向 Notion 重新查詢
        const result = await startCheckout(
          items.map(i => ({ productId: i.productId, quantity: 1 })),
          formValue,
        )
        if (!result.ok) {
          setError(result.error)
          setFieldErrors(result.fieldErrors ?? {})
          return
        }
        const { url, params } = result.form

        // 建立隱藏表單，自動送出到 ECPay
        const form = document.createElement('form')
        form.method = 'POST'
        form.action = url
        form.style.display = 'none'

        Object.entries(params).forEach(([key, value]) => {
          const input = document.createElement('input')
          input.type = 'hidden'
          input.name = key
          input.value = value
          form.appendChild(input)
        })

        document.body.appendChild(form)
        form.submit()
      } catch (err) {
        setError(err instanceof Error ? err.message : '結帳時發生錯誤，請稍後再試')
      }
    })
  }

  if (items.length === 0) {
    return (
      <main className="min-h-screen">
        <div className="bg-paper border-b border-stone/60 py-12 px-6">
          <div className="max-w-2xl mx-auto">
            <p className="text-xs tracking-widest text-charcoal/50 mb-2">CART</p>
            <h1 className="font-serif text-3xl tracking-widest">購物車</h1>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-6 py-24 text-center">
          <p className="text-charcoal/50 tracking-widest mb-8">購物車是空的</p>
          <Link
            href="/shop"
            className="inline-block py-3 px-8 bg-ink text-cream text-sm font-serif tracking-widest hover:bg-charcoal transition-colors"
          >
            去逛逛
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen">
      {/* Hero bar */}
      <div className="bg-paper border-b border-stone/60 py-12 px-6">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs tracking-widest text-charcoal/50 mb-2">CART</p>
          <h1 className="font-serif text-3xl tracking-widest">購物車</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Items */}
        <ul className="divide-y divide-warm mb-10">
          {items.map(item => (
            <li key={item.productId} className="py-6 flex gap-5 items-start">
              {/* Image */}
              <div className="w-20 h-20 bg-warm/30 shrink-0 overflow-hidden">
                {item.imageSrc ? (
                  <img
                    src={item.imageSrc}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="font-serif text-stone text-xl">招</span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-serif text-sm leading-snug mb-1">{item.name}</p>
                <p className="text-sm text-charcoal/70">NT$ {item.price.toLocaleString()}</p>
              </div>

              {/* Remove */}
              <button
                onClick={() => removeItem(item.productId)}
                className="text-charcoal/50 hover:text-vermillion transition-colors text-xs tracking-wider shrink-0"
              >
                移除
              </button>
            </li>
          ))}
        </ul>

        {/* Summary */}
        <div className="border-t border-warm pt-6 space-y-3 mb-8">
          <div className="flex justify-between text-sm">
            <span className="text-charcoal/60">商品小計</span>
            <span>NT$ {totalPrice.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-charcoal/60">運費</span>
            <span>{shipping === 0 ? '免運費' : `NT$ ${shipping}`}</span>
          </div>
          <div className="flex justify-between font-serif text-lg pt-3 border-t border-warm">
            <span>合計</span>
            <span>NT$ {(totalPrice + shipping).toLocaleString()}</span>
          </div>
          {shipping > 0 && (
            <p className="text-xs text-charcoal/50 text-right">
              再購買 NT$ {(2000 - totalPrice).toLocaleString()} 即享免運
            </p>
          )}
        </div>

        <CheckoutForm value={formValue} onChange={setFormValue} errors={fieldErrors} />

        {error && (
          <p className="text-xs text-vermillion mb-4 text-center">{error}</p>
        )}

        {/* Checkout button */}
        <button
          onClick={handleCheckout}
          disabled={isPending}
          className="w-full py-4 bg-ink text-cream font-serif tracking-widest text-sm hover:bg-charcoal transition-colors disabled:opacity-50 disabled:cursor-wait mb-4"
        >
          {isPending ? '正在前往付款⋯' : '前往付款（綠界 ECPay）'}
        </button>

        <div className="flex gap-4 text-xs text-charcoal/50 justify-center mb-8">
          <span>Visa / Mastercard / JCB</span>
          <span>·</span>
          <span>ATM 轉帳</span>
          <span>·</span>
          <span>超商代碼</span>
        </div>

        <div className="flex justify-between items-center text-sm">
          <Link href="/shop" className="text-charcoal/60 hover:text-charcoal transition-colors">
            ← 繼續購物
          </Link>
          <button
            onClick={clear}
            className="text-charcoal/50 hover:text-vermillion text-xs transition-colors"
          >
            清空購物車
          </button>
        </div>

        {/* Notes */}
        <div className="mt-10 p-4 bg-warm/20 text-xs text-charcoal/60 leading-loose space-y-1">
          <p>・ 點擊「前往付款」後將跳轉至綠界科技安全付款頁面。</p>
          <p>・ 所有商品均為日本老件，數量有限，下訂後請盡速完成付款。</p>
          <p>・ 如有任何問題請來信 or.mouuu@gmail.com</p>
        </div>
      </div>
    </main>
  )
}
