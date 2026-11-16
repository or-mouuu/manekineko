/** 結帳表單伺服器端驗證（前台也會做基本檢查，但以此為準） */
import type { Recipient, ShippingInfo, ShippingMethod } from './types'

export interface CheckoutFormInput {
  name?: string
  phone?: string
  email?: string
  note?: string
  shippingMethod?: string
  storeName?: string
  storeId?: string
  zip?: string
  address?: string
}

export type ValidationResult =
  | { ok: true; recipient: Recipient; shipping: ShippingInfo }
  | { ok: false; errors: Record<string, string> }

const clean = (v: unknown, max: number) =>
  String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)

export function validateCheckoutForm(input: CheckoutFormInput): ValidationResult {
  const errors: Record<string, string> = {}
  const name = clean(input.name, 30)
  const phone = clean(input.phone, 20).replace(/[\s-]/g, '')
  const email = clean(input.email, 100)
  const note = clean(input.note, 300)
  const method = clean(input.shippingMethod, 10) as ShippingMethod

  if (!name) errors.name = '請填寫收件人姓名'
  if (!/^09\d{8}$/.test(phone)) errors.phone = '請填寫 09 開頭的 10 碼手機號碼'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = '請填寫正確的 Email'

  let shipping: ShippingInfo | null = null
  if (method === 'seven') {
    const storeName = clean(input.storeName, 30)
    const storeId = clean(input.storeId, 10)
    if (!storeName) errors.storeName = '請填寫 7-ELEVEN 門市名稱'
    if (!/^\d{6}$/.test(storeId)) errors.storeId = '請填寫 6 碼 7-ELEVEN 店號'
    shipping = { method, storeName, storeId }
  } else if (method === 'post') {
    const zip = clean(input.zip, 6)
    const address = clean(input.address, 120)
    if (!/^\d{3}(\d{2,3})?$/.test(zip)) errors.zip = '請填寫 3、5 或 6 碼郵遞區號'
    if (address.length < 6) errors.address = '請填寫完整收件地址'
    shipping = { method, zip, address }
  } else {
    errors.shippingMethod = '請選擇配送方式'
  }

  if (Object.keys(errors).length > 0 || !shipping) return { ok: false, errors }
  return { ok: true, recipient: { name, phone, email, note }, shipping }
}
