/**
 * 招貓堂 — 商品主圖 AI 背景改造工具
 *
 * 把純黑背景的商品主圖，交給 Gemini 影像模型（Nano Banana 系列），
 * 保留商品本體、換成有色美術紙背景 + 柔和窗光 + 自然接觸陰影，
 * 產生 3 尺寸 × 2 格式衍生檔，並把改造後的圖 prepend 成該商品的主圖。
 *
 * 用法：
 *   npm run style-images                 # 全部 34 個商品主圖
 *   npm run style-images -- --only 七福神小偷貓_小,fireking盤子   # 只做指定商品
 *   npm run style-images -- --dry        # 不呼叫 API，只測配色與流程
 *
 * 需要：
 *   .env.local 內設 GEMINI_API_KEY（AI Studio 建立，Google AI Pro 可用）
 *   可選 GEMINI_IMAGE_MODEL（預設見下方 DEFAULT_MODEL；請到 AI Studio 確認當前最新影像模型）
 *
 * 畫質最佳：掛上 Transcend 外接碟（會優先讀原始 JPG）；未掛載則退用本地 1800px 檔。
 */

import sharp from 'sharp'
import { GoogleGenAI } from '@google/genai'
import { readFile, writeFile, mkdir } from 'fs/promises'
import { existsSync, readFileSync } from 'fs'
import { join, basename, extname } from 'path'

// ── 讀 .env.local（沿用專案慣例，不依賴 dotenv）────────────────────────────────
const envPath = join(process.cwd(), '.env.local')
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
    const eq = line.indexOf('=')
    if (eq > 0 && !line.trimStart().startsWith('#')) {
      const key = line.slice(0, eq).trim()
      if (!process.env[key]) process.env[key] = line.slice(eq + 1).trim()
    }
  }
}

// ── 設定 ──────────────────────────────────────────────────────────────────────
const SOURCE_DIR = '/Volumes/Transcend/manekineko/black'   // 外接碟原始 JPG（優先）
const OUTPUT_DIR = './public/images/products'
const MANIFEST_PATH = join(OUTPUT_DIR, 'manifest.json')
const STYLED_INPUT_DIR = './styled-input'   // 交給 Gemini 生成、再回收的資料夾

// 影像模型 id：日期較新，請到 AI Studio 確認當前最新（Nano Banana / 後續世代）並以 env 覆寫
const DEFAULT_MODEL = 'gemini-2.5-flash-image'
const MODEL = process.env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL

const AVIF_OPTS = { quality: 72, effort: 6 }
const WEBP_OPTS = { quality: 80 }
const SIZES = [
  { suffix: 'lg', width: 1800 },
  { suffix: 'md', width: 900  },
  { suffix: 'sm', width: 450  },
]

const THROTTLE_MS = 4000   // 每次 API 呼叫間隔，避免 rate limit
const MAX_RETRY = 2

// ── 日式低彩度色盤 ────────────────────────────────────────────────────────────
// temp：warm / cool / neutral，用來與商品色調做互補搭配
const PALETTE = [
  { name: '生成',   nameJa: 'kinari',    hex: '#EDE6D3', temp: 'warm',    desc: '溫潤的生成米白，帶纖維感' },
  { name: '砂色',   nameJa: 'suna',      hex: '#D9C7A0', temp: 'warm',    desc: '沉靜的砂棕米色' },
  { name: '灰桜',   nameJa: 'haizakura', hex: '#E0C8C8', temp: 'warm',    desc: '極淡的灰調櫻粉' },
  { name: '枯茶',   nameJa: 'kareicha',  hex: '#8C6E4F', temp: 'warm',    desc: '枯葉般的柔和茶棕' },
  { name: '利休鼠', nameJa: 'rikyunezu', hex: '#9DA08A', temp: 'cool',    desc: '帶綠的利休灰' },
  { name: '錆浅葱', nameJa: 'sabiasagi', hex: '#6E8B8E', temp: 'cool',    desc: '低調的錆青綠' },
  { name: '藍鼠',   nameJa: 'ainezu',    hex: '#6A7C86', temp: 'cool',    desc: '沉靜的藍灰' },
  { name: '深川鼠', nameJa: 'fukagawa',  hex: '#97A0A0', temp: 'cool',    desc: '清淡的青灰' },
  { name: '抹茶鼠', nameJa: 'matcha',    hex: '#A7A882', temp: 'neutral', desc: '低彩度抹茶綠灰' },
  { name: '墨',     nameJa: 'sumi',      hex: '#3C3B39', temp: 'neutral', desc: '溫黑的墨色（適合極淺物件）' },
]

