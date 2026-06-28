'use server'

import { buildECPayFormData } from '@/lib/ecpay'
import type { CartItem } from '@/lib/cart'

export async function startCheckout(items: CartItem[]) {
  if (!items?.length) throw new Error('購物車是空的')
  return buildECPayFormData(items)
}
