import { computed, ref } from 'vue'
import Taro from '@tarojs/taro'
import {
  bindStoreAccountConsumables,
  getStoreAccountDetail,
  listStoreAccountConsumableProducts,
  type StoreAccount,
  type StoreAccountConsumableProduct
} from '../../services/api'
import type { useAuthStore } from '../../stores/auth'
import { formatMoney, moneyInputValue } from '../../shared/format'

export function useConsumableSheet(deps: {
  auth: ReturnType<typeof useAuthStore>
  refresh: (reset?: boolean) => Promise<void>
  isReadOnlyAccount: (item?: StoreAccount | null) => boolean
  isCanceledAccount: (item?: StoreAccount | null) => boolean
  hasConsumables: (item: StoreAccount) => boolean
}) {
  const { auth, refresh, isReadOnlyAccount, isCanceledAccount, hasConsumables } = deps

  const consumableSheetOpen = ref(false)

  const consumableSaving = ref(false)

  const consumableTarget = ref<StoreAccount | null>(null)

  const consumableProducts = ref<StoreAccountConsumableProduct[]>([])

  const consumableLines = ref<Array<{ kind: 'product' | 'custom'; consumable_product_id: number; quantity: string; name: string; amount: string }>>([])

  const consumableProductOptions = computed(() =>
    consumableProducts.value.map((p) => ({ label: `${p.name || `消耗品 #${p.id}`}（¥${formatMoney(p.cost_price)}）`, value: p.id }))
  )

  const consumableProductMap = computed(() => {
    const map = new Map<number, StoreAccountConsumableProduct>()
    consumableProducts.value.forEach((p) => map.set(Number(p.id || 0), p))
    return map
  })

  const consumableBindTotal = computed(() => {
    return consumableLines.value.reduce((sum, line) => {
      if (line.kind === 'custom') return sum + Number(line.amount || 0)
      const p = consumableProductMap.value.get(Number(line.consumable_product_id || 0))
      return sum + Number(p?.cost_price || 0) * Number(line.quantity || 0)
    }, 0)
  })

  async function loadConsumableProducts() {
    if (!auth.token) return
    try {
      consumableProducts.value = await listStoreAccountConsumableProducts(auth.token, {
        store_id: auth.storeId || undefined,
        page: 1,
        page_size: 500,
        showLoading: false
      })
    } catch {
      consumableProducts.value = []
    }
  }

  function makeConsumableLine(kind: 'product' | 'custom' = 'product') {
    return { kind, consumable_product_id: 0, quantity: '1', name: '', amount: '' }
  }

  async function openConsumableSheet(item: StoreAccount) {
    if (isReadOnlyAccount(item)) {
      Taro.showToast({ title: 'B2B账单仅供查看', icon: 'none' })
      return
    }
    if (isCanceledAccount(item)) {
      Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
      return
    }
    if (hasConsumables(item)) {
      Taro.showToast({ title: '已绑定耗材，不能再次绑定', icon: 'none' })
      return
    }
    consumableTarget.value = item
    consumableLines.value = [makeConsumableLine()]
    await loadConsumableProducts()
    try {
      if (auth.token) {
        const full = await getStoreAccountDetail(auth.token, item.id)
        if (isCanceledAccount(full)) {
          Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
          return
        }
        if (full.consumables?.length) {
          consumableLines.value = full.consumables.map((c) => {
            const pid = Number(c.product_id || 0)
            const inCatalog = pid > 0 && consumableProductMap.value.has(pid)
            return {
              kind: inCatalog ? 'product' : 'custom',
              consumable_product_id: inCatalog ? pid : 0,
              quantity: String(c.quantity || 1),
              name: inCatalog ? '' : String(c.product_name || ''),
              amount: inCatalog ? '' : String(c.amount || '')
            }
          })
        }
      }
    } catch {
      // 空白表单仍允许绑定
    }
    consumableSheetOpen.value = true
  }

  function closeConsumableSheet() {
    if (consumableSaving.value) return
    consumableSheetOpen.value = false
  }

  function addConsumableLine() {
    consumableLines.value.push(makeConsumableLine())
  }

  function removeConsumableLine(idx: number) {
    consumableLines.value.splice(idx, 1)
    if (!consumableLines.value.length) consumableLines.value.push(makeConsumableLine())
  }

  function setConsumableKind(idx: number, kind: 'product' | 'custom') {
    consumableLines.value[idx] = makeConsumableLine(kind)
  }

  function consumableProductIndex(line: { consumable_product_id: number }) {
    const i = consumableProductOptions.value.findIndex((o) => o.value === Number(line.consumable_product_id || 0))
    return i >= 0 ? i : 0
  }

  function consumableProductLabel(line: { consumable_product_id: number }) {
    const i = consumableProductIndex(line)
    return consumableProductOptions.value[i]?.label || '请选择消耗品'
  }

  function onConsumableProductChange(idx: number, e: any) {
    const i = Number(e?.detail?.value ?? 0)
    consumableLines.value[idx].consumable_product_id = Number(consumableProductOptions.value[i]?.value || 0)
  }

  function onConsumableQtyInput(idx: number, e: any) {
    consumableLines.value[idx].quantity = moneyInputValue(e)
  }

  function onConsumableNameInput(idx: number, e: any) {
    consumableLines.value[idx].name = String(e?.detail?.value || '')
  }

  function onConsumableAmountInput(idx: number, e: any) {
    consumableLines.value[idx].amount = moneyInputValue(e)
  }

  async function saveConsumables() {
    if (!auth.token || !consumableTarget.value || consumableSaving.value) return
    if (isReadOnlyAccount(consumableTarget.value)) {
      Taro.showToast({ title: 'B2B账单仅供查看', icon: 'none' })
      consumableSheetOpen.value = false
      return
    }
    if (isCanceledAccount(consumableTarget.value)) {
      Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
      consumableSheetOpen.value = false
      return
    }
    const consumables: Array<Record<string, unknown>> = []
    for (const line of consumableLines.value) {
      if (line.kind === 'custom') {
        const name = line.name.trim()
        const amount = Number(line.amount || 0)
        if (!name || !(amount > 0)) {
          Taro.showToast({ title: '请填写自定义消耗品名称和金额', icon: 'none' })
          return
        }
        consumables.push({ product_id: 0, product_name: name, quantity: 1, amount })
        continue
      }
      const productID = Number(line.consumable_product_id || 0)
      const quantity = Number(line.quantity || 0)
      if (productID > 0 && quantity > 0) consumables.push({ consumable_product_id: productID, quantity })
    }
    if (!consumables.length) {
      Taro.showToast({ title: '请至少选择一条消耗品', icon: 'none' })
      return
    }
    consumableSaving.value = true
    try {
      await bindStoreAccountConsumables(auth.token, consumableTarget.value.id, { consumables })
      Taro.showToast({ title: '已保存', icon: 'success' })
      consumableSheetOpen.value = false
      await refresh()
    } catch (err: any) {
      Taro.showToast({ title: err?.message || '保存失败', icon: 'none' })
    } finally {
      consumableSaving.value = false
    }
  }

  return {
    consumableSheetOpen,
    consumableSaving,
    consumableTarget,
    consumableProducts,
    consumableLines,
    consumableProductOptions,
    consumableProductMap,
    consumableBindTotal,
    loadConsumableProducts,
    makeConsumableLine,
    openConsumableSheet,
    closeConsumableSheet,
    addConsumableLine,
    removeConsumableLine,
    setConsumableKind,
    consumableProductIndex,
    consumableProductLabel,
    onConsumableProductChange,
    onConsumableQtyInput,
    onConsumableNameInput,
    onConsumableAmountInput,
    saveConsumables
  }
}
