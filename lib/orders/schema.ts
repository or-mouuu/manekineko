/**
 * Notion 訂單資料庫欄位定義（建庫腳本與程式共用）。
 * 欄位名稱若在 Notion 中改名，程式也要同步修改。
 */
export const ORDER_PROPS = {
  tradeNo:        { name: '訂單編號',     type: 'title' },
  paymentStatus:  { name: '付款狀態',     type: 'select', options: ['待付款', '已付款', '付款失敗'] },
  createdAt:      { name: '建立時間',     type: 'date' },
  itemsText:      { name: '商品明細',     type: 'rich_text' },
  itemsJson:      { name: '商品資料JSON', type: 'rich_text' },
  itemsTotal:     { name: '商品小計',     type: 'number' },
  shippingFee:    { name: '運費',         type: 'number' },
  total:          { name: '訂單總額',     type: 'number' },
  name:           { name: '收件人',       type: 'rich_text' },
  phone:          { name: '手機',         type: 'phone_number' },
  email:          { name: 'Email',        type: 'email' },
  note:           { name: '備註',         type: 'rich_text' },
  shippingMethod: { name: '配送方式',     type: 'select', options: ['7-ELEVEN 取貨', '郵局寄送'] },
  storeName:      { name: '門市名稱',     type: 'rich_text' },
  storeId:        { name: '門市店號',     type: 'rich_text' },
  zip:            { name: '郵遞區號',     type: 'rich_text' },
  address:        { name: '地址',         type: 'rich_text' },
  ecpayTradeNo:   { name: '綠界交易編號', type: 'rich_text' },
  paidAt:         { name: '付款時間',     type: 'date' },
  paymentType:    { name: '付款方式',     type: 'rich_text' },
  paymentNote:    { name: '付款備註',     type: 'rich_text' },
  notifyLine:     { name: 'LINE通知',     type: 'select', options: ['未發送', '已發送', '失敗', '略過'] },
  notifyEmail:    { name: 'Email通知',    type: 'select', options: ['未發送', '已發送', '失敗', '略過'] },
  notifyCustomer: { name: '顧客確認信',   type: 'select', options: ['未發送', '已發送', '失敗', '略過'] },
  notifyError:    { name: '通知錯誤',     type: 'rich_text' },
  shipmentStatus: { name: '出貨狀態',     type: 'select', options: ['未出貨', '已出貨'] },
  trackingNo:     { name: '寄件單號',     type: 'rich_text' },
} as const
