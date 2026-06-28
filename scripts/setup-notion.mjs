/**
 * 招貓堂 — Notion 資料庫自動建立腳本
 *
 * 用法：
 *   NOTION_SECRET=secret_xxx NOTION_PARENT_PAGE_ID=xxx node scripts/setup-notion.mjs
 *
 * 完成後會輸出 DB ID，貼到 .env.local 即可。
 */

import { Client } from '@notionhq/client'

// ── 環境變數 ──────────────────────────────────────────────────────────────────

const NOTION_SECRET = process.env.NOTION_SECRET
const RAW_PARENT_ID = process.env.NOTION_PARENT_PAGE_ID

if (!NOTION_SECRET || !RAW_PARENT_ID) {
  console.error('\n❌ 缺少必要參數\n')
  console.error('用法：')
  console.error('  NOTION_SECRET=secret_xxx NOTION_PARENT_PAGE_ID=xxx node scripts/setup-notion.mjs\n')
  console.error('NOTION_PARENT_PAGE_ID 請從 Notion 頁面 URL 取得，例如：')
  console.error('  URL:  https://www.notion.so/招貓堂後台-1234abcd5678efgh1234abcd5678efgh')
  console.error('  ID:   1234abcd5678efgh1234abcd5678efgh\n')
  process.exit(1)
}

// 支援完整 URL 或純 ID
const PARENT_PAGE_ID = RAW_PARENT_ID.includes('/')
  ? RAW_PARENT_ID.split('/').pop().replace(/\?.*$/, '').replace(/[^a-zA-Z0-9]/g, '').slice(-32)
  : RAW_PARENT_ID.replace(/-/g, '')

const notion = new Client({ auth: NOTION_SECRET })

// ── 商品資料 ──────────────────────────────────────────────────────────────────

