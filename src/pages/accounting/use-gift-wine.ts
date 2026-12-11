import { computed, ref, type Ref } from 'vue'

import { moneyInputValue } from '../../shared/format'
import type { ValueChangeEvent } from '../../shared/ui'
import type { UnitOption } from './use-product-picker'

/** 赠酒：开关、商品/规格/数量与成本汇总 */
export function useGiftWine(deps: { unitOptionsMap: Ref<Record<number, UnitOption[]>> }) {
  const { unitOptionsMap } = deps

  const giftWineEnabled = ref(false)

  const giftWineProductPath = ref<Array<string | number>>([])

  const giftWineProductId = ref(0)

  const giftWineProductName = ref('')

  const giftWineUnit = ref('')

  const giftWineQuantity = ref('1')

  const giftWineUnitOptions = computed(() => {
    const pid = Number(giftWineProductId.value || 0)
    if (!pid) return []
    return unitOptionsMap.value[pid] || []
  })

  const selectedGiftWineUnit = computed(() => {
    return giftWineUnitOptions.value.find((u) => u.value === giftWineUnit.value) || giftWineUnitOptions.value[0] || null
  })

  const giftWineCostAmount = computed(() => {
    if (!giftWineEnabled.value) return 0
    const qty = Number(giftWineQuantity.value || 0)
    const cost = Number(selectedGiftWineUnit.value?.cost_price || 0)
    return qty > 0 && cost > 0 ? Math.round(qty * cost * 100) / 100 : 0
  })

  const giftWineSummary = computed(() => {
    if (!giftWineProductId.value) return '请选择赠酒商品'
    const qty = Number(giftWineQuantity.value || 0)
    const q = Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/\.?0+$/, '')
    return `${giftWineProductName.value || '赠酒商品'} ${q || 0}${giftWineUnit.value || ''}`
  })

  function setGiftWineUnit(unit: string) {
    giftWineUnit.value = String(unit || '').trim()
  }

  function onGiftWineSwitch(e: ValueChangeEvent<boolean>) {
    giftWineEnabled.value = Boolean(e?.detail?.value)
    if (giftWineEnabled.value) {
      if (!giftWineQuantity.value) giftWineQuantity.value = '1'
      return
    }
    giftWineProductPath.value = []
    giftWineProductId.value = 0
    giftWineProductName.value = ''
    giftWineUnit.value = ''
    giftWineQuantity.value = '1'
  }

  function onGiftWineQuantityInput(e: ValueChangeEvent) {
    giftWineQuantity.value = moneyInputValue(e)
  }

  function incGiftWineQty() {
    const q = Number(giftWineQuantity.value || 1)
    giftWineQuantity.value = String(Math.round((q + 1) * 100) / 100)
  }

  function decGiftWineQty() {
    const q = Number(giftWineQuantity.value || 1)
    giftWineQuantity.value = String(Math.max(1, Math.round((q - 1) * 100) / 100))
  }

  return {
    giftWineEnabled,
    giftWineProductPath,
    giftWineProductId,
    giftWineProductName,
    giftWineUnit,
    giftWineQuantity,
    giftWineUnitOptions,
    selectedGiftWineUnit,
    giftWineCostAmount,
    giftWineSummary,
    setGiftWineUnit,
    onGiftWineSwitch,
    onGiftWineQuantityInput,
    incGiftWineQty,
    decGiftWineQty
  }
}
