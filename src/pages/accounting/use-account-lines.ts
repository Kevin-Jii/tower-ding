import { computed, ref } from 'vue'

import type { StoreAccount } from '../../services/api'
import type { ValueChangeEvent } from '../../shared/ui'

export interface AccountLine {
  product_id: number
  quantity: number
  unit: string
  spec: string
  price?: number | undefined
  amount?: number | undefined
  list_price: number
  product_name: string
  remark: string
  is_custom: boolean
}

/** 商品明细行：增删、自定义内容、数量与标价合计 */
export function useAccountLines() {
  function newLine(): AccountLine {
    return { product_id: 0, quantity: 1, unit: '', spec: '', price: 0, amount: 0, list_price: 0, product_name: '', remark: '', is_custom: false }
  }

  const lines = ref<AccountLine[]>([newLine()])

  const markedAmount = computed(() => {
    return lines.value.reduce((sum, line) => sum + lineMarkedAmount(line), 0)
  })

  function addLine() {
    lines.value.push(newLine())
  }

  function removeLine(i: number) {
    lines.value.splice(i, 1)
  }

  function qtyStr(line: AccountLine) {
    const n = Number(line.quantity || 1)
    if (!Number.isFinite(n)) return '1'
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '')
  }

  function setLineMode(i: number, isCustom: boolean) {
    const line = lines.value[i]
    if (!line) return
    line.is_custom = Boolean(isCustom)
    line.product_id = 0
    line.product_name = ''
    line.unit = ''
    line.spec = ''
    line.price = 0
    line.amount = 0
    line.list_price = 0
    line.remark = ''
  }

  function onCustomNameInput(i: number, e: ValueChangeEvent) {
    const line = lines.value[i]
    if (!line) return
    line.product_name = String(e?.detail?.value || '')
  }

  function onCustomUnitInput(i: number, e: ValueChangeEvent) {
    const line = lines.value[i]
    if (!line) return
    line.unit = String(e?.detail?.value || '')
    line.spec = line.unit
  }

  function onCustomPriceInput(i: number, e: ValueChangeEvent) {
    const line = lines.value[i]
    if (!line) return
    const n = Number(String(e?.detail?.value || '').replace(/[^\d.]/g, ''))
    line.price = Number.isFinite(n) && n >= 0 ? n : 0
  }

  function onLineRemarkInput(i: number, e: ValueChangeEvent) {
    const line = lines.value[i]
    if (!line) return
    line.remark = String(e?.detail?.value || '')
  }

  function incQty(i: number) {
    const line = lines.value[i]
    if (!line) return
    const q = Number(line.quantity || 1)
    line.quantity = Math.round((q + 1) * 100) / 100
  }

  function decQty(i: number) {
    const line = lines.value[i]
    if (!line) return
    const q = Number(line.quantity || 1)
    line.quantity = Math.max(1, Math.round((q - 1) * 100) / 100)
  }

  function accountItemToLine(item: NonNullable<StoreAccount['items']>[number]): AccountLine {
    const productId = Number(item?.product_id || 0)
    const unit = String(item?.unit || item?.spec || '').trim()
    return {
      product_id: productId,
      product_name: String(item?.product_name || '').trim(),
      quantity: Number(item?.quantity || 1),
      unit,
      spec: String(item?.spec || unit).trim(),
      price: Number(item?.price || 0),
      amount: Number(item?.amount || 0),
      list_price: Number(item?.price || 0),
      remark: String(item?.remark || ''),
      is_custom: productId === 0
    }
  }

  function lineMarkedAmount(line: AccountLine) {
    const qty = Number(line?.quantity || 0)
    if (!(qty > 0)) return 0
    if (line?.is_custom) {
      const price = Number(line?.price || 0)
      return price > 0 ? Math.round(qty * price * 100) / 100 : 0
    }
    const price = Number(line?.list_price || 0)
    return price > 0 ? Math.round(qty * price * 100) / 100 : 0
  }

  return {
    newLine,
    lines,
    markedAmount,
    addLine,
    removeLine,
    qtyStr,
    setLineMode,
    onCustomNameInput,
    onCustomUnitInput,
    onCustomPriceInput,
    onLineRemarkInput,
    incQty,
    decQty,
    accountItemToLine,
    lineMarkedAmount
  }
}
