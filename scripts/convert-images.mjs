/**
 * 招貓堂 — 商品圖片批次轉換工具
 *
 * 將外接硬碟的原始大圖 JPG 轉換為 AVIF + WebP，
 * 並輸出 3 種尺寸（大／中／縮圖），存入 public/images/products/
 *
 * 用法：
 *   npm run convert-images
 *
 * 需先安裝依賴：
 *   npm install（sharp 已在 package.json 內）
 */

import sharp from 'sharp'
import { readdir, mkdir, writeFile } from 'fs/promises'
import { join, basename, extname } from 'path'
import { existsSync } from 'fs'

const SOURCE_DIR = '/Volumes/Transcend/manekineko/black'
const OUTPUT_DIR = './public/images/products'

// AVIF quality 72 ≈ JPEG 85，視覺上幾乎無差異，檔案約縮小 70%
const AVIF_OPTS = { quality: 72, effort: 6 }
const WEBP_OPTS = { quality: 80 }

const SIZES = [
  { suffix: 'lg', width: 1800 }, // 商品大圖（全版）
  { suffix: 'md', width: 900  }, // 商品中圖（手機全版 / 電腦列表）
  { suffix: 'sm', width: 450  }, // 縮圖（商品卡片）
]

async function convertFolder(folderName) {
  const inputDir = join(SOURCE_DIR, folderName)
  const outputDir = join(OUTPUT_DIR, folderName)

  if (!existsSync(outputDir)) {
    await mkdir(outputDir, { recursive: true })
  }

  const files = await readdir(inputDir)
  const jpgFiles = files.filter(f => /\.(jpg|jpeg)$/i.test(f))
  const results = []

  for (const file of jpgFiles) {
    const inputPath = join(inputDir, file)
    const stem = basename(file, extname(file))
    const fileResults = { original: file, sizes: {} }

    for (const { suffix, width } of SIZES) {
      const base = `${stem}-${suffix}`
      const img = sharp(inputPath).resize(width, null, {
        withoutEnlargement: true,
        fit: 'inside',
      })

      const avifPath = join(outputDir, `${base}.avif`)
      const webpPath = join(outputDir, `${base}.webp`)

      await img.clone().avif(AVIF_OPTS).toFile(avifPath)
      await img.clone().webp(WEBP_OPTS).toFile(webpPath)

      fileResults.sizes[suffix] = { avif: `${base}.avif`, webp: `${base}.webp` }
    }

    results.push(fileResults)
    process.stdout.write(`  ✓ ${file}\n`)
  }

  return { folder: folderName, images: results }
}

async function main() {
  console.log('招貓堂 — 圖片轉換開始\n')

  if (!existsSync(SOURCE_DIR)) {
    console.error(`找不到來源資料夾：${SOURCE_DIR}`)
    console.error('請確認外接硬碟已連接。')
    process.exit(1)
  }

  const entries = await readdir(SOURCE_DIR, { withFileTypes: true })
  const folders = entries.filter(e => e.isDirectory()).map(e => e.name)

  console.log(`找到 ${folders.length} 個商品資料夾\n`)

  const manifest = []

  for (const folder of folders) {
    console.log(`📁 ${folder}`)
    const result = await convertFolder(folder)
    manifest.push(result)
  }

  // 輸出 manifest.json 供網站讀取圖片清單
  await writeFile(
    './public/images/products/manifest.json',
    JSON.stringify(manifest, null, 2),
  )

  console.log('\n✅ 完成！已輸出至 public/images/products/')
  console.log('   manifest.json 已產生（供網站讀取圖片清單）')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
