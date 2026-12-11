import { computed, ref } from 'vue'
import { listStoreAccounts, type StoreAccount } from '../../services/api'
import { toastError } from '../../shared/feedback'
import { formatDate, formatMoney } from '../../shared/format'
import type { ValueChangeEvent } from '../../shared/ui'
import type { useAuthStore } from '../../stores/auth'

export function useLossAccounts(deps: { auth: ReturnType<typeof useAuthStore> }) {
  const { auth } = deps

  const accounts = ref<StoreAccount[]>([])

  const accountKeyword = ref('')

  const selectedAccountID = ref(0)

  const accountOptions = computed(() =>
    accounts.value.map((item) => ({
      label: accountLabel(item),
      value: Number(item.id || 0)
    }))
  )

  const accountIndex = computed(() => {
    const idx = accountOptions.value.findIndex((item) => item.value === selectedAccountID.value)
    return idx >= 0 ? idx : 0
  })

  const selectedAccount = computed(() => accounts.value.find((item) => Number(item.id || 0) === selectedAccountID.value) || null)

  const selectedAccountLabel = computed(() => selectedAccount.value ? accountLabel(selectedAccount.value) : '')

  function onAccountKeywordInput(e: ValueChangeEvent) {
    accountKeyword.value = String(e?.detail?.value || '')
  }



  function onAccountChange(e: ValueChangeEvent<number>) {
    const idx = Number(e?.detail?.value || 0)
    selectedAccountID.value = accountOptions.value[idx]?.value || 0
  }

  function accountLabel(item: StoreAccount) {
    const no = String(item.account_no || item.order_no || `记账 #${item.id}`).trim()
    const member = accountMemberLabel(item)
    const amount = formatMoney(item.gross_total_amount ?? item.total_amount ?? item.income_amount ?? item.amount)
    const date = formatDate(item.account_date || item.created_at)
    return `${no} · ${member} · ¥${amount} · ${date}`
  }



  function accountMemberLabel(item: StoreAccount) {
    const memberName = String(item.member?.name || '').trim()
    const memberPhone = String(item.member?.phone || '').trim()
    if (memberName && memberPhone) return `${memberName}/${memberPhone}`
    return memberName || memberPhone || '散客'
  }

  async function loadAccounts(keyword = '') {
    if (!auth.token) return
    try {
      const kw = String(keyword || '').trim()
      const baseParams: Parameters<typeof listStoreAccounts>[1] = {
        store_id: auth.storeId || undefined,
        page: 1,
        page_size: 50
      }
      let rows: StoreAccount[]
      if (kw) {
        rows = await listStoreAccounts(auth.token, { ...baseParams, order_no: kw })
        if (!rows.length) {
          rows = await listStoreAccounts(auth.token, { ...baseParams, member_keyword: kw })
        }
      } else {
        rows = await listStoreAccounts(auth.token, baseParams)
      }
      accounts.value = rows
      if (selectedAccountID.value && !rows.some((item) => Number(item.id || 0) === selectedAccountID.value)) {
        selectedAccountID.value = 0
      }
    } catch (err) {
      accounts.value = []
      selectedAccountID.value = 0
      toastError(err, '加载记账订单失败')
    }
  }

  function searchAccounts() {
    void loadAccounts(accountKeyword.value)
  }

  return {
    accounts,
    accountKeyword,
    selectedAccountID,
    accountOptions,
    accountIndex,
    selectedAccount,
    selectedAccountLabel,
    onAccountKeywordInput,
    onAccountChange,
    loadAccounts,
    searchAccounts
  }
}