const PRODUCTS = [
  { id: '01', name: '七福神小偷貓（小）',      category: '招財貓',    price: 980,  material: '陶瓷',         size: '小型',       description: '七福神系列稀有款，手持打出小槌、身著滑稽裝束，昭和風情滿溢。小型尺寸方便擺放書桌或窗台，招財貓收藏中難得一見的逸品。',                                                imageFolder: '七福神小偷貓_小' },
  { id: '02', name: '七福神魚竿貓（大）',      category: '招財貓',    price: 1580, material: '陶瓷',         size: '大型',       description: '一手高舉魚竿、腹前抱著鯛魚，翠綠頭巾映著慵懶笑容，貴氣十足。鯛魚在日本象徵大吉豐漁，是漁業、餐飲業者的心頭好，亦是藏家眼中的精品。',                              imageFolder: '七福神魚竿貓_大' },
  { id: '03', name: '三河貓（大）',            category: '招財貓',    price: 1280, material: '陶瓷',         size: '大型',       description: '三河地區（愛知縣）是招財貓的重要產地之一，器形渾厚飽滿、彩繪筆觸樸拙有力，保留昭和窯場不加修飾的溫潤手感。每隻皆手工彩繪，細節略有差異，正是老件最迷人之處。',    imageFolder: '三河貓_大' },
  { id: '04', name: '住吉貓（迷你左右）',      category: '招財貓',    price: 680,  material: '陶瓷',         size: '迷你（一對）', description: '成對的住吉系列迷你貓，左手招引人緣與貴人，右手廣納財富與福氣。圓潤身形與沉靜表情散發「安住吉祥」的禪意，玄關或案頭並排擺放最相宜。',                              imageFolder: '住吉貓_迷你左右' },
  { id: '05', name: '土下座貓（大拙）',        category: '招財貓',    price: 1480, material: '陶瓷',         size: '大型（拙款）', description: '以日本最恭謹的跪地敬禮姿態向到來的幸福深深一鞠躬，招財貓家族中的異類。「拙」字款手工描繪，線條率性、笑容藏著無盡謙遜，是最有溫度的招財幽默。',                  imageFolder: '土下座貓_大拙' },
  { id: '06', name: '左手瀨戶貓（大）',        category: '招財貓',    price: 1380, material: '瀨戶燒陶瓷',   size: '大型',       description: '來自日本六大古窯之一瀨戶燒（愛知縣），承繼千年陶瓷脈絡。左手招引人緣、客源與貴人，釉色溫潤、線條古樸有力，是值得一生珍藏的器物。',                                    imageFolder: '左手瀨戶貓_大' },
  { id: '07', name: '座團貓（迷你）',          category: '招財貓',    price: 480,  material: '陶瓷',         size: '迷你',       description: '不舉手、靜靜蜷坐的座團貓，是招財貓中最沉靜的一款。象徵內斂而持久的好運靜候而來，極簡空間中最溫柔的守護者。',                                                          imageFolder: '座團貓_迷你' },
  { id: '08', name: '拜託貓（大拙）',          category: '招財貓',    price: 1380, material: '陶瓷',         size: '大型（拙款）', description: '雙手合十、閉眼虔誠祈願，招財貓家族中最令人忍俊不禁的一款。「拙」字款手繪線條素樸率真，祈求考試、生意或平安健康，都可以交給牠。',                                  imageFolder: '拜託貓_大拙' },
  { id: '09', name: '拜託貓（小）',            category: '招財貓',    price: 680,  material: '陶瓷',         size: '小型',       description: '拜託貓的小型款，雙手合十的虔誠姿態一樣令人動容。小巧身形可放書桌或包包，隨時隨地傳遞心願，送禮自用兩相宜。',                                                          imageFolder: '拜託貓_小' },
  { id: '10', name: '水晶貓（迷你左右）',      category: '招財貓',    price: 580,  material: '水晶玻璃',     size: '迷你（一對）', description: '水晶玻璃工藝製作的迷你招財貓，對光折射出柔和光芒，晶瑩剔透如美玉。左右成對，置於陽光照射之處，為空間帶來靈動氣息。',                                          imageFolder: '水晶貓_迷你左右' },
  { id: '11', name: '瀨戶貓（中左右）',        category: '招財貓',    price: 980,  material: '瀨戶燒陶瓷',   size: '中型（一對）', description: '瀨戶燒的中型左右對貓，財運與人緣一次齊備。介於大貓的存在感與迷你貓的靈巧之間，釉色紮實，是最百搭的擺設尺寸。',                                                  imageFolder: '瀨戶貓_中左右' },
  { id: '12', name: '炸裂貓（小）',            category: '招財貓',    price: 780,  material: '陶瓷',         size: '小型',       description: '名字充滿破格的幽默感，造型打破招財貓常規，以誇張動態表現滿腔「招財爆發力」。收藏界的話題款，凡見過的人無不過目難忘。',                                              imageFolder: '炸裂貓_小' },
  { id: '13', name: '玻璃貓（迷你右）',        category: '招財貓',    price: 480,  material: '玻璃',         size: '迷你',       description: '薄透玻璃製成的迷你右手招財貓，輕得像握一縷光。右手招財，玻璃材質在傳統招財貓形式中注入現代清新氣息。',                                                            imageFolder: '玻璃貓_迷你右' },
  { id: '14', name: '福壽雙子貓（迷你）',      category: '招財貓',    price: 780,  material: '陶瓷',         size: '迷你（一對）', description: '「福」與「壽」兩字的雙子貓成對出售，是婚禮、喬遷、開幕的絕佳賀禮。雙貓相伴象徵圓滿長久，是最有心意的吉祥禮物。',                                              imageFolder: '福壽雙子貓_迷你' },
  { id: '15', name: '純白貓（大左）',          category: '招財貓',    price: 1280, material: '陶瓷',         size: '大型',       description: '一身雪白、不施彩繪的大型左手招財貓。白色在日本傳統中象徵潔淨、純粹與神聖，低調的存在感融入任何空間，是極簡美學愛好者最理想的吉祥物。',                          imageFolder: '純白貓_大左' },
  { id: '16', name: '舉左手純白貓（迷你）',    category: '招財貓',    price: 480,  material: '陶瓷',         size: '迷你',       description: '純白迷你款，高舉左手招引人緣與貴人。素淨的白瓷身形宛如微型雕塑，置於任何角落都能為空間加分，也是最百搭的贈禮選項。',                                              imageFolder: '舉左手純白貓_迷你' },
  { id: '17', name: '舉雙手純白貓（迷你）',    category: '招財貓',    price: 480,  material: '陶瓷',         size: '迷你',       description: '雙手同時高舉的純白迷你貓，財運與人緣全方位招引。純白色調讓這份好意顯得低調而優雅，是極簡派收藏者的心頭好。',                                                    imageFolder: '舉雙手純白貓_迷你' },
  { id: '18', name: '躺姿招手貓（大拙）',      category: '招財貓',    price: 1880, material: '陶瓷',         size: '大型（拙款）', description: '慵懶橫躺、仍不忘高舉一爪招手——臥姿款在招財貓家族中極為罕見，是藏家必爭的逸品。「拙」字款手繪神韻生動，彷彿在說：「就算躺著，福氣也會自動找上門。」', imageFolder: '躺姿招手貓_大拙', stock: '數量有限' },
  { id: '19', name: '躺姿招手貓藍',            category: '招財貓',    price: 1680, material: '陶瓷',         size: '大型',       description: '同款臥姿招財貓的藍色版本，湛藍頸圈配上金色鈴鐺，三花紋路清晰可愛。藍色在日本傳統中象徵水、平靜與長壽，別有一股沉靜的吉祥氣質。',                                  imageFolder: '躺姿招手貓藍' },
  { id: '20', name: '雙手金色貓（大）',        category: '招財貓',    price: 1980, material: '陶瓷（金色釉）', size: '大型',      description: '全身鎏金、氣勢非凡的雙手招財貓大型款，雙手同舉，財運與人緣並進。特別適合商家店面、辦公室或居家財位擺設，鎮店之寶首選。',                                            imageFolder: '雙手金色貓_大' },
  { id: '21', name: '雙手金色貓（迷你）',      category: '招財貓',    price: 680,  material: '陶瓷（金色釉）', size: '迷你',      description: '迷你版金色雙手招財貓，小巧精緻、攜帶方便。小小身形卻有大大的存在感，送禮包裝後格外討喜。',                                                                          imageFolder: '雙手金色貓_迷你' },
  { id: '22', name: '龜甲貓（左右）',          category: '招財貓',    price: 1480, material: '陶瓷',         size: '左右各一',   description: '龜甲紋（六角形）是日本傳統最強的吉祥紋樣之一，象徵長壽、堅固與護身。招財貓與龜甲紋的結合讓祥瑞加倍，是收藏中較為少見的紋樣款式。',                              imageFolder: '龜甲貓左右' },
  { id: '23', name: '勝利狗（大）',            category: '招財貓',    price: 1280, material: '陶瓷',         size: '大型',       description: '原型是著名的「尼波爾（Nipper）」，牠聆聽留聲機的姿態成為 Victor 品牌的標誌。昭和時期大量生產的陶瓷犬像，橘色頸圈與憂鬱眼神，是那個時代特有的溫柔。',              imageFolder: '勝利狗_大' },
  { id: '24', name: '勝利狗（小）',            category: '招財貓',    price: 880,  material: '陶瓷',         size: '小型',       description: '勝利犬的小型款，細膩手繪線條與大型款一脈相承，更適合書桌擺設或與古道具混搭陳列。與招財貓並排，為角落帶來昭和時代的溫暖氣息。',                                    imageFolder: '勝利狗_小' },
  { id: '25', name: '招財貓玻璃收納罐（大）',  category: '古道具・雜貨', price: 680, material: '玻璃',        size: '大型',       description: '玻璃模製成招財貓造型的大型收納罐，附鋁製旋蓋，可存放糖果、茶葉或各式小物。昭和時期日本零食店常見的懷舊款型，如今已成熱門收藏品，可用可賞。',                      imageFolder: '貓和菓子罐_大' },
  { id: '26', name: 'Fire King 旋紋乳白盤',   category: '古道具・雜貨', price: 780, material: '乳白玻璃（Milk Glass）', size: '約 17cm', description: '美國 Fire King 品牌 1950–70 年代的經典旋紋（Swirl）牛奶玻璃淺盤，金線邊緣典雅大方。每一件都承載著半世紀前美式廚房的生活記憶，如今已是全球骨董愛好者的珍藏標的。', imageFolder: 'fireking盤子' },
  { id: '27', name: 'Suntory 無尾熊玻璃杯',   category: '古道具・雜貨', price: 480, material: '玻璃',        size: '約 250ml',   description: '日本 Suntory 昭和時代的促銷贈品玻璃杯，杯身印有可愛無尾熊圖案。這類早期企業贈品如今已成懷舊收藏的珍稀標的，每次使用都像一場小小的時光旅行。',                  imageFolder: 'suntory無尾熊玻璃杯' },
  { id: '28', name: '乳牛水果叉組',            category: '古道具・雜貨', price: 380, material: '不鏽鋼',      size: '一組',       description: '以黑白乳牛為造型的水果叉組，乳牛頭尾巧妙轉化為叉柄兩端的裝飾，生動又實用。餐桌上擺出這組叉子立刻成為話題，日本古道具中趣味設計的最佳代表。',                  imageFolder: '乳牛水果叉' },
  { id: '29', name: '恐龍玻璃杯',              category: '古道具・雜貨', price: 380, material: '玻璃',        size: '杯',         description: '以恐龍為主題裝飾的昭和時期玻璃杯，圖案印製細膩、色彩鮮明。是那個物質剛開始豐饒、設計充滿好奇心年代的縮影，收藏與日常使用皆宜。',                              imageFolder: '恐龍玻璃杯' },
  { id: '30', name: '古董鵝頸檯燈（乳白燈罩）', category: '古道具・雜貨', price: 3200, material: '木質・黃銅・玻璃', size: '約 H35cm', description: '深棕木質底座搭配黃銅彎頸，燈罩為乳白色玻璃百合花造型，點燈後暈散柔和溫暖的光，如置身百年前的書房。昭和初期至中期日本和洋折衷空間的典型器物，如今已難得一見。', imageFolder: '檯燈_乳白', stock: '數量有限' },
  { id: '31', name: '古董鵝頸檯燈（半透明燈罩）', category: '古道具・雜貨', price: 2980, material: '木質・黃銅・半透明玻璃', size: '約 H35cm', description: '同款鵝頸古董檯燈，燈罩改為半透明花瓣玻璃，光線更為通透，點燈後散發夢幻的霧感光暈。深棕木底、黃銅彎頸與霧面玻璃三種材質，完美呈現昭和美學的精髓。', imageFolder: '檯燈_半透明', stock: '數量有限' },
  { id: '32', name: '香蘭社豆皿',              category: '古道具・雜貨', price: 880, material: '有田燒骨瓷',   size: '約 9cm',     description: '日本頂級骨瓷品牌「香蘭社」出品的有田燒豆皿，薄胎白瓷之上精緻彩繪，典雅細膩。可盛醬汁、薬味，也作為首飾或小物的置放盤，一物多用，每次使用都是與一流工藝的邂逅。', imageFolder: '香蘭社豆皿' },
  { id: '33', name: '偶爾設計 水果造型鑰匙圈', category: '古道具・雜貨', price: 280, material: '壓克力',      size: '鑰匙圈',     description: '台灣設計品牌「偶爾（OR Design）」出品的壓克力鑰匙圈，以削皮的蘋果（紅）與橘子（橙）為靈感，幾何手法抽象化水果紋理。鮮明色彩與討喜造型，讓每天摸鑰匙的瞬間都充滿好心情。', imageFolder: '2024偶爾賀卡' },
]

