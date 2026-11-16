'use client'

import { createContext, useContext, useReducer, useEffect } from 'react'
import type { CartItem } from '@/lib/cart'

interface CartState { items: CartItem[] }

type CartAction =
  | { type: 'ADD'; item: CartItem }
  | { type: 'REMOVE'; productId: string }
  | { type: 'CLEAR' }
  | { type: 'LOAD'; items: CartItem[] }

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD': {
      const exists = state.items.some(i => i.productId === action.item.productId)
      if (exists) return state // 老件唯一件，不重複加
      return { items: [...state.items, action.item] }
    }
    case 'REMOVE':
      return { items: state.items.filter(i => i.productId !== action.productId) }
    case 'CLEAR':
      return { items: [] }
    case 'LOAD':
      return { items: action.items }
  }
}

interface CartContextValue {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity'>) => void
  removeItem: (productId: string) => void
  clear: () => void
  totalCount: number
  totalPrice: number
}

const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart 必須在 CartProvider 內使用')
  return ctx
}

export const STORAGE_KEY = 'manekineko-cart'

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [] })

  // 從 localStorage 載入
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) dispatch({ type: 'LOAD', items: JSON.parse(saved) })
    } catch { /* ignore */ }
  }, [])

  // 同步 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items))
  }, [state.items])

  const value: CartContextValue = {
    items: state.items,
    addItem: item => dispatch({ type: 'ADD', item: { ...item, quantity: 1 } }),
    removeItem: productId => dispatch({ type: 'REMOVE', productId }),
    clear: () => dispatch({ type: 'CLEAR' }),
    totalCount: state.items.reduce((s, i) => s + i.quantity, 0),
    totalPrice: state.items.reduce((s, i) => s + i.price * i.quantity, 0),
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