// 手動覆寫：folder 名稱 → 色盤 name（想指定特定商品用哪個底色時填這裡）
const COLOR_OVERRIDES = {
  // '七福神小偷貓_小': '藍鼠',
}

// ── 主色偵測：取非黑像素的平均色，回 { r,g,b, hue, light } ──────────────────────
async function detectObjectColor(buffer) {
  const { data, info } = await sharp(buffer)
    .resize(80, 80, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const ch = info.channels
  let r = 0, g = 0, b = 0, n = 0
  for (let i = 0; i < data.length; i += ch) {
    const pr = data[i], pg = data[i + 1], pb = data[i + 2]
    if (pr + pg + pb < 60) continue          // 跳過近黑背景
    if (pr > 245 && pg > 245 && pb > 245) continue // 跳過純白高光
    r += pr; g += pg; b += pb; n++
  }
  if (n === 0) return { r: 128, g: 128, b: 128, hue: 0, light: 0.5 }
  r /= n; g /= n; b /= n
  const { hue, light } = rgbToHsl(r, g, b)
  return { r, g, b, hue, light }
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const light = (max + min) / 2
  let hue = 0
  if (max !== min) {
    const d = max - min
    if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0))
    else if (max === g) hue = (b - r) / d + 2
    else hue = (r - g) / d + 4
    hue *= 60
  }
  return { hue, light }
}

// ── 依商品色調自動配互補底色 ──────────────────────────────────────────────────
function pickBackground(folder, color) {
  if (COLOR_OVERRIDES[folder]) {
    return PALETTE.find(p => p.name === COLOR_OVERRIDES[folder]) || PALETTE[0]
  }
  // 判斷商品色溫：紅/橙/黃(hue 0–70 或 330–360) = 暖；其餘 = 冷；接近無彩則看亮度
  const h = color.hue
  const warmObject = (h <= 70 || h >= 330)
  // 暖物件配冷底、冷物件配暖底，做出對比
  let candidates = PALETTE.filter(p => p.temp === (warmObject ? 'cool' : 'warm'))
  // 極淺物件（奶白貓）可考慮墨色戲劇對比，偶爾加入
  if (color.light > 0.72) candidates = candidates.concat(PALETTE.filter(p => p.nameJa === 'sumi'))
  if (candidates.length === 0) candidates = PALETTE
  // 用 folder 名稱雜湊挑一個，確保同色溫群組間仍有變化且可重現
  const hash = [...folder].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return candidates[hash % candidates.length]
}

// ── Prompt 模板 ───────────────────────────────────────────────────────────────
function buildPrompt(bg) {
  return [
    'You are an expert product photographer retoucher.',
    'Keep the product in this image EXACTLY as-is — do not alter its shape, proportions, colours, glaze, hand-painted patterns, chips, or any detail. Do not add, remove, or redesign any part of the object.',
    'Remove the black background completely and place the object on an infinite, seamless, matte, finely-textured Japanese art paper (washi) background. The paper background must fill the ENTIRE frame completely from edge to edge with NO visible paper roll edges, side cuts, borders, or studio walls.',
    `The paper colour is ${bg.name} (${bg.nameJa}) — ${bg.desc}, hex EXACTLY ${bg.hex}. Muted, low-chroma, calm. Every photo of this same product MUST use this identical background colour (${bg.hex}); do not vary the hue, lightness, or tone between different images of the same product.`,
    'Light it with soft, directional window light coming from the upper-left, with gentle natural falloff. Cast a soft, realistic contact shadow beneath the object toward the lower-right.',
    'Mood: refined Japanese minimalist editorial catalogue photography. No props, no text, no logos, no watermark, no reflections of a studio.',
    'Composition: PRESERVE the original framing and crop of the input photo. If the input shows the whole object, keep it centred with generous breathing room in a roughly square frame. If the input is a close-up or cropped detail shot (the object fills most of the frame or extends past its edges), KEEP that exact close-up framing — do NOT zoom out, shrink, re-centre, or add empty margins; only replace the background and relight while keeping the object at the same size, crop, and position. Photorealistic, high-end, natural.',
  ].join(' ')
}

