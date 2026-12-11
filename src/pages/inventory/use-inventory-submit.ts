import Taro from '@tarojs/taro'
import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { createInventoryOrder, listDictDataByTypeCode, type DictData } from '../../services/api'
import { toast, toastError, toastSuccess } from '../../shared/feedback'
import type { ValueChangeEvent } from '../../shared/ui'
import type { useAuthStore } from '../../stores/auth'
import type { InventorySelection } from './use-inventory-selection'

export type ReasonOption = { label: string; value: string }

/** 出入库表单的提交簇：原因字典、整单备注、提交弹窗与提交 */
export function useInventorySubmit(deps: {
  auth: ReturnType<typeof useAuthStore>
  type: Ref<number>
  selection: Record<number, InventorySelection>
  selectedCount: ComputedRef<number>
}) {
  const { auth, type, selection, selectedCount } = deps

  const reason = ref('')

  const remark = ref('')

  const reasonOptions = ref<ReasonOption[]>([])

  const reasonDictLoading = ref(false)

  const submitting = ref(false)

  const submitSheetOpen = ref(false)

  const reasonIndex = computed(() => {
    const i = reasonOptions.value.findIndex((o) => o.value === reason.value)
    return i >= 0 ? i : 0
  })

  const reasonLabel = computed(() => reasonOptions.value[reasonIndex.value]?.label || '请选择原因')

  function onRemark(e: ValueChangeEvent) {
    remark.value = String(e?.detail?.value || '')
  }


  function onReasonChange(e: ValueChangeEvent<number>) {
    const idx = Number(e?.detail?.value || 0)
    reason.value = reasonOptions.value[idx]?.value || ''
  }


  function openSubmitSheet() {
    if (!selectedCount.value) {
      toast('请先选择商品')
      return
    }
    submitSheetOpen.value = true
  }


  function closeSubmitSheet() {
    if (submitting.value) return
    submitSheetOpen.value = false
  }


  function mapReasonOptions(rows: DictData[]) {
    return rows
      .map((r) => ({
        label: String(r.label || r.value || '').trim() || String(r.value || ''),
        value: String(r.value || '').trim()
      }))
      .filter((o) => o.value)
  }


  async function loadReasonDict() {
    if (!auth.token) return
    reasonDictLoading.value = true
    try {
      const rows = await listDictDataByTypeCode(auth.token, 'inventory_reason')
      reasonOptions.value = mapReasonOptions(rows)
      const allowed = new Set(reasonOptions.value.map((o) => o.value))
      if (!reason.value || !allowed.has(reason.value)) {
        const def = rows.find((r) => r.is_default)
        reason.value = String(def?.value || rows[0]?.value || '').trim()
      }
    } catch (err) {
      reasonOptions.value = []
      toastError(err, '加载原因字典失败')
    } finally {
      reasonDictLoading.value = false
    }
  }


  async function submit() {
    if (!auth.token) return
    const r = reason.value.trim()
    if (!r) {
      toast('请选择原因')
      return
    }
    // 出库单必须填写出库原因（整单备注）；入库单选原因即可，备注选填
    if (type.value === 2 && !remark.value.trim()) {
      toast('请填写出库原因')
      return
    }
    const items = Object.entries(selection)
      .map(([pid, v]) => ({
        product_id: Number(pid),
        quantity: v.quantity,
        unit: String(v.unit || '').trim() || '件',
        remark: undefined
      }))
      .filter((it) => it.product_id > 0 && it.quantity > 0 && Boolean(it.unit))
    if (!items.length) {
      toast('请至少选择一种商品')
      return
    }
    submitting.value = true
    try {
      const order = await createInventoryOrder(auth.token, {
        type: type.value,
        reason: r,
        remark: remark.value.trim(),
        items
      })
      toastSuccess('已提交')
      setTimeout(() => {
        Taro.redirectTo({ url: `/pages/inventory/order-detail?id=${order.id}` })
      }, 400)
    } catch (err) {
      toastError(err, '提交失败')
    } finally {
      submitting.value = false
    }
  }

  return {
    reason,
    remark,
    reasonOptions,
    reasonDictLoading,
    submitting,
    submitSheetOpen,
    reasonIndex,
    reasonLabel,
    onRemark,
    onReasonChange,
    openSubmitSheet,
    closeSubmitSheet,
    loadReasonDict,
    submit
  }
}
