'use client'

import { useEffect, useRef, useState } from 'react'

interface Props {
  children: React.ReactNode
  delay?: number        // 毫秒，做 stagger 用
  className?: string
  as?: 'div' | 'li' | 'section'
}

/**
 * 捲動淡入：進入視窗時淡入上升。
 * - SSR / 未掛載前內容即可見（避免無 JS 或 reduced-motion 時永久隱形）
 * - 掛載後才設起始隱藏態，再由 IntersectionObserver 觸發動畫
 */
export default function Reveal({ children, delay = 0, className = '', as = 'div' }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [mounted, setMounted] = useState(false)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    // 刻意在掛載後才切換狀態，確保 SSR 輸出與首次 hydration 一致（內容先可見）
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
    const el = ref.current
    if (!el) return

    // 尊重使用者的減少動態偏好
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShown(true)
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShown(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const Tag = as
  // 未掛載：不加起始隱藏態 → 內容可見（SSR / 無 JS 安全）
  // 已掛載未進場：隱藏；進場：淡入上升
  const state = !mounted ? '' : shown ? 'animate-fade-rise' : 'opacity-0'

  return (
    <Tag
      ref={ref as never}
      data-reveal
      className={`${state} ${className}`}
      style={shown && delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  )
}