// ── 建立商品資料庫 ────────────────────────────────────────────────────────────

async function createProductsDatabase() {
  const db = await notion.databases.create({
    parent: { type: 'page_id', page_id: PARENT_PAGE_ID },
    title: [{ type: 'text', text: { content: '招貓堂｜商品管理' } }],
    properties: {
      '商品名稱':     { title: {} },
      '商品ID':       { rich_text: {} },
      '分類':         { select: { options: [
        { name: '招財貓',     color: 'orange' },
        { name: '古道具・雜貨', color: 'brown'  },
      ]}},
      '售價（NT$）':  { number: { format: 'number' } },
      '特價（NT$）':  { number: { format: 'number' } },
      '庫存':         { select: { options: [
        { name: '有庫存',   color: 'green'  },
        { name: '數量有限', color: 'yellow' },
        { name: '售完',     color: 'red'    },
      ]}},
      '材質':         { rich_text: {} },
      '尺寸':         { rich_text: {} },
      '商品文案':     { rich_text: {} },
      '圖片資料夾':   { rich_text: {} },
      '上架':         { checkbox: {} },
    },
  })
  return db.id
}

// ── 匯入商品 ──────────────────────────────────────────────────────────────────

async function insertProducts(databaseId) {
  for (const product of PRODUCTS) {
    await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        '商品名稱':   { title:     [{ text: { content: product.name } }] },
        '商品ID':     { rich_text: [{ text: { content: product.id } }] },
        '分類':       { select:    { name: product.category } },
        '售價（NT$）': { number:   product.price },
        '庫存':       { select:    { name: product.stock ?? '有庫存' } },
        '材質':       { rich_text: [{ text: { content: product.material } }] },
        '尺寸':       { rich_text: [{ text: { content: product.size } }] },
        '商品文案':   { rich_text: [{ text: { content: product.description } }] },
        '圖片資料夾': { rich_text: [{ text: { content: product.imageFolder } }] },
        '上架':       { checkbox:  true },
      },
    })
    process.stdout.write(`  ✓ ${product.id} ${product.name}\n`)
    await new Promise(r => setTimeout(r, 340))  // Notion API 限制約 3 req/sec
  }
}

