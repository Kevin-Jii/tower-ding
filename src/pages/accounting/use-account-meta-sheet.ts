import { ref } from 'vue'
import Taro from '@tarojs/taro'
import { updateStoreAccount, type StoreAccount } from '../../services/api'
import type { useAuthStore } from '../../stores/auth'
import { moneyInputValue } from '../../shared/format'
import { toast, toastError, toastSuccess } from '../../shared/feedback'
import type { ValueChangeEvent } from '../../shared/ui'

export function useAccountMetaSheet(deps: {
  auth: ReturnType<typeof useAuthStore>
  refresh: (reset?: boolean) => Promise<void>
  guardEditable: (item: StoreAccount) => boolean
  canOpenMetaSheet: (item: StoreAccount) => boolean
  hasConsumables: (item: StoreAccount) => boolean
  paymentStatusValue: (item: StoreAccount) => number
}) {
  const { auth, refresh, guardEditable, canOpenMetaSheet, hasConsumables, paymentStatusValue } = deps

  const metaSheetOpen = ref(false)

  const editingAccount = ref<StoreAccount | null>(null)

  const paymentStatus = ref(1)

  const editIsErrandOrder = ref(0)

  const editErrandFee = ref('')

  const editIsRounding = ref(0)

  const editRoundingAmount = ref('')

  const savingMeta = ref(false)

  function openMetaSheet(item: StoreAccount) {
    if (!guardEditable(item)) return
    if (!canOpenMetaSheet(item)) {
      toast(hasConsumables(item) ? '已绑定耗材，不能修改' : '该记录已超过支付状态可修改时间')
      return
    }
    editingAccount.value = item
    paymentStatus.value = paymentStatusValue(item)
    editIsErrandOrder.value = Number(item.is_errand_order || 0) === 1 ? 1 : 0
    editErrandFee.value = String(item.errand_fee ?? '')
    editIsRounding.value = Number(item.round_amount || 0) > 0 ? 1 : 0
    editRoundingAmount.value = String(item.round_amount ?? '')
    metaSheetOpen.value = true
  }

  function closeMetaSheet() {
    if (savingMeta.value) return
    metaSheetOpen.value = false
  }

  function goEditAccountProducts(item?: StoreAccount) {
    const target = item || editingAccount.value
    if (target && !guardEditable(target)) return
    const id = Number(target?.id || 0)
    if (!id) return
    metaSheetOpen.value = false
    Taro.navigateTo({ url: `/pages/accounting/create?mode=edit&id=${id}` })
  }

  async function saveAccountMeta() {
    if (!auth.token || !editingAccount.value?.id || savingMeta.value) return
    if (!guardEditable(editingAccount.value)) {
      metaSheetOpen.value = false
      return
    }
    savingMeta.value = true
    try {
      await updateStoreAccount(auth.token, editingAccount.value.id, {
        payment_status: paymentStatus.value,
        is_errand_order: editIsErrandOrder.value,
        errand_fee: editIsErrandOrder.value === 1 ? Number(editErrandFee.value || 0) : 0,
        round_amount: editIsRounding.value === 1 ? Number(editRoundingAmount.value || 0) : 0
      })
      toastSuccess('已保存')
      metaSheetOpen.value = false
      await refresh()
    } catch (err) {
      toastError(err, '保存失败')
    } finally {
      savingMeta.value = false
    }
  }

  function onEditErrandFeeInput(e: ValueChangeEvent) {
    editErrandFee.value = moneyInputValue(e)
  }

  function onEditRoundingAmountInput(e: ValueChangeEvent) {
    editRoundingAmount.value = moneyInputValue(e)
  }

  function onPaymentStatusSwitch(e: ValueChangeEvent<boolean>) {
    paymentStatus.value = e?.detail?.value ? 1 : 2
  }

  function onErrandSwitch(e: ValueChangeEvent<boolean>) {
    editIsErrandOrder.value = e?.detail?.value ? 1 : 0
    if (editIsErrandOrder.value === 0) editErrandFee.value = ''
  }

  function onRoundingSwitch(e: ValueChangeEvent<boolean>) {
    editIsRounding.value = e?.detail?.value ? 1 : 0
    if (editIsRounding.value === 0) editRoundingAmount.value = ''
  }

  return {
    metaSheetOpen,
    editingAccount,
    paymentStatus,
    editIsErrandOrder,
    editErrandFee,
    editIsRounding,
    editRoundingAmount,
    savingMeta,
    openMetaSheet,
    closeMetaSheet,
    goEditAccountProducts,
    saveAccountMeta,
    onEditErrandFeeInput,
    onEditRoundingAmountInput,
    onPaymentStatusSwitch,
    onErrandSwitch,
    onRoundingSwitch
  }
}
