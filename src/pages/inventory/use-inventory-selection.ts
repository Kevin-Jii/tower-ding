import { computed, reactive, type Ref } from 'vue'
import { listProductUnitSpecs, type ProductUnitSpec, type SupplierProduct } from '../../services/api'
import type { useAuthStore } from '../../stores/auth'

export type InventorySelection = {
  quantity: number
  unit: string
  unitLabel: string
  unitOptions: Array<{ label: string; value: string; factor?: number }>
}

/**
 * 出入库表单的商品选择簇。
 * 与库存损耗 useLossSelection 形似但不同构：单位 label 为「名称 x系数」、
 * value 优先取 unit_code、按系数排序、加载规格后保留已选单位，故独立维护。
 */
export function useInventorySelection(deps: {
  products: Ref<SupplierProduct[]>
  auth: ReturnType<typeof useAuthStore>
}) {
  const { products, auth } = deps

  /** 已选商品 id -> 数量与单位（步进器维护，最小为 1） */
  const selection = reactive<Record<number, InventorySelection>>({})

  const selectedCount = computed(() => Object.keys(selection).length)

  function isSelected(id: number) {
    return selection[id] != null
  }


  function toggleSelect(id: number) {
    if (selection[id]) {
      delete selection[id]
    } else {
      const p = products.value.find((x) => x.id === id)
      const fallback = String(p?.unit || '').trim() || '件'
      selection[id] = {
        quantity: 1,
        unit: fallback,
        unitLabel: fallback,
        unitOptions: [{ label: fallback, value: fallback }]
      }
      void loadUnitOptionsForProduct(id, fallback)
    }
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
          label: factor > 1 ? `${unitName} x${factor}` : unitName,
          value: unitCode || unitName,
          factor
        }
      })
      .filter((u) => u.value)
      .sort((a, b) => a.factor - b.factor)
  }


  async function loadUnitOptionsForProduct(productId: number, fallbackUnit: string) {
    if (!auth.token || !selection[productId]) return
    try {
      const specs = await listProductUnitSpecs(auth.token, productId)
      const units = mapSpecUnits(specs)
      if (units.length) {
        selection[productId].unitOptions = units
        const exists = units.some((u) => u.value === selection[productId].unit)
        if (!exists) {
          selection[productId].unit = units[0].value
          selection[productId].unitLabel = units[0].label
        } else {
          const selected = units.find((u) => u.value === selection[productId].unit)
          selection[productId].unitLabel = selected?.label || selection[productId].unit
        }
        return
      }
    } catch {
      // ignore and use fallback
    }
    selection[productId].unitOptions = [{ label: fallbackUnit, value: fallbackUnit }]
    selection[productId].unit = fallbackUnit
    selection[productId].unitLabel = fallbackUnit
  }

  return {
    selection,
    selectedCount,
    isSelected,
    toggleSelect,
    incQty,
    decQty,
    selectedUnitLabel,
    selectedUnitOptions,
    selectUnit
  }
}
