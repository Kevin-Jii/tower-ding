import { ref } from 'vue'
import Taro from '@tarojs/taro'
import { updateStoreAccount, type StoreAccount } from '../../services/api'
import type { useAuthStore } from '../../stores/auth'
import { moneyInputValue } from '../../shared/format'

export function useAccountMetaSheet(deps: {
  auth: ReturnType<typeof useAuthStore>
  refresh: (reset?: boolean) => Promise<void>
  isReadOnlyAccount: (item?: StoreAccount | null) => boolean
  isCanceledAccount: (item?: StoreAccount | null) => boolean
  canOpenMetaSheet: (item: StoreAccount) => boolean
  hasConsumables: (item: StoreAccount) => boolean
  paymentStatusValue: (item: StoreAccount) => number
}) {
  const { auth, refresh, isReadOnlyAccount, isCanceledAccount, canOpenMetaSheet, hasConsumables, paymentStatusValue } = deps

  const metaSheetOpen = ref(false)

  const editingAccount = ref<StoreAccount | null>(null)

  const paymentStatus = ref(1)

  const editIsErrandOrder = ref(0)

  const editErrandFee = ref('')

  const editIsRounding = ref(0)

  const editRoundingAmount = ref('')

  const savingMeta = ref(false)

  function openMetaSheet(item: StoreAccount) {
    if (isReadOnlyAccount(item)) {
      Taro.showToast({ title: 'B2B账单仅供查看', icon: 'none' })
      return
    }
    if (isCanceledAccount(item)) {
      Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
      return
    }
    if (!canOpenMetaSheet(item)) {
      Taro.showToast({ title: hasConsumables(item) ? '已绑定耗材，不能修改' : '该记录已超过支付状态可修改时间', icon: 'none' })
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
    if (isReadOnlyAccount(target)) {
      Taro.showToast({ title: 'B2B账单仅供查看', icon: 'none' })
      return
    }
    if (isCanceledAccount(target)) {
      Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
      return
    }
    const id = Number(target?.id || 0)
    if (!id) return
    metaSheetOpen.value = false
    Taro.navigateTo({ url: `/pages/accounting/create?mode=edit&id=${id}` })
  }

  async function saveAccountMeta() {
    if (!auth.token || !editingAccount.value?.id || savingMeta.value) return
    if (isReadOnlyAccount(editingAccount.value)) {
      Taro.showToast({ title: 'B2B账单仅供查看', icon: 'none' })
      metaSheetOpen.value = false
      return
    }
    if (isCanceledAccount(editingAccount.value)) {
      Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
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
      Taro.showToast({ title: '已保存', icon: 'success' })
      metaSheetOpen.value = false
      await refresh()
    } catch (err: any) {
      Taro.showToast({ title: err?.message || '保存失败', icon: 'none' })
    } finally {
      savingMeta.value = false
    }
  }

  function onEditErrandFeeInput(e: any) {
    editErrandFee.value = moneyInputValue(e)
  }

  function onEditRoundingAmountInput(e: any) {
    editRoundingAmount.value = moneyInputValue(e)
  }

  function onPaymentStatusSwitch(e: any) {
    paymentStatus.value = e?.detail?.value ? 1 : 2
  }

  function onErrandSwitch(e: any) {
    editIsErrandOrder.value = e?.detail?.value ? 1 : 0
    if (editIsErrandOrder.value === 0) editErrandFee.value = ''
  }

  function onRoundingSwitch(e: any) {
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
