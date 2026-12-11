export function formatMoney(value: unknown, digits = 2) {
  const amount = Number(value || 0)
  return Number.isFinite(amount) ? amount.toFixed(digits) : (0).toFixed(digits)
}

export type FormatQuantityOptions = {
  /** 非数字时的兜底文案，默认 '0' */
  fallback?: string
  /** 是否去掉小数尾部的 0，默认 true（1.50 -> '1.5'）；false 时固定两位小数 */
  trimTrailingZeros?: boolean
}

export function formatQuantity(value: unknown, options: FormatQuantityOptions = {}) {
  const { fallback = '0', trimTrailingZeros = true } = options
  const amount = Number(value)
  if (!Number.isFinite(amount)) return fallback
  if (Number.isInteger(amount)) return String(amount)
  const fixed = amount.toFixed(2)
  return trimTrailingZeros ? fixed.replace(/\.?0+$/, '') : fixed
}

/** 固定两位小数、缺失显示 '--' 的数量格式（库存/明细类页面用） */
export function formatQuantityFixed(value: unknown) {
  return formatQuantity(value, { fallback: '--', trimTrailingZeros: false })
}

/** 步进器数量格式：未选/非正数显示 '1'（下单选品类页面用） */
export function formatQuantityOrOne(value: unknown) {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) return '1'
  return formatQuantity(amount)
}

function sliceDateText(value: string | null | undefined, length: number, fallback: string) {
  const text = String(value || '').trim()
  if (!text) return fallback
  return text.slice(0, length).replace('T', ' ')
}

/** 接口日期字符串截取 yyyy-MM-dd，空值显示 fallback */
export function formatDate(value?: string | null, fallback = '-') {
  return sliceDateText(value, 10, fallback)
}

/** 接口日期字符串截取到分钟 yyyy-MM-dd HH:mm，空值显示 fallback */
export function formatDateMinute(value?: string | null, fallback = '-') {
  return sliceDateText(value, 16, fallback)
}

/** 接口日期字符串截取到秒 yyyy-MM-dd HH:mm:ss，空值显示 fallback */
export function formatDateSecond(value?: string | null, fallback = '-') {
  return sliceDateText(value, 19, fallback)
}

export function parseDateTime(value?: string | number | Date | null) {
  if (value === undefined || value === null || value === '') return null

  // WeChat on iOS does not support `yyyy-MM-dd HH:mm:ss`. Convert API local
  // date-time values to the ISO-like form it supports before calling Date.
  const normalized = typeof value === 'string'
    ? value.trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(?=\d{2}:\d{2}(?::\d{2})?)/, '$1T')
    : value
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateTime(value?: string | number | Date | null) {
  const date = parseDateTime(value)
  if (!date) return '-'

  const pad = (part: number) => String(part).padStart(2, '0')
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join('-') + ` ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** 两位补零（时分秒等） */
export function pad2(value: number) {
  return String(value).padStart(2, '0')
}

/** Date 转 yyyy-MM-dd（本地时区） */
export function formatDateValue(date: Date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

type InputEventLike = {
  detail?: {
    value?: string | number
  }
}

/** 金额输入框清洗：只留数字和一个小数点，小数最多两位 */
export function moneyInputValue(event?: InputEventLike | null) {
  const raw = String(event?.detail?.value || '').replace(/[^\d.]/g, '')
  const [head, ...tail] = raw.split('.')
  return tail.length ? `${head}.${tail.join('').slice(0, 2)}` : head
}

/** 营业日：凌晨 5 点前算前一天 */
export function businessDate() {
  const now = new Date()
  if (now.getHours() < 5) now.setDate(now.getDate() - 1)
  now.setHours(0, 0, 0, 0)
  return now
}

/** 营业日 yyyy-MM-dd */
export function businessDateStr() {
  const now = businessDate()
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}