// ── 呼叫 Gemini，回傳改造後 PNG buffer ────────────────────────────────────────
async function styleWithGemini(ai, inputBuffer, mimeType, prompt) {
  const base64 = inputBuffer.toString('base64')
  for (let attempt = 0; attempt <= MAX_RETRY; attempt++) {
    try {
      const res = await ai.models.generateContent({
        model: MODEL,
        contents: [{
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: base64 } },
          ],
        }],
        config: { responseModalities: ['IMAGE', 'TEXT'] },
      })
      const parts = res?.candidates?.[0]?.content?.parts || []
      const imgPart = parts.find(p => p.inlineData?.data)
      if (imgPart) return Buffer.from(imgPart.inlineData.data, 'base64')
      const textPart = parts.find(p => p.text)?.text
      throw new Error(`模型未回傳影像${textPart ? `：${textPart.slice(0, 120)}` : ''}`)
    } catch (err) {
      if (attempt === MAX_RETRY) throw err
      const wait = THROTTLE_MS * (attempt + 1)
      console.log(`     ⚠ 第 ${attempt + 1} 次失敗（${err.message}），${wait / 1000}s 後重試`)
      await sleep(wait)
    }
  }
}

// ── 由改造後大圖，產生 3 尺寸 × 2 格式衍生檔，回 manifest 用的 sizes 物件 ────────
async function writeDerivatives(styledBuffer, outputDir, stem) {
  const sizes = {}
  for (const { suffix, width } of SIZES) {
    const base = `styled-${stem}-${suffix}`
    const img = sharp(styledBuffer).resize(width, null, { withoutEnlargement: true, fit: 'inside' })
    await img.clone().avif(AVIF_OPTS).toFile(join(outputDir, `${base}.avif`))
    await img.clone().webp(WEBP_OPTS).toFile(join(outputDir, `${base}.webp`))
    sizes[suffix] = { avif: `${base}.avif`, webp: `${base}.webp` }
  }
  return sizes
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

// ── 取主圖來源 buffer：優先外接碟原檔，退回本地 lg webp ─────────────────────────
async function loadHeroSource(folder, hero) {
  const originalName = hero.original                       // e.g. IMG_3715.JPG
  const drivePath = join(SOURCE_DIR, folder, originalName)
  if (existsSync(drivePath)) {
    return { buffer: await readFile(drivePath), mime: 'image/jpeg', from: '外接碟原檔' }
  }
  const localLg = join(OUTPUT_DIR, folder, hero.sizes.lg.webp)
  if (existsSync(localLg)) {
    return { buffer: await readFile(localLg), mime: 'image/webp', from: '本地 lg（畫質略降）' }
  }
  return null
}

// ── 共用 helpers（per-image 模型）─────────────────────────────────────────────
const IMG_EXTS = ['.png', '.jpg', '.jpeg', '.webp']

function stemOf(name) { return basename(name, extname(name)) }

function blackSizes(stem) {
  return {
    lg: { avif: `${stem}-lg.avif`, webp: `${stem}-lg.webp` },
    md: { avif: `${stem}-md.avif`, webp: `${stem}-md.webp` },
    sm: { avif: `${stem}-sm.avif`, webp: `${stem}-sm.webp` },
  }
}
function styledSizes(stem) {
  return {
    lg: { avif: `styled-${stem}-lg.avif`, webp: `styled-${stem}-lg.webp` },
    md: { avif: `styled-${stem}-md.avif`, webp: `styled-${stem}-md.webp` },
    sm: { avif: `styled-${stem}-sm.avif`, webp: `styled-${stem}-sm.webp` },
  }
}

// 該商品的原始照片清單（過濾掉 __styled__ 佔位項），保留原順序
function originalEntries(entry) {
  return (entry.images || []).filter(e => e.original && e.original !== '__styled__')
}

// 找某張圖的 styled 來源 PNG（Gemini 生成）：per-image 命名優先，flat hero 次之
function findStyledInput(folder, stem, isHero) {
  for (const ext of IMG_EXTS) {
    const p = join(STYLED_INPUT_DIR, `${folder}_${stem}${ext}`)
    if (existsSync(p)) return p
  }
  if (isHero) {
    for (const ext of IMG_EXTS) {
      const p = join(STYLED_INPUT_DIR, `${folder}${ext}`)
      if (existsSync(p)) return p
    }
  }
  return null
}

// 該圖是否已有 styled 衍生檔（之前已產生過）
function hasStyledDerivative(folder, stem) {
  return existsSync(join(OUTPUT_DIR, folder, `styled-${stem}-lg.webp`))
}

// 依第一張原圖偵測商品主色，配底色（整個商品一致）
async function productBg(folder, firstStem) {
  const localBlack = join(OUTPUT_DIR, folder, `${firstStem}-lg.webp`)
  const drive = join(SOURCE_DIR, folder, `${firstStem}.JPG`)
  const detectPath = existsSync(localBlack) ? localBlack : (existsSync(drive) ? drive : null)
  if (!detectPath) return pickBackground(folder, { hue: 0, light: 0.5 })
  return pickBackground(folder, await detectObjectColor(await readFile(detectPath)))
}

// ── 模式 A：產生交接給 Gemini 的檔案（per-image，尚未改造的每張圖各一筆）──────────
async function modeHandoff(manifest, only) {
  console.log('產生 Gemini 交接檔案（每張尚未改造的圖各一筆）…\n')
  if (!existsSync(STYLED_INPUT_DIR)) await mkdir(STYLED_INPUT_DIR, { recursive: true })

  const tasks = []
  const rows = []
  let productCount = 0

  for (const entry of manifest) {
    if (only && !only.includes(entry.folder)) continue
    const origs = originalEntries(entry)
    if (origs.length === 0) { console.log(`⏭ ${entry.folder}：無原始圖，略過`); continue }

    const firstStem = stemOf(origs[0].original)
    const bg = await productBg(entry.folder, firstStem)
    productCount++

    let pending = 0
    for (let i = 0; i < origs.length; i++) {
      const stem = stemOf(origs[i].original)
      const isHero = i === 0
      // 已有 styled 來源或已產生過衍生檔 → 不需再生成
      if (findStyledInput(entry.folder, stem, isHero) || hasStyledDerivative(entry.folder, stem)) continue

      const localPath = join(OUTPUT_DIR, entry.folder, `${stem}-lg.webp`)
      const drivePath = join(SOURCE_DIR, entry.folder, `${stem}.JPG`)
      tasks.push({
        folder: entry.folder,
        original: origs[i].original,
        sourceLocal: localPath.replace(/^\.\//, ''),
        sourceDrive: existsSync(drivePath) ? drivePath : null,
        background: { name: bg.name, nameJa: bg.nameJa, hex: bg.hex, desc: bg.desc },
        prompt: buildPrompt(bg),
        output: `styled-input/${entry.folder}_${stem}.png`,
      })
      pending++
    }
    const styledAlready = origs.length - pending
    rows.push(`| ${entry.folder} | ${bg.name} ${bg.nameJa} | \`${bg.hex}\` | ${styledAlready}/${origs.length} | ${pending} |`)
    console.log(`📋 ${entry.folder}  →  ${bg.name} ${bg.nameJa}  （已完成 ${styledAlready}/${origs.length}，待生成 ${pending}）`)
  }

  await writeFile(join(STYLED_INPUT_DIR, 'tasks.json'), JSON.stringify(tasks, null, 2))
  await writeFile(join(STYLED_INPUT_DIR, 'GEMINI_HANDOFF.md'), handoffMarkdown(rows))

  console.log(`\n✅ ${productCount} 個商品，共 ${tasks.length} 張待生成：`)
  console.log(`   styled-input/tasks.json`)
  console.log(`   styled-input/GEMINI_HANDOFF.md`)
  if (tasks.length === 0) console.log('（全部圖片都已改造，直接 npm run style-images -- --ingest 即可）')
  else console.log(`\n交給 Gemini 生成後存回 styled-input/，再執行：npm run style-images -- --ingest`)
}

function handoffMarkdown(rows) {
  return `# 招貓堂 — 商品照背景改造任務（交給 Gemini，逐張）

## 你的任務
把每張商品照片的**純黑背景**換成**有色日式美術紙背景**，加上柔和窗光與自然陰影，
**商品本體完全保留、不可更動**。**同一商品的每張圖用同一個底色**（已幫你配好）。

## 逐項任務清單
所有任務都在同目錄的 **\`tasks.json\`**，每筆是**一張圖**，包含：
- \`sourceLocal\`：輸入圖（repo 相對路徑，一定存在）
- \`sourceDrive\`：外接碟原檔（若不為 null，畫質更好，優先用這個）
- \`background\`：這個商品指定的底色（同商品所有圖一致）
- \`prompt\`：**直接拿去用的完整英文提示詞**（已含該商品底色）
- \`output\`：**輸出檔存這裡**，檔名不可更改（格式 \`styled-input/<商品資料夾>_<原檔名>.png\`）

## 每一筆請這樣做
1. 讀 \`sourceDrive\`（若有）否則 \`sourceLocal\` 作為輸入圖。
2. 用該筆的 \`prompt\` 生成新圖。
3. 存成 PNG 到 \`output\` 指定的路徑（例如 \`styled-input/七福神小偷貓_小_IMG_3716.png\`）。
   - **一張圖一個檔**、**檔名務必等於 output**（供後續程式自動回收）。
   - 盡量輸出最大解析度（理想 ≥1024px）。

## 鐵律
- 商品的形狀、比例、釉色、彩繪、缺角等**任何細節都不能改**。
- 只換背景與打光，不要加道具、文字、logo、浮水印。
- 低彩度、日式極簡、寫實型錄攝影感。
- **同一商品的每張圖，背景色必須完全一致**：用同一個 hex，不可在同商品的不同圖之間變化色相、明度或色調。
- **特寫／裁切照維持原構圖**：若原圖是特寫或裁切的細節照（物件佔滿畫面或超出邊緣），保持該特寫取景，**不要縮小、置中或加留白**；只換背景與打光、物件維持原本大小與位置。唯有「整體物件照」才置中並留白。

## 各商品進度與底色
| 商品資料夾 | 底色 | Hex | 已完成 | 本次待生成 |
|------------|------|-----|--------|-----------|
${rows.join('\n')}

## 完成後
把 PNG 存在 \`styled-input/\` 後，回到終端機執行：
\`\`\`
npm run style-images -- --ingest
\`\`\`
程式會自動產生 3 尺寸 × 2 格式，並重建每個商品的圖片清單（已生成的用改造版、其餘維持黑底、可逆、可重複執行）。
`
}

// ── 模式 B：回收 styled-input/ 的圖，重建每個商品的圖片清單（per-image、自我修復）──
async function modeIngest(manifest, only) {
  console.log('回收 styled-input/ 並重建每個商品的圖片清單…\n')
  let styledTotal = 0, blackTotal = 0, newlyBuilt = 0

  for (const entry of manifest) {
    if (only && !only.includes(entry.folder)) continue
    const origs = originalEntries(entry)
    if (origs.length === 0) { console.log(`⏭ ${entry.folder}：無原始圖，略過`); continue }

    const outputDir = join(OUTPUT_DIR, entry.folder)
    if (!existsSync(outputDir)) await mkdir(outputDir, { recursive: true })

    const rebuilt = []
    let styledN = 0
    for (let i = 0; i < origs.length; i++) {
      const original = origs[i].original
      const stem = stemOf(original)
      const isHero = i === 0
      const inputPng = findStyledInput(entry.folder, stem, isHero)

      if (inputPng) {
        // 有新的 Gemini 生成圖 → （重新）產生衍生檔
        await writeDerivatives(await readFile(inputPng), outputDir, stem)
        rebuilt.push({ original, styled: true, sizes: styledSizes(stem) })
        styledN++; newlyBuilt++
      } else if (hasStyledDerivative(entry.folder, stem)) {
        // 之前已產生過 styled 衍生檔 → 直接沿用
        rebuilt.push({ original, styled: true, sizes: styledSizes(stem) })
        styledN++
      } else {
        // 尚未改造 → 維持黑底
        rebuilt.push({ original, styled: false, sizes: blackSizes(stem) })
      }
    }

    entry.images = rebuilt
    await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
    styledTotal += styledN
    blackTotal += rebuilt.length - styledN
    const mark = styledN === rebuilt.length ? '✅' : (styledN > 0 ? '◐' : '○')
    console.log(`${mark} ${entry.folder}：styled ${styledN}/${rebuilt.length}`)
  }

  console.log(`\n完成。styled 共 ${styledTotal} 張，仍為黑底 ${blackTotal} 張（本次新產生 ${newlyBuilt} 張衍生檔）`)
  console.log('請執行 npm run dev 檢視 /shop 與商品詳情頁')
}

// ── 模式 C：直接呼叫 Gemini API（若你有金鑰、想一鍵跑完）─────────────────────────
async function modeStyle(manifest, only, dry, allImages = false, skip = []) {
  console.log(`模型：${MODEL}`)
  if (allImages) console.log('模式：全圖片改造 (包含副圖與多角度特寫)')
  if (skip.length > 0) console.log(`跳過資料夾：${skip.join(', ')}`)
  if (!existsSync(SOURCE_DIR)) console.log('（外接碟未掛載 → 將使用本地 1800px 檔作為來源）')

  let ai = null
  if (!dry) {
    if (!process.env.GEMINI_API_KEY) {
      console.error('缺少 GEMINI_API_KEY（請在 .env.local 設定，或改用 --handoff 交給 Gemini，或 --dry 只測流程）')
      process.exit(1)
    }
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  }

  let done = 0, skipped = 0, failed = 0
  for (const entry of manifest) {
    if (only && !only.includes(entry.folder)) continue
    if (skip && skip.includes(entry.folder)) { console.log(`⏭ ${entry.folder}：指定跳過`); skipped++; continue }
    if (!entry.images || entry.images.length === 0) { console.log(`⏭ ${entry.folder}：無圖片，略過`); skipped++; continue }

    const outputDir = join(OUTPUT_DIR, entry.folder)
    if (!existsSync(outputDir)) await mkdir(outputDir, { recursive: true })

    const sampleImg = entry.images.find(img => img.original !== '__styled__') || entry.images[0]
    const sampleSrc = await loadHeroSource(entry.folder, sampleImg)
    if (!sampleSrc) { console.log(`⏭ ${entry.folder}：找不到來源圖，略過`); skipped++; continue }
    const color = await detectObjectColor(sampleSrc.buffer)
    const bg = pickBackground(entry.folder, color)
    console.log(`📁 ${entry.folder}  →  背景【${bg.name} ${bg.nameJa}】`)

    const targets = allImages 
      ? entry.images.filter(img => img.original !== '__styled__')
      : [entry.images[0]]

    for (const img of targets) {
      if (img.original === '__styled__') { skipped++; continue }
      if (img.sizes?.lg?.webp?.startsWith('styled-')) {
        skipped++
        continue
      }

      const stem = basename(img.original, extname(img.original))
      const styledLg = join(outputDir, `styled-${stem}-lg.webp`)
      if (existsSync(styledLg)) {
        img.sizes = {
          lg: { avif: `styled-${stem}-lg.avif`, webp: `styled-${stem}-lg.webp` },
          md: { avif: `styled-${stem}-md.avif`, webp: `styled-${stem}-md.webp` },
          sm: { avif: `styled-${stem}-sm.avif`, webp: `styled-${stem}-sm.webp` },
        }
        done++
        continue
      }

      const src = await loadHeroSource(entry.folder, img)
      if (!src) { console.log(`   ⏭ ${img.original}：找不到來源圖，略過`); skipped++; continue }

      if (dry) { console.log(`   [DRY] 改造 ${img.original}`); done++; continue }

      try {
        console.log(`   📷 改造中：${img.original} ...`)
        const styled = await styleWithGemini(ai, src.buffer, src.mime, buildPrompt(bg))
        const sizes = await writeDerivatives(styled, outputDir, stem)
        img.sizes = sizes
        console.log(`     ✅ ${img.original} 改造完成`)
        done++
        await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
        await sleep(THROTTLE_MS)
      } catch (err) {
        console.log(`     ❌ ${img.original} 失敗：${err.message}`)
        failed++
      }
    }

    if (allImages && entry.images[0]?.original === '__styled__') {
      entry.images.shift()
      await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
    }
  }
  console.log(`\n完成 ${done}，略過 ${skipped}，失敗 ${failed}`)
  if (!dry && done > 0) console.log('請執行 npm run dev 檢視 /shop')
}

// ── 主流程：依參數分派模式 ────────────────────────────────────────────────────
async function main() {
  const args = process.argv.slice(2)
  const dry = args.includes('--dry')
  const handoff = args.includes('--handoff')
  const ingest = args.includes('--ingest')
  const allImages = args.includes('--all')
  const onlyIdx = args.indexOf('--only')
  const only = onlyIdx >= 0 ? (args[onlyIdx + 1] || '').split(',').filter(Boolean) : null
  const skipIdx = args.indexOf('--skip')
  const skip = skipIdx >= 0 ? (args[skipIdx + 1] || '').split(',').filter(Boolean) : []

  console.log('招貓堂 — 商品主圖 AI 背景改造\n')

  if (!existsSync(MANIFEST_PATH)) {
    console.error(`找不到 ${MANIFEST_PATH}，請先執行 npm run convert-images`)
    process.exit(1)
  }
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf-8'))

  if (handoff) return modeHandoff(manifest, only)
  if (ingest) return modeIngest(manifest, only)
  return modeStyle(manifest, only, dry, allImages, skip)
}

main().catch(err => { console.error(err); process.exit(1) })

