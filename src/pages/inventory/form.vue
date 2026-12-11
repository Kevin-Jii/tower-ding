<template>
<view class="page formPage">
    <view class="container formContainer">
      <view class="formTopbar">
        <view class="typeSwitch">
          <view
            v-for="item in typeOptions"
            :key="item.value"
            :class="['typeOption', type === item.value ? 'typeOption--on' : '']"
            @tap="selectType(item.value)"
          >
            {{ item.label }}单
          </view>
        </view>
        <view class="selectedBadge">已选 {{ selectedCount }}</view>
      </view>

      <view class="section-head">
        <view class="section-title">选择商品</view>
        <view class="section-meta">已选 {{ selectedCount }} 项 · 共 {{ products.length }} 个</view>
      </view>

      <view v-if="loading" class="card hintCard">正在加载商品…</view>
      <view v-else-if="!products.length" class="card hintCard">
        暂无可登记商品，请先在后台维护商品后再创建出入库单。
      </view>
      <view v-else class="productList">
        <view class="productScrollInner">
          <view v-for="group in groupedProducts" :key="group.name" class="categoryGroup">
            <view class="categoryHead">
              <view class="categoryName">{{ group.name }}</view>
              <view class="categoryCount">{{ group.items.length }} 个</view>
            </view>
            <view v-for="p in group.items" :key="p.id" :class="['productRow', isSelected(p.id) ? 'productRow--on' : '']">
              <view class="productRowTop">
                <view class="productRowMain" @tap="toggleSelect(p.id)">
                  <view :class="['check', isSelected(p.id) ? 'check--on' : '']">
                    <text v-if="isSelected(p.id)" class="checkMark">✓</text>
                  </view>
                  <view class="productText">
                    <view class="productName">{{ p.name || `商品 #${p.id}` }}</view>
                    <view class="productSub">{{ productMeta(p) }}</view>
                    <view class="productSub">¥{{ formatMoney(displayPrice(p)) }} · 默认单位 {{ p.unit || '-' }}</view>
                  </view>
                </view>
                <view v-if="isSelected(p.id)" class="stepper" @tap.stop>
                  <view class="stepBtn" @tap="decQty(p.id)">−</view>
                  <view class="stepVal">{{ formatQty(selection[p.id]?.quantity) }} {{ selectedUnitLabel(p.id) }}</view>
                  <view class="stepBtn" @tap="incQty(p.id)">+</view>
                </view>
              </view>
              <view v-if="isSelected(p.id)" class="unitPills">
                <view class="unitLabel">单位</view>
                <view
                  v-for="u in selectedUnitOptions(p.id)"
                  :key="u.value"
                  :class="['unitPill', selection[p.id]?.unit === u.value ? 'unitPill--on' : '']"
                  @tap="selectUnit(p.id, u)"
                >
                  {{ u.label }}
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="bottomSpacer" />
      <view class="submitBar">
        <view class="submitMeta">
          <view class="submitCount">{{ selectedCount }} 项商品</view>
          <view class="submitHint">选择商品后填写单据信息并提交</view>
        </view>
        <view :class="['btn submitBtn', submitting ? 'btn--disabled' : '']" @tap="openSubmitSheet">{{ submitting ? '提交中…' : '提交单据' }}
        </view>
      </view>

      <view v-if="submitSheetOpen" class="submitMask" @tap="closeSubmitSheet">
        <view class="submitSheet" @tap.stop>
          <view class="sheetHandle" />
          <view class="sheetTitle">提交单据</view>
          <view class="sheetSub">当前为{{ typeLabel }}单，请补全单据信息后提交</view>

          <view class="sheetField">
            <view class="fieldLabel">原因</view>
            <view v-if="reasonDictLoading" class="reasonHint">正在加载原因选项...</view>
            <view v-else-if="!reasonOptions.length" class="reasonHint reasonHint--warn">
              未配置出入库原因字典，请联系管理员维护
            </view>
            <picker v-else mode="selector" :range="reasonOptions" range-key="label" :value="reasonIndex" @change="onReasonChange">
              <view class="pickerRow">
                <text>{{ reasonLabel }}</text>
                <text class="pickerArrow">›</text>
              </view>
            </picker>
          </view>

          <view class="sheetField">
            <view class="fieldLabel">{{ type === 2 ? '出库原因（必填）' : '整单备注（选填）' }}</view>
            <textarea class="textarea" :value="remark" :placeholder="type === 2 ? '必填，例如盘点修正、日常销售出库' : '选填，可不填写'" @input="onRemark" />
          </view>

          <view class="sheetActions">
            <view class="btn btn--ghost sheetBtn" @tap="closeSubmitSheet">取消</view>
            <view :class="['btn', 'sheetBtn', submitting ? 'btn--disabled' : '']" @tap="submit">{{ submitting ? '提交中...' : '确认提交' }}</view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { useDidShow, useRouter } from '@tarojs/taro'
