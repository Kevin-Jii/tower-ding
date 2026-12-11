import { computed, reactive, ref, type Ref } from 'vue'
import {
  depositMemberWine,
  listProductUnitSpecs,
  withdrawMemberWine,
  type Member,
  type MemberWineStorage,
  type ProductUnitSpec,
  type SupplierProduct
} from '../../services/api'
import type { useAuthStore } from '../../stores/auth'
import { formatQuantity as formatQty } from '../../shared/format'
import { getSupplierProductId } from '../../shared/product'
import { toast, toastError, toastSuccess } from '../../shared/feedback'
import type { ValueChangeEvent } from '../../shared/ui'

export function useWineForm(deps: {
  members: Ref<Member[]>
  products: Ref<SupplierProduct[]>
  auth: ReturnType<typeof useAuthStore>
  loadProducts: () => Promise<void>
  onSubmitted: () => Promise<void>
}) {
  const { members, products, auth, loadProducts, onSubmitted } = deps

  const saving = ref(false)


  const unitOptions = ref<Array<{ label: string; value: string }>>([{ label: '瓶', value: '瓶' }])


  const sheetOpen = ref(false)


  const mode = ref<'deposit' | 'withdraw'>('deposit')


  const selectedStorage = ref<MemberWineStorage | null>(null)


  const form = reactive({
    member_id: 0,
    product_id: 0,
    wine_name: '',
    unit: '瓶',
    quantity: '1',
    remark: ''
  })


  const memberOptions = computed(() => members.value.map((m) => ({ label: `${m.phone || ''}${m.name ? ` / ${m.name}` : ''}`, value: m.id })))


  const productOptions = computed(() =>
    products.value.map((p) => {
      const unit = String(p.unit || p.product?.unit || '').trim()
      return { label: unit ? `${productName(p)}（${unit}）` : productName(p), value: getSupplierProductId(p) }
    })
  )


  const memberIndex = computed(() => {
    const i = memberOptions.value.findIndex((item) => item.value === form.member_id)
    return i >= 0 ? i : 0
  })


  const productIndex = computed(() => {
    const i = productOptions.value.findIndex((item) => item.value === form.product_id)
    return i >= 0 ? i : 0
  })


  const unitIndex = computed(() => {
    const i = unitOptions.value.findIndex((item) => item.value === form.unit)
    return i >= 0 ? i : 0
  })


  const selectedMemberLabel = computed(() => memberOptions.value[memberIndex.value]?.label || '请选择会员')


  const selectedProductLabel = computed(() => productOptions.value[productIndex.value]?.label || '请选择商品')


  const selectedUnitLabel = computed(() => unitOptions.value[unitIndex.value]?.label || '请选择规格')


  function onMemberChange(e: ValueChangeEvent<number>) {
    const idx = Number(e?.detail?.value || 0)
    form.member_id = Number(memberOptions.value[idx]?.value || 0)
  }


  function onProductChange(e: ValueChangeEvent<number>) {
    const idx = Number(e?.detail?.value || 0)
    const productId = Number(productOptions.value[idx]?.value || 0)
    selectProduct(productId)
  }


  function onQtyInput(e: ValueChangeEvent) {
    form.quantity = String(e?.detail?.value || '')
  }


  function onUnitChange(e: ValueChangeEvent<number>) {
    const idx = Number(e?.detail?.value || 0)
    form.unit = String(unitOptions.value[idx]?.value || '')
  }


  function onRemarkInput(e: ValueChangeEvent) {
    form.remark = String(e?.detail?.value || '')
  }


  async function resetForm() {
    form.member_id = memberOptions.value[0]?.value || 0
    form.product_id = 0
    form.wine_name = ''
    form.unit = '瓶'
    form.quantity = '1'
    form.remark = ''
    unitOptions.value = [{ label: '瓶', value: '瓶' }]
    if (products.value.length) await selectProduct(getSupplierProductId(products.value[0]))
  }


  async function openDeposit() {
    mode.value = 'deposit'
    selectedStorage.value = null
    if (!products.value.length) await loadProducts()
    if (!products.value.length) {
      toast('暂无可选商品，请先维护商品')
      return
    }
    await resetForm()
    sheetOpen.value = true
  }


  function openWithdraw(row: MemberWineStorage) {
    mode.value = 'withdraw'
    selectedStorage.value = row
    form.member_id = Number(row.member_id || 0)
    form.product_id = 0
    form.wine_name = String(row.wine_name || '')
    form.unit = String(row.unit || '瓶')
    form.quantity = '1'
    form.remark = ''
    sheetOpen.value = true
  }


  function closeSheet() {
    if (saving.value) return
    sheetOpen.value = false
  }


  function productName(p?: SupplierProduct) {
    return p?.name || p?.product_name || p?.product?.name || p?.product?.product_name || `商品 #${p?.id || ''}`
  }


  function mapSpecUnits(specs: ProductUnitSpec[], fallback: string) {
    const rows = specs
      .filter((s) => s?.is_enabled !== false)
      .map((s) => {
        const unitCode = String(s?.unit_code || '').trim()
        const unitName = String(s?.unit_name || unitCode || '').trim()
        const factor = Number(s?.factor_to_base || 1)
        return {
          label: factor > 1 ? `${unitName} x${formatQty(factor)}` : unitName,
          value: unitName || unitCode
        }
      })
      .filter((u) => u.value)
    return rows.length ? rows : [{ label: fallback || '瓶', value: fallback || '瓶' }]
  }


  async function selectProduct(productId: number) {
    const product = products.value.find((p) => getSupplierProductId(p) === productId)
    if (!product) return
    form.product_id = getSupplierProductId(product)
    form.wine_name = productName(product)
    const fallbackUnit = String(product.unit || product.product?.unit || '瓶').trim() || '瓶'
    unitOptions.value = [{ label: fallbackUnit, value: fallbackUnit }]
    form.unit = fallbackUnit
    if (!auth.token) return
    try {
      const specs = await listProductUnitSpecs(auth.token, getSupplierProductId(product))
      unitOptions.value = mapSpecUnits(specs, fallbackUnit)
      form.unit = unitOptions.value[0]?.value || fallbackUnit
    } catch {
      unitOptions.value = [{ label: fallbackUnit, value: fallbackUnit }]
      form.unit = fallbackUnit
    }
  }


  async function submitAdjust() {
    if (!auth.token || saving.value) return
    const payload = {
      member_id: Number(form.member_id || 0),
      wine_name: form.wine_name.trim(),
      unit: form.unit.trim() || '瓶',
      quantity: Number(form.quantity || 0),
      remark: form.remark.trim() || undefined
    }
    if (!payload.member_id) return toast('请选择会员')
    if (mode.value === 'deposit' && !form.product_id) return toast('请选择商品')
    if (!payload.wine_name) return toast('请选择商品')
    if (!payload.quantity || payload.quantity <= 0) return toast('请填写正确数量')
    saving.value = true
    try {
      if (mode.value === 'deposit') {
        await depositMemberWine(auth.token, payload)
      } else {
        await withdrawMemberWine(auth.token, payload)
      }
      toastSuccess('已提交')
      sheetOpen.value = false
      await onSubmitted()
    } catch (err) {
      toastError(err, '提交失败')
    } finally {
      saving.value = false
    }
  }

  return {
    saving,
    unitOptions,
    sheetOpen,
    mode,
    selectedStorage,
    form,
    memberOptions,
    productOptions,
    memberIndex,
    productIndex,
    unitIndex,
    selectedMemberLabel,
    selectedProductLabel,
    selectedUnitLabel,
    onMemberChange,
    onProductChange,
    onQtyInput,
    onUnitChange,
    onRemarkInput,
    openDeposit,
    openWithdraw,
    closeSheet,
    selectProduct,
    submitAdjust
  }
}
