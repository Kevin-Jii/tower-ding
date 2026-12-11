import { computed, ref, type Ref } from 'vue'

import {
  listAllInventories,
  listAllStoreSupplierProducts,
  listProductUnitSpecs,
  type InventoryWithProduct,
  type ProductUnitSpec,
  type SupplierProduct
} from '../../services/api'
import { toast, toastError } from '../../shared/feedback'
import { getSupplierProductId } from '../../shared/product'
import type { useAuthStore } from '../../stores/auth'
import type { AccountLine } from './use-account-lines'

type AuthStore = ReturnType<typeof useAuthStore>

/** 选品行：供应商商品与库存合并后的统一形状（category_sort/sale_price 为后端扩展字段） */
export type ProductLike = SupplierProduct & {
  category_sort?: number | null
  sale_price?: number
  list_price?: number
  quantity?: number
}

export type CategorySource = {
  category_id: number
  category_name: string
  category_sort: number | null
}

export type UnitOption = {
  label: string
  value: string
  spec: string
  cost_price: number
  sale_price: number
}

type ProductPickerDeps = {
  auth: AuthStore
  lines: Ref<AccountLine[]>
  unitOptionsMap: Ref<Record<number, UnitOption[]>>
  giftWineProductId: Ref<number>
  giftWineProductName: Ref<string>
  giftWineProductPath: Ref<Array<string | number>>
  giftWineUnit: Ref<string>
  giftWineQuantity: Ref<string>
}

