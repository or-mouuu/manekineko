// template.tsx 在每次換頁時重新掛載 → 換頁時自然重播進場動畫（柔和淡入）
// 只用 opacity（不用 transform），避免影響 fixed header 與 sticky 篩選列
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-enter">{children}</div>
}