// ── 建立部落格資料庫 ──────────────────────────────────────────────────────────

async function createBlogDatabase() {
  const db = await notion.databases.create({
    parent: { type: 'page_id', page_id: PARENT_PAGE_ID },
    title: [{ type: 'text', text: { content: '招貓堂｜部落格' } }],
    properties: {
      '文章標題': { title: {} },
      'Slug':     { rich_text: {} },   // URL 路徑，例如 maneki-neko-guide
      '分類':     { select: { options: [
        { name: '招財貓文化', color: 'orange' },
        { name: '招財貓收藏', color: 'red'    },
        { name: '古道具',     color: 'brown'  },
        { name: '生活風格',   color: 'green'  },
      ]}},
      '摘要':     { rich_text: {} },
      '發布日期': { date: {} },
      '發布':     { checkbox: {} },
    },
  })
  return db.id
}

// ── 主程序 ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n招貓堂 — Notion 自動建立開始\n')
  console.log(`Parent Page ID: ${PARENT_PAGE_ID}\n`)

  // 先測試連線
  try {
    await notion.users.me()
  } catch {
    console.error('❌ 無法連線 Notion，請確認 NOTION_SECRET 正確，且 Integration 已建立\n')
    process.exit(1)
  }

  // 1. 商品資料庫
  process.stdout.write('📦 建立商品資料庫...')
  let productsDbId
  try {
    productsDbId = await createProductsDatabase()
    console.log(` ✓ (ID: ${productsDbId})\n`)
  } catch (err) {
    console.error('\n❌ 建立商品資料庫失敗')
    console.error('   常見原因：Integration 沒有共享到目標頁面')
    console.error('   請確認頁面右上角「···」→「Add connections」已加入你的 Integration\n')
    console.error(err.message)
    process.exit(1)
  }

  // 2. 匯入 33 件商品
  console.log('📝 匯入商品（共 33 件）...')
  await insertProducts(productsDbId)
  console.log(`\n   ✅ 33 件商品匯入完成\n`)

  // 3. 部落格資料庫
  process.stdout.write('📰 建立部落格資料庫...')
  const blogDbId = await createBlogDatabase()
  console.log(` ✓ (ID: ${blogDbId})\n`)

  // 4. 輸出結果
  const line = '═'.repeat(62)
  console.log(line)
  console.log('✅ 完成！請將以下內容複製貼到 .env.local：\n')
  console.log(`NOTION_SECRET=${NOTION_SECRET}`)
  console.log(`NOTION_PRODUCTS_DB_ID=${productsDbId}`)
  console.log(`NOTION_BLOG_DB_ID=${blogDbId}`)
  console.log(line)
  console.log('\n之後在 Notion 的「招貓堂｜商品管理」資料庫填好定價即可。')
  console.log('部落格在「招貓堂｜部落格」資料庫新增頁面、寫好後勾選「發布」。\n')
}

main().catch(err => {
  console.error('\n❌ 發生未預期錯誤:', err.message)
  process.exit(1)
})
