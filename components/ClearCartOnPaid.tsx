'use client'

import { useEffect } from 'react'
import { useCart, STORAGE_KEY } from './CartProvider'

/** 感謝頁確認訂單已付款後，清空瀏覽器端購物車 */
export default function ClearCartOnPaid() {
  const { clear } = useCart()
  useEffect(() => {
    // 子元件 effect 比 CartProvider 的載入 effect 先執行，先移除儲存資料避免被重新載入
    try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
    clear()
    // 只在掛載時執行一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return null
}
