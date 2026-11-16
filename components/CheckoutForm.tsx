'use client'

import type { CheckoutFormInput } from '@/lib/orders/validate'

interface Props {
  value: CheckoutFormInput
  onChange: (v: CheckoutFormInput) => void
  errors: Record<string, string>
}

const inputCls =
  'w-full border border-warm bg-cream px-3 py-2 text-sm focus:outline-none focus:border-charcoal'

function Field({
  label, name, value, onChange, error, type = 'text', placeholder, autoComplete,
}: {
  label: string
  name: keyof CheckoutFormInput
  value: CheckoutFormInput
  onChange: (v: CheckoutFormInput) => void
  error?: string
  type?: string
  placeholder?: string
  autoComplete?: string
}) {
  return (
    <label className="block">
      <span className="block text-xs text-charcoal/70 mb-1 tracking-wide">{label}</span>
      <input
        type={type}
        name={name}
        value={value[name] ?? ''}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={e => onChange({ ...value, [name]: e.target.value })}
        className={inputCls}
      />
      {error && <span className="block text-xs text-vermillion mt-1">{error}</span>}
    </label>
  )
}

export default function CheckoutForm({ value, onChange, errors }: Props) {
  const method = value.shippingMethod
  return (
    <section className="border-t border-warm pt-6 mb-8 space-y-4">
      <h2 className="font-serif text-lg tracking-widest">收件資料</h2>

      <Field label="收件人姓名" name="name" value={value} onChange={onChange} error={errors.name} autoComplete="name" />
      <Field label="手機" name="phone" value={value} onChange={onChange} error={errors.phone} type="tel" placeholder="0912345678" autoComplete="tel" />
      <Field label="Email（寄送訂單通知）" name="email" value={value} onChange={onChange} error={errors.email} type="email" autoComplete="email" />

      <fieldset>
        <legend className="block text-xs text-charcoal/70 mb-2 tracking-wide">配送方式</legend>
        <div className="flex gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio" name="shippingMethod" value="seven"
              checked={method === 'seven'}
              onChange={() => onChange({ ...value, shippingMethod: 'seven' })}
            />
            7-ELEVEN 取貨
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio" name="shippingMethod" value="post"
              checked={method === 'post'}
              onChange={() => onChange({ ...value, shippingMethod: 'post' })}
            />
            郵局寄送
          </label>
        </div>
        {errors.shippingMethod && <span className="block text-xs text-vermillion mt-1">{errors.shippingMethod}</span>}
      </fieldset>

      {method === 'seven' && (
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="門市名稱" name="storeName" value={value} onChange={onChange} error={errors.storeName} placeholder="例如：○○門市" />
            <Field label="店號（6 碼）" name="storeId" value={value} onChange={onChange} error={errors.storeId} placeholder="例如：123456" />
          </div>
          <p className="text-xs text-charcoal/50 mt-2">
            不知道店號？可到
            <a
              href="https://emap.pcsc.com.tw/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-gold mx-1"
            >
              7-ELEVEN 門市查詢
            </a>
            查詢門市名稱與店號。
          </p>
        </div>
      )}
      {method === 'post' && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-1">
            <Field label="郵遞區號" name="zip" value={value} onChange={onChange} error={errors.zip} autoComplete="postal-code" />
          </div>
          <div className="sm:col-span-3">
            <Field label="地址" name="address" value={value} onChange={onChange} error={errors.address} autoComplete="street-address" />
          </div>
        </div>
      )}

      <label className="block">
        <span className="block text-xs text-charcoal/70 mb-1 tracking-wide">備註（選填）</span>
        <textarea
          name="note"
          rows={3}
          maxLength={300}
          value={value.note ?? ''}
          onChange={e => onChange({ ...value, note: e.target.value })}
          className={inputCls}
        />
      </label>
    </section>
  )
}