import { computed, ref } from 'vue'
import { listStoreSupplierProducts, type SupplierProduct } from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import { formatMoney, formatQuantityOrOne as formatQty } from '../../shared/format'
import { toastError } from '../../shared/feedback'
import { useInventorySelection } from './use-inventory-selection'
import { useInventorySubmit } from './use-inventory-submit'

/** 接口实际返回带 supplier，SupplierProduct 类型未声明 */
type InventoryProduct = SupplierProduct & {
  supplier?: { supplier_name?: string }
}

const auth = useAuthStore()

const router = useRouter()

const type = ref(1)

const typeOptions = [
  { label: '入库', value: 1 },
  { label: '出库', value: 2 }
]

const products = ref<InventoryProduct[]>([])

const loading = ref(false)

const {
  selection,
  selectedCount,
  isSelected,
  toggleSelect,
  incQty,
  decQty,
  selectedUnitLabel,
  selectedUnitOptions,
  selectUnit
} = useInventorySelection({ products, auth })

const {
  remark,
  reasonOptions,
  reasonDictLoading,
  submitting,
  submitSheetOpen,
  reasonIndex,
  reasonLabel,
  onRemark,
  onReasonChange,
  openSubmitSheet,
  closeSubmitSheet,
  loadReasonDict,
  submit
} = useInventorySubmit({ auth, type, selection, selectedCount })

const typeIndex = computed(() => {
  const i = typeOptions.findIndex((o) => o.value === type.value)
  return i >= 0 ? i : 0
})

const typeLabel = computed(() => typeOptions[typeIndex.value]?.label || '请选择')

const groupedProducts = computed(() => {
  const map = new Map<string, InventoryProduct[]>()
  products.value.forEach((p) => {
    const name = productCategoryName(p)
    if (!map.has(name)) map.set(name, [])
    map.get(name)!.push(p)
  })
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }))
})

function selectType(value: number) {
  type.value = Number(value) === 2 ? 2 : 1
}


function applyRouteType() {
  const raw = String(router.params?.type || '').trim().toLowerCase()
  if (raw === '2' || raw === 'out' || raw === 'outbound') {
    type.value = 2
  } else if (raw === '1' || raw === 'in' || raw === 'inbound') {
    type.value = 1
  }
}


function displayPrice(p: InventoryProduct) {
  const cands = [Number(p.price || 0), Number(p.bottle_price || 0), Number(p.case_price || 0)]
  const valid = cands.find((v) => Number.isFinite(v) && v > 0)
  return valid || 0
}


function productMeta(p: InventoryProduct) {
  const supplierName = String(p?.supplier?.supplier_name || '').trim()
  const categoryName = productCategoryName(p)
  const spec = String(p?.spec || '').trim()
  return [supplierName, categoryName, spec].filter(Boolean).join(' · ') || `商品ID ${p.id}`
}


function productCategoryName(p: InventoryProduct) {
  return String(
    p?.category?.name ||
    p?.category_name ||
    p?.product?.category?.name ||
    p?.product?.category_name ||
    ''
  ).trim() || '未分类商品'
}


async function loadAllProducts() {
  if (!auth.token) return
  loading.value = true
  try {
    const storeId = auth.storeId || 999
    products.value = await listStoreSupplierProducts(auth.token, {
      store_id: storeId
    })
  } catch (err) {
    toastError(err, '加载商品失败')
    products.value = []
  } finally {
    loading.value = false
  }
}


useDidShow(() => {
  applyRouteType()
  void Promise.all([loadReasonDict(), loadAllProducts()])
})
</script>

<style lang="less" src="./form.less"></style>
