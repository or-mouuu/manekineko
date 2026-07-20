# 商品主圖 AI 背景改造 — 執行說明

把純黑背景的商品主圖，交給 Gemini 影像模型（Nano Banana 系列），保留商品本體、
換成有色美術紙背景 + 柔和窗光 + 自然接觸陰影。本階段每個商品只做 **1 張主圖（約 34 張）**。

腳本：`scripts/style-backgrounds.mjs`（`npm run style-images`）

有兩種執行路徑，擇一即可：
- **路徑一（推薦，交給 Gemini / Antigravity 生成）**：`--handoff` 產生交接檔 → Gemini 生成圖 → `--ingest` 回收。見下方「零、交給 Gemini」。
- **路徑二（自己有 API 金鑰、一鍵跑完）**：見「二、執行」。

---

## 零、交給 Gemini 生成（推薦）

1. 產生交接檔（已內含每個商品分配好的底色與完整提示詞）：
   ```
   npm run style-images -- --handoff
   ```
   會在 `styled-input/` 產生：
   - `GEMINI_HANDOFF.md` — 交給 Gemini 的說明
   - `tasks.json` — 逐項任務（來源圖、底色、prompt、輸出檔名）
   > 想要最佳畫質：先掛上 Transcend 外接碟再跑 `--handoff`（`sourceDrive` 才會有值）。

2. 把 `styled-input/GEMINI_HANDOFF.md` 交給 Gemini。
   - 若用 **Antigravity**（能讀寫專案檔案）：直接讓 agent 照著做，讀 `tasks.json`、把每張 PNG 存到 `styled-input/<商品資料夾>.png`。
   - 若用 **Gemini 網頁版**：依 `tasks.json` 逐項上傳 `sourceLocal` 的圖 + 貼上該筆 `prompt`，把生成結果下載命名為對應 `output` 檔名，放進 `styled-input/`。

3. 圖都生成好、放進 `styled-input/` 後，回來執行：
   ```
   npm run style-images -- --ingest
   ```
   程式自動產生 3 尺寸 × 2 格式，並把新圖設為每個商品主圖（原黑底圖保留、可逆）。

4. `npm run dev` 檢視 http://localhost:3000/shop 。

> 檔名務必等於 `output`（例：`styled-input/七福神小偷貓_小.png`），`--ingest` 才對得上商品。

---

## 一、準備

1. **取得 Gemini API 金鑰**
   - 到 [Google AI Studio](https://aistudio.google.com/apikey) 建立 API key（Google AI Pro 帳號可用）。
   - 在專案根目錄的 `.env.local` 加一行：
     ```
     GEMINI_API_KEY=你的金鑰
     ```

2. **確認影像模型名稱**（重要）
   - 影像模型迭代很快。到 AI Studio 看目前可用的 image 模型（例如 `gemini-2.5-flash-image`，
     或更新的 Nano Banana / 後續世代）。
   - 預設是 `gemini-2.5-flash-image`。若名稱不同，在 `.env.local` 加：
     ```
     GEMINI_IMAGE_MODEL=實際的模型名稱
     ```

3. **（畫質最佳）掛上 Transcend 外接碟**
   - 有掛載 → 讀原始 JPG（畫質最好）。
   - 沒掛載 → 自動退用本地 1800px 檔（畫質略降，仍可用）。

4. **安裝相依**（若還沒跑過）
   ```
   npm install
   ```

---

## 二、執行

先確定已經有 `public/images/products/manifest.json`（沒有的話先 `npm run convert-images`）。

```bash
# 先試跑 3~4 個不同材質，確認質感 OK 再全跑
npm run style-images -- --only 七福神小偷貓_小,suntory無尾熊玻璃杯,香蘭社豆皿,純白貓_大左

# 滿意後，全部 34 個商品主圖
npm run style-images

# 只想看配色分配、不呼叫 API（不花額度）
npm run style-images -- --dry
```

跑完後：
```bash
npm run dev
```
開 http://localhost:3000/shop 檢視。

> 也可以在 **Antigravity** 開啟本專案，讓 agent 依本說明執行同一支腳本。

---

## 三、運作方式（給好奇的你）

- 每個商品取 manifest 裡的 **第一張圖**（= 前端顯示的主圖）。
- 用程式自動偵測商品主色，配一個**互補的日式底色**（暖色物件配冷底、冷/深色物件配暖底）。
- 送 Gemini：保留商品、換紙背景、重打光。
- 取回後產生 `styled-*` 的 3 尺寸 × 2 格式衍生檔，**prepend 成主圖**。
- **原本的黑底圖都保留在後面**，完全可逆。

`lib/images.ts` 與 manifest 格式都不用改。

---

## 四、配色

依商品色調自動分配下列色盤。想指定某商品用特定底色，編輯
`scripts/style-backgrounds.mjs` 最上方的 `COLOR_OVERRIDES`：

```js
const COLOR_OVERRIDES = {
  '七福神小偷貓_小': '藍鼠',
  'suntory無尾熊玻璃杯': '砂色',
}
```

| 色名 | 羅馬字 | 色溫 | 說明 |
|------|--------|------|------|
| 生成 | kinari | 暖 | 溫潤生成米白 |
| 砂色 | suna | 暖 | 沉靜砂棕米色 |
| 灰桜 | haizakura | 暖 | 極淡灰調櫻粉 |
| 枯茶 | kareicha | 暖 | 枯葉柔和茶棕 |
| 利休鼠 | rikyunezu | 冷 | 帶綠利休灰 |
| 錆浅葱 | sabiasagi | 冷 | 低調錆青綠 |
| 藍鼠 | ainezu | 冷 | 沉靜藍灰 |
| 深川鼠 | fukagawa | 冷 | 清淡青灰 |
| 抹茶鼠 | matcha | 中性 | 低彩度抹茶綠灰 |
| 墨 | sumi | 中性 | 溫黑墨色（適合極淺物件） |

---

## 五、重跑 / 注意事項

- 想重跑某個商品：先手動刪掉該 folder 裡的 `styled-*` 檔，並把 `manifest.json` 中該 folder
  `images` 陣列的**第一項（`"original": "__styled__"`）刪掉**，再 `npm run style-images -- --only <folder>`。
- ⚠ **若日後重跑 `npm run convert-images`**，manifest 會被重建、styled 主圖設定會消失，
  需要再跑一次 `npm run style-images`。
- 免費層有速率限制，腳本已內建每次呼叫間隔（4 秒）與失敗重試。
- 成本很低（34 張約 US$1~2 量級，依當前定價）。

---

## 六、已知限制

- AI 重打光非物理完美：原圖是硬正光，改側窗光時個別高光可能略有違和。
- **黑釉、玻璃、強反光**類最難，可能需逐張重試或在 `buildPrompt()` 微調描述。
- 本階段商品**詳情頁** gallery = 新主圖 + 其餘舊黑底圖（過渡混搭）。滿意後可再擴大處理全部照片。
