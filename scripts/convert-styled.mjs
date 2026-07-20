/**
 * 招貓堂 — 商品照轉檔（依商品資料夾）
 *
 * 你只要把每個商品的最終照片，放進 styled-source/<商品資料夾>/ 裡，
 * 這支腳本會自動轉成網頁需要的 3 種尺寸 × (WebP + AVIF)，
 * 寫入 public/images/products/<商品資料夾>/，並更新該商品在 manifest 的圖片清單。
 *
 * 用法：
 *   1. 打開 styled-source/，裡面已依商品建好資料夾（名稱同 Notion 的「圖片資料夾」）
 *   2. 把該商品的照片放進對應資料夾（jpg / jpeg / png / webp 皆可）
 *      - 顯示順序＝檔名排序，想控制順序就用 01.jpg、02.jpg… 命名（第一張即為主圖）
 *   3. 執行：npm run convert-styled
 *
 * 規則：
 *   - 有放圖的商品 → manifest 會「用這些新圖取代」原本的清單（原黑底圖仍留在硬碟但不使用）
 *   - 沒放圖的商品 → 維持原狀
 *   - 可重複執行；之後補圖再跑一次即可
 *
 * 注意：若日後重跑 `npm run convert-images`（從外接碟黑底原檔重建 manifest），
 *       會覆蓋掉這裡的設定，需要再跑一次 convert-styled。
 */

import sharp from 'sharp'
import { readdir, mkdir, readFile, writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join, basename, extname } from 'path'

const SOURCE_DIR = './styled-source'
const OUTPUT_DIR = './public/images/products'
const MANIFEST_PATH = join(OUTPUT_DIR, 'manifest.json')

const AVIF_OPTS = { quality: 72, effort: 6 }
const WEBP_OPTS = { quality: 80 }
const SIZES = [
  { suffix: 'lg', width: 1800 }, // 商品大圖
  { suffix: 'md', width: 900  }, // 中圖
  { suffix: 'sm', width: 450  }, // 縮圖
]
const IMG_RE = /\.(jpe?g|png|webp)$/i

// 自然排序（01, 02, 10 而非 01, 10, 02）
const naturalSort = (a, b) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })

async function convertOne(inputPath, outputDir, stem) {
  const sizes = {}
  for (const { suffix, width } of SIZES) {
    const base = `styled-${stem}-${suffix}`
    const img = sharp(inputPath).resize(width, null, { withoutEnlargement: true, fit: 'inside' })
    await img.clone().avif(AVIF_OPTS).toFile(join(outputDir, `${base}.avif`))
    await img.clone().webp(WEBP_OPTS).toFile(join(outputDir, `${base}.webp`))
    sizes[suffix] = { avif: `${base}.avif`, webp: `${base}.webp` }
  }
  return sizes
}

async function main() {
  if (!existsSync(SOURCE_DIR)) {
    console.error(`找不到 ${SOURCE_DIR}/。請先建立此資料夾，並在裡面用「商品資料夾名稱」建子資料夾放圖。`)
    process.exit(1)
  }
  if (!existsSync(MANIFEST_PATH)) {
    console.error(`找不到 ${MANIFEST_PATH}，請先執行 npm run convert-images`)
    process.exit(1)
  }

  const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf-8'))
  const dirEntries = await readdir(SOURCE_DIR, { withFileTypes: true })
  const folders = dirEntries.filter(e => e.isDirectory()).map(e => e.name)

  console.log(`招貓堂 — 商品照轉檔（styled-source 內有 ${folders.length} 個商品資料夾）\n`)

  let totalImgs = 0, updated = 0, added = 0, empty = 0
  for (const folder of folders) {
    const inDir = join(SOURCE_DIR, folder)
    const files = (await readdir(inDir)).filter(f => IMG_RE.test(f)).sort(naturalSort)
    if (files.length === 0) { empty++; continue }

    const outDir = join(OUTPUT_DIR, folder)
    if (!existsSync(outDir)) await mkdir(outDir, { recursive: true })

    const images = []
    for (const file of files) {
      const stem = basename(file, extname(file))
      const sizes = await convertOne(join(inDir, file), outDir, stem)
      images.push({ original: file, styled: true, sizes })
      totalImgs++
      process.stdout.write(`  ✓ ${folder}/${file}\n`)
    }

    const idx = manifest.findIndex(e => e.folder === folder)
    if (idx >= 0) { manifest[idx].images = images; updated++ }
    else { manifest.push({ folder, images }); added++ }
    console.log(`📁 ${folder} → ${images.length} 張（${idx >= 0 ? '取代' : '新增'}）\n`)
  }

  if (totalImgs === 0) {
    console.log(`目前每個資料夾都還沒放圖（${empty} 個空資料夾）。放入照片後再執行一次即可。`)
    return
  }

  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))
  console.log(`✅ 完成。轉檔 ${totalImgs} 張，更新 ${updated} 個商品${added ? `、新增 ${added} 個` : ''}${empty ? `，${empty} 個資料夾尚空` : ''}。`)
  console.log('請重啟 dev server（npm run dev）後檢視 /shop。')
}

main().catch(err => { console.error(err); process.exit(1) })
