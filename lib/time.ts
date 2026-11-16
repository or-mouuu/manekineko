/** 臺灣時間（Asia/Taipei）格式化工具：不受伺服器時區（Vercel 為 UTC）影響 */

export interface TaipeiParts {
  year: string; month: string; day: string
  hour: string; minute: string; second: string
}

export function taipeiParts(d: Date = new Date()): TaipeiParts {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Taipei',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  })
  const map: Record<string, string> = {}
  for (const part of fmt.formatToParts(d)) map[part.type] = part.value
  return {
    year: map.year, month: map.month, day: map.day,
    hour: map.hour, minute: map.minute, second: map.second,
  }
}

/** yyyy/MM/dd HH:mm:ss（綠界 MerchantTradeDate 格式） */
export function formatTaipei(d: Date = new Date()): string {
  const p = taipeiParts(d)
  return `${p.year}/${p.month}/${p.day} ${p.hour}:${p.minute}:${p.second}`
}

/** ISO 8601 含 +08:00 時區（寫入 Notion 日期欄位用） */
export function isoTaipei(d: Date = new Date()): string {
  const p = taipeiParts(d)
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}+08:00`
}