/** 商品选品：分类筛选、规格选项加载与选中回填（明细行/赠酒共用） */
export function useProductPicker(deps: ProductPickerDeps) {
  const {
    auth,
    lines,
    unitOptionsMap,
    giftWineProductId,
    giftWineProductName,
    giftWineProductPath,
    giftWineUnit,
    giftWineQuantity
  } = deps

  const pickerOpen = ref(false)

  const pickerLine = ref(0)

  const pickerTarget = ref<'line' | 'gift'>('line')

  const products = ref<ProductLike[]>([])

  const categorySource = ref<CategorySource[]>([])

  const productTab = ref('all')

  const productTabs = computed(() => {
    const seen = new Map<number, { label: string; sort: number | null }>()
    categorySource.value.forEach((p) => {
      const id = Number(p?.category_id || 0)
      const name = String(p?.category_name || '').trim()
      const sort = Number(p?.category_sort)
      if (id > 0 && name && !seen.has(id)) {
        seen.set(id, {
          label: name,
          sort: Number.isFinite(sort) ? sort : null
        })
      }
    })
    const tabs = [{ label: '全部分类', value: 'all' }]
    Array.from(seen.entries())
      .sort(([idA, a], [idB, b]) => compareSort(a.sort, b.sort) || compareNumber(Number(idA), Number(idB)))
      .forEach(([id, item]) => tabs.push({ label: item.label, value: String(id) }))
    return tabs
  })

  const filteredProducts = computed(() => {
    const rows = productTab.value === 'all'
      ? products.value
      : products.value.filter((p) => String(Number(p?.category_id || 0)) === productTab.value)

    return [...rows].sort(compareProductRows)
  })

  function compareNumber(a: number, b: number) {
    return a - b
  }

  function compareSort(a: number | null | undefined, b: number | null | undefined) {
    const left = Number(a)
    const right = Number(b)
    const leftValid = Number.isFinite(left)
    const rightValid = Number.isFinite(right)
    if (!leftValid && !rightValid) return 0
    if (!leftValid) return 1
    if (!rightValid) return -1
    return left - right
  }

  function getProductCategorySort(product?: ProductLike | null): number | null {
    const sort = Number(
      product?.category_sort ??
      product?.category?.sort ??
      product?.product?.category?.sort
    )
    return Number.isFinite(sort) ? sort : null
  }

  function compareProductRows(a: ProductLike, b: ProductLike) {
    const categorySort = compareSort(getProductCategorySort(a), getProductCategorySort(b))
    if (categorySort) return categorySort

    const categoryID = compareNumber(getProductCategoryId(a), getProductCategoryId(b))
    if (categoryID) return categoryID

    const name = getSupplierProductName(a, '').localeCompare(getSupplierProductName(b, ''), 'zh-Hans')
    if (name) return name

    return compareNumber(getSupplierProductId(a), getSupplierProductId(b))
  }

  function getProductCategoryId(product?: ProductLike | null) {
    return Number(product?.category_id || product?.category?.id || product?.product?.category_id || product?.product?.category?.id || 0)
  }

  function getProductCategoryName(product?: ProductLike | null) {
    return String(product?.category?.name || product?.category_name || product?.product?.category?.name || product?.product?.category_name || '').trim()
  }

  function getSupplierProductName(product: ProductLike | null | undefined, fallback: string) {
    return String(product?.product_name || product?.name || product?.product?.product_name || product?.product?.name || fallback || '').trim()
  }

  function getSupplierProductUnit(product: ProductLike | null | undefined, fallback: string) {
    return String(product?.unit || product?.product?.unit || fallback || '').trim()
  }

  function getSupplierProductPrice(product?: ProductLike | null) {
    const n = Number(product?.sale_price || product?.price || product?.bottle_price || product?.product?.sale_price || product?.product?.price || 0)
    return Number.isFinite(n) && n > 0 ? n : 0
  }

  function productPathOf(product: ProductLike) {
    const categoryId = getProductCategoryId(product)
    const productId = Number(product?.product_id || product?.id || 0)
    return categoryId > 0 ? [categoryId, productId] : [productId]
  }

  function setLineUnit(i: number, unit: string, spec: string) {
    const line = lines.value[i]
    if (!line) return
    line.unit = unit
    line.spec = spec
    const opt = lineUnitOptions(line).find((o) => o.value === unit)
    line.list_price = Number(opt?.sale_price || 0)
  }

  function lineUnitOptions(line: AccountLine): UnitOption[] {
    const pid = Number(line?.product_id || 0)
    if (!pid) return []
    return unitOptionsMap.value[pid] || []
  }

  function buildUnitOptions(specs: ProductUnitSpec[]): UnitOption[] {
    const enabled = specs
      .filter((s) => s?.is_enabled !== false && s?.is_saleable === true)
      .map((s) => {
        const label = String(s?.unit_name || s?.unit_code || '').trim()
        const factor = Number(s?.factor_to_base || 1)
        return {
          label,
          value: label,
          spec: label,
          factor,
          cost_price: Number(s?.cost_price || 0),
          sale_price: Number(s?.sale_price || 0)
        }
      })
      .filter((o) => o.value)

    const dedup: UnitOption[] = []
    const seen = new Set<string>()
    enabled
      .sort((a, b) => a.factor - b.factor)
      .forEach((o) => {
        if (seen.has(o.value)) return
        seen.add(o.value)
        dedup.push({ label: o.label, value: o.value, spec: o.spec, cost_price: o.cost_price, sale_price: o.sale_price })
      })
    return dedup
  }

  function applyProductUnitOptions(productId: number, opts: UnitOption[]) {
    unitOptionsMap.value[productId] = opts
    for (const line of lines.value) {
      if (Number(line?.product_id || 0) !== productId) continue
      if (!opts.length) {
        line.unit = ''
        line.spec = ''
        line.list_price = 0
        continue
      }
      const current = opts.find((o) => o.value === line.unit)
      const selected = current || opts[0]
      if (!selected) continue
      line.unit = selected.value
      line.spec = selected.spec
      line.list_price = Number(selected?.sale_price || 0)
    }
    if (Number(giftWineProductId.value || 0) !== productId) return
    const currentGiftUnit = opts.find((o) => o.value === giftWineUnit.value)
    giftWineUnit.value = currentGiftUnit?.value || opts[0]?.value || ''
  }

  async function loadUnitOptionsForProduct(productId: number) {
    if (!auth.token || !productId) return
    try {
      const specs = await listProductUnitSpecs(auth.token, productId)
      const opts = buildUnitOptions(specs)
      applyProductUnitOptions(productId, opts)
    } catch {
      applyProductUnitOptions(productId, [])
      toast('商品规格加载失败，请重新选择商品')
    }
  }

  function openPicker(lineIdx: number) {
    pickerTarget.value = 'line'
    pickerLine.value = lineIdx
    productTab.value = 'all'
    pickerOpen.value = true
    void loadProducts()
  }

  function openGiftWinePicker() {
    pickerTarget.value = 'gift'
    productTab.value = 'all'
    pickerOpen.value = true
    void loadProducts()
  }

  function closePicker() {
    pickerOpen.value = false
  }

  async function loadProducts() {
    if (!auth.token) return
    try {
      const storeId = auth.storeId || undefined
      const [inventories, supplierProducts] = await Promise.all([
        listAllInventories(auth.token, { store_id: storeId }),
        listAllStoreSupplierProducts(auth.token, { store_id: storeId })
      ])
      const inventoryByProductId = new Map<number, InventoryWithProduct>()
      categorySource.value = supplierProducts.map((p) => ({
        category_id: getProductCategoryId(p),
        category_name: getProductCategoryName(p),
        category_sort: getProductCategorySort(p)
      }))
      inventories.forEach((inv) => {
        const pid = Number(inv?.product_id || 0)
        if (pid > 0) inventoryByProductId.set(pid, inv)
      })
      const rows: ProductLike[] = []
      const supplierProductIds = new Set<number>()
      supplierProducts.forEach((p) => {
        const pid = getSupplierProductId(p)
        if (pid <= 0) return
        supplierProductIds.add(pid)
        const inv = inventoryByProductId.get(pid)
        rows.push({
          id: pid,
          product_id: pid,
          product_name: getSupplierProductName(p, inv?.product_name || `商品 #${pid}`),
          quantity: inv?.quantity ?? 0,
          unit: inv?.unit || getSupplierProductUnit(p, ''),
          list_price: getSupplierProductPrice(p),
          category_id: getProductCategoryId(p),
          category_name: getProductCategoryName(p),
          category_sort: getProductCategorySort(p)
        })
      })
      inventories.forEach((inv) => {
        const pid = Number(inv?.product_id || 0)
        if (pid <= 0 || supplierProductIds.has(pid)) return
        rows.push({
          ...inv,
          category_id: 0,
          category_name: '',
          category_sort: null
        })
      })
      products.value = rows
      if (!productTabs.value.some((tab) => tab.value === productTab.value)) {
        productTab.value = 'all'
      }
    } catch (err) {
      toastError(err, '加载库存商品失败')
    }
  }

  function pickProduct(p: ProductLike) {
    if (pickerTarget.value === 'gift') {
      pickGiftWineProduct(p)
      return
    }
    const i = pickerLine.value
    const row = lines.value[i]
    const pid = Number(p.product_id || 0)
    if (!pid || !row) return
    row.product_id = pid
    row.product_name = p.product_name || `商品 #${pid}`
    row.unit = ''
    row.spec = ''
    row.list_price = Number(p.list_price || 0)
    row.price = undefined
    row.amount = undefined
    void loadUnitOptionsForProduct(pid)
    closePicker()
  }

  function pickGiftWineProduct(p: ProductLike) {
    const pid = Number(p.product_id || 0)
    if (!pid) return
    giftWineProductId.value = pid
    giftWineProductName.value = p.product_name || `商品 #${pid}`
    giftWineProductPath.value = productPathOf(p)
    giftWineUnit.value = ''
    if (!(Number(giftWineQuantity.value || 0) > 0)) giftWineQuantity.value = '1'
    void loadUnitOptionsForProduct(pid)
    closePicker()
  }

  return {
    pickerOpen,
    pickerLine,
    pickerTarget,
    products,
    categorySource,
    productTab,
    productTabs,
    filteredProducts,
    compareNumber,
    compareSort,
    getProductCategorySort,
    compareProductRows,
    getProductCategoryId,
    getProductCategoryName,
    getSupplierProductName,
    getSupplierProductUnit,
    getSupplierProductPrice,
    productPathOf,
    setLineUnit,
    lineUnitOptions,
    buildUnitOptions,
    applyProductUnitOptions,
    loadUnitOptionsForProduct,
    openPicker,
    openGiftWinePicker,
    closePicker,
    loadProducts,
    pickProduct,
    pickGiftWineProduct
  }
}
