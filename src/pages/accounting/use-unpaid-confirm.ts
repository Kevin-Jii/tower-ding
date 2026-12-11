import { computed, ref } from 'vue'

import {
  updateB2BSupplyOrderPaymentStatus,
  updateStoreAccount,
  type StoreAccount
} from '../../services/api'

import { useAuthStore } from '../../stores/auth'
import { toast, toastError, toastSuccess } from '../../shared/feedback'
import { accountAmount } from './bill-format'
import { isB2BAccount, isReadOnlyAccount } from './unpaid-groups'

export function useUnpaidConfirm(deps: {
  auth: ReturnType<typeof useAuthStore>
  refresh: () => Promise<void>
}) {
  const { auth, refresh } = deps

  const confirmOpen = ref(false)
  const confirming = ref(false)
  const confirmAccounts = ref<StoreAccount[]>([])
  const activeConfirmMemberName = ref('')

  const confirmAmount = computed(() => confirmAccounts.value.reduce((sum, account) => sum + Number(accountAmount(account) || 0), 0))

  function openConfirm(accounts: StoreAccount[], memberName = '') {
    const available = accounts.filter((account) => (isB2BAccount(account) || !isReadOnlyAccount(account)) && !account.is_canceled)
    if (!available.length) {
      toast('当前账单不可标记为已支付')
      return
    }
    confirmAccounts.value = available
    activeConfirmMemberName.value = memberName
    confirmOpen.value = true
  }

  function closeConfirm() {
    if (!confirming.value) confirmOpen.value = false
  }

  async function confirmPayment() {
    if (!auth.token || confirming.value || !confirmAccounts.value.length) return
    confirming.value = true
    try {
      for (const account of confirmAccounts.value) {
        if (isB2BAccount(account)) {
          await updateB2BSupplyOrderPaymentStatus(auth.token, Number(account.source_id || account.id), {
            payment_status: 3,
            paid_amount: Number(account.total_amount || 0)
          })
        } else {
          await updateStoreAccount(auth.token, account.id, { payment_status: 1 })
        }
      }
      toastSuccess('账单已结清')
      confirmOpen.value = false
      await refresh()
    } catch (err) {
      toastError(err, '修改失败')
    } finally {
      confirming.value = false
    }
  }

  return {
    confirmOpen,
    confirming,
    confirmAccounts,
    activeConfirmMemberName,
    confirmAmount,
    openConfirm,
    closeConfirm,
    confirmPayment
  }
}
