import { computed, reactive, type Ref } from 'vue'
import { listProductUnitSpecs, type ProductUnitSpec, type SupplierProduct } from '../../services/api'
import { formatQuantityOrOne as formatQty } from '../../shared/format'
import type { ValueChangeEvent } from '../../shared/ui'
import type { useAuthStore } from '../../stores/auth'

export type LossSelection = {
  quantity: number
  unit: string
  unitLabel: string
  unitOptions: Array<{ label: string; value: string }>
  remark: string
}

export function useLossSelection(deps: {
  products: Ref<SupplierProduct[]>
  auth: ReturnType<typeof useAuthStore>
}) {
  const { products, auth } = deps

  const selection = reactive<Record<number, LossSelection>>({})

  const selectedCount = computed(() => Object.keys(selection).length)

  function onLineRemarkInput(id: number, e: ValueChangeEvent) {
    if (!selection[id]) return
    selection[id].remark = String(e?.detail?.value || '')
  }

  function isSelected(id: number) {
    return selection[id] != null
  }



  function toggleSelect(id: number) {
    if (selection[id]) {
      delete selection[id]
      return
    }
    const p = products.value.find((x) => x.id === id)
    const fallback = String(p?.unit || '').trim() || '件'
    selection[id] = {
      quantity: 1,
      unit: fallback,
      unitLabel: fallback,
      unitOptions: [{ label: fallback, value: fallback }],
      remark: ''
    }
    void loadUnitOptionsForProduct(id, fallback)
  }



  function incQty(id: number) {
    const row = selection[id]
    if (!row) return
    row.quantity = roundQty(row.quantity + 1)
  }



  function decQty(id: number) {
    const row = selection[id]
    if (!row) return
    if (row.quantity <= 1) {
      delete selection[id]
    } else {
      row.quantity = roundQty(row.quantity - 1)
    }
  }



  function roundQty(n: number) {
    return Math.round(n * 100) / 100
  }



  function selectedUnitLabel(id: number) {
    return selection[id]?.unitLabel || selection[id]?.unit || '件'
  }



  function selectedUnitOptions(id: number) {
    return selection[id]?.unitOptions || []
  }



  function selectUnit(id: number, option: { label?: string; value?: string }) {
    const row = selection[id]
    if (!row) return
    row.unit = String(option?.value || '').trim()
    row.unitLabel = String(option?.label || option?.value || '').trim()
  }



  function mapSpecUnits(specs: ProductUnitSpec[]) {
    return specs
      .filter((s) => s?.is_enabled !== false)
      .map((s) => {
        const unitCode = String(s?.unit_code || '').trim()
        const unitName = String(s?.unit_name || unitCode || '').trim()
        const factor = Number(s?.factor_to_base || 1)
        return {
          label: [unitName, factor > 1 ? `扣${formatQty(factor)}` : '']
            .filter(Boolean)
            .join(' / '),
          value: unitName || unitCode
        }
      })
      .filter((u) => u.value)
  }



  async function loadUnitOptionsForProduct(productId: number, fallbackUnit: string) {
    if (!auth.token || !selection[productId]) return
    try {
      const specs = await listProductUnitSpecs(auth.token, productId)
      const units = mapSpecUnits(specs)
      if (units.length) {
        selection[productId].unitOptions = units
        selection[productId].unit = units[0].value
        selection[productId].unitLabel = units[0].label
        return
      }
    } catch {
      // use fallback
    }
    selection[productId].unitOptions = [{ label: fallbackUnit, value: fallbackUnit }]
    selection[productId].unit = fallbackUnit
    selection[productId].unitLabel = fallbackUnit
  }

  return {
    selection,
    selectedCount,
    onLineRemarkInput,
    isSelected,
    toggleSelect,
    incQty,
    decQty,
    selectedUnitLabel,
    selectedUnitOptions,
    selectUnit
  }
}
