<template>
<view class="page lossPage">
    <view class="container lossContainer">
      <view class="reasonCard card">
        <view class="fieldLabel">业务类型</view>
        <picker mode="selector" :range="typeOptions" range-key="label" :value="typeIndex" @change="onTypeChange">
          <view class="typePicker">
            <text>{{ typeLabel }}</text>
            <text class="pickerArrow">›</text>
          </view>
        </picker>
      </view>

      <view v-if="formType === 'gift'" class="accountCard card">
        <view class="fieldLabel">绑定记账订单</view>
        <view class="searchRow">
          <input class="accountSearchInput" :value="accountKeyword" placeholder="输入订单号 / 会员手机号 / 姓名"
            @input="onAccountKeywordInput" @confirm="searchAccounts" />
          <view class="searchBtn" @tap="searchAccounts">搜索</view>
        </view>
        <picker mode="selector" :range="accountOptions" range-key="label" :value="accountIndex"
          @change="onAccountChange">
          <view :class="['accountPicker', selectedAccountID ? '' : 'accountPicker--empty']">
            <text>{{ selectedAccountLabel || '请选择要绑定的记账订单' }}</text>
            <text class="pickerArrow">›</text>
          </view>
        </picker>
        <view class="accountHint">赠送需要绑定对应的记账订单，并使用订单里的会员。</view>
      </view>

      <view class="section-head">
        <view class="section-title">选择商品</view>
        <view class="section-meta">已选 {{ selectedCount }} 项 · 共 {{ products.length }} 个</view>
      </view>

      <view v-if="loading" class="card hintCard">正在加载商品…</view>
      <view v-else-if="!products.length" class="card hintCard">暂无可操作商品，请先维护门店商品。</view>
      <view v-else class="productList">
        <view class="productScrollInner">
          <view v-for="group in groupedProducts" :key="group.name" class="categoryGroup">
            <view class="categoryHead">
              <view class="categoryName">{{ group.name }}</view>
              <view class="categoryCount">{{ group.items.length }} 个</view>
            </view>
            <view v-for="p in group.items" :key="p.id"
              :class="['productRow', isSelected(p.id) ? 'productRow--on' : '']">
              <view class="productRowTop">
                <view class="productRowMain" @tap="toggleSelect(p.id)">
                  <view :class="['check', isSelected(p.id) ? 'check--on' : '']">
                    <text v-if="isSelected(p.id)" class="checkMark">✓</text>
                  </view>
                  <view class="productText">
                    <view class="productName">{{ p.name || `商品 #${p.id}` }}</view>
                    <view class="productSub">{{ productMeta(p) }}</view>
                    <view class="productSub">默认单位 {{ p.unit || '-' }}</view>
                  </view>
                </view>
                <view v-if="isSelected(p.id)" class="stepper" @tap.stop>
                  <view class="stepBtn" @tap="decQty(p.id)">−</view>
                  <view class="stepVal">{{ formatQty(selection[p.id]?.quantity) }} {{ selectedUnitLabel(p.id) }}</view>
                  <view class="stepBtn" @tap="incQty(p.id)">+</view>
                </view>
              </view>
              <view v-if="isSelected(p.id)" class="unitPills">
                <view class="unitLabel">规格</view>
                <view v-for="u in selectedUnitOptions(p.id)" :key="u.value"
                  :class="['unitPill', selection[p.id]?.unit === u.value ? 'unitPill--on' : '']"
                  @tap="selectUnit(p.id, u)">
                  {{ u.label }}
                </view>
              </view>
              <view v-if="isSelected(p.id)" class="remarkLine">
                <input class="remarkInput" :value="selection[p.id]?.remark || ''" placeholder="单品备注，可选"
                  @input="onLineRemarkInput(p.id, $event)" />
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="bottomSpacer" />
      <view class="submitBar">
        <view class="submitMeta">
          <view class="submitCount">{{ selectedCount }} 项商品</view>
          <view class="submitHint">{{ typeLabel }}将扣减库存</view>
        </view>
        <view :class="['btn submitBtn', submitting ? 'btn--disabled' : '']" @tap="submit">
          {{ submitting ? '提交中…' : `提交${typeLabel}` }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import Taro, { useDidShow } from '@tarojs/taro'
import { computed, ref } from 'vue'
import {
  createInventoryLossOrder,
  listDictDataByTypeCode,
  listStoreSupplierProducts,
  type DictData,
  type InventoryLossType,
  type SupplierProduct
} from '../../services/api'
import { toast, toastError, toastSuccess } from '../../shared/feedback'
import { formatQuantityOrOne as formatQty } from '../../shared/format'
import type { ValueChangeEvent } from '../../shared/ui'
import { useAuthStore } from '../../stores/auth'
import { useLossAccounts } from './use-loss-accounts'
import { useLossSelection } from './use-loss-selection'

type SupplierProductWithSupplier = SupplierProduct & {
  supplier?: { supplier_name?: string }
}

const auth = useAuthStore()

const products = ref<SupplierProduct[]>([])

const reasonDict = ref<DictData[]>([])

const loading = ref(false)

const submitting = ref(false)

const formType = ref<InventoryLossType>('loss')

const typeOptions: Array<{ label: string; value: InventoryLossType }> = [
  { label: '报损', value: 'loss' },
  { label: '自用', value: 'self_use' },
  { label: '赠送', value: 'gift' }
]

const reasonKeywordMap: Record<InventoryLossType, string[]> = {
  loss: ['报损', '损耗', '破损', 'loss'],
  self_use: ['自用', '个人', '自留', 'self'],
  gift: ['赠送', '赠酒', '赠品', 'gift']
}

const {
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
} = useLossSelection({ products, auth })

const {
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
} = useLossAccounts({ auth })

const typeLabel = computed(() => typeOptions.find((item) => item.value === formType.value)?.label || '报损')

const typeIndex = computed(() => {
  const idx = typeOptions.findIndex((item) => item.value === formType.value)
  return idx >= 0 ? idx : 0
})

const groupedProducts = computed(() => {
  const map = new Map<string, SupplierProduct[]>()
  products.value.forEach((p) => {
    const name = productCategoryName(p)
    if (!map.has(name)) map.set(name, [])
    map.get(name)!.push(p)
  })
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }))
})

function onTypeChange(e: ValueChangeEvent<number>) {
  const idx = Number(e?.detail?.value || 0)
  const nextType = typeOptions[idx]?.value || 'loss'
  if (nextType === formType.value) return
  formType.value = nextType
  resetFormData()
}

function productCategoryName(p: SupplierProduct) {
  return String(
    p?.category?.name ||
    p?.category_name ||
    p?.product?.category?.name ||
    p?.product?.category_name ||
    ''
  ).trim() || '未分类商品'
}



function productMeta(p: SupplierProduct) {
  const supplierName = String((p as SupplierProductWithSupplier)?.supplier?.supplier_name || '').trim()
  const categoryName = productCategoryName(p)
  const spec = String(p?.spec || '').trim()
  return [supplierName, categoryName, spec].filter(Boolean).join(' · ') || `商品ID ${p.id}`
}

function resetFormData() {
  accountKeyword.value = ''
  selectedAccountID.value = 0
  Object.keys(selection).forEach((key) => {
    delete selection[Number(key)]
  })
}

async function loadProducts() {
  if (!auth.token) {
    Taro.redirectTo({ url: '/pages/login/index' })
    return
  }
  loading.value = true
  try {
    products.value = await listStoreSupplierProducts(auth.token, {
      store_id: auth.storeId || undefined
    })
  } catch (err) {
    products.value = []
    toastError(err, '加载商品失败')
  } finally {
    loading.value = false
  }
}

function mapReasonOptions(rows: DictData[]) {
  return rows
    .filter((item) => item.status !== 0)
    .map((item) => ({
      label: String(item.label || item.value || '').trim(),
      value: String(item.value || item.label || '').trim(),
      is_default: Boolean(item.is_default)
    }))
    .filter((item) => item.label && item.value)
}



function resolveReasonValue() {
  const options = mapReasonOptions(reasonDict.value)
  if (!options.length) return ''
  const keywords = reasonKeywordMap[formType.value] || []
  const matched = options.find((item) => {
    const text = `${item.label} ${item.value}`.toLowerCase()
    return keywords.some((keyword) => text.includes(keyword.toLowerCase()))
  })
  return matched?.value || options.find((item) => item.is_default)?.value || options[0]?.value || ''
}



async function loadReasonOptions() {
  if (!auth.token) return
  try {
    reasonDict.value = await listDictDataByTypeCode(auth.token, 'PERSONALUSE')
  } catch (err) {
    reasonDict.value = []
    toastError(err, '加载报损字典失败')
  }
}

async function submit() {
  if (!auth.token || submitting.value) return
  if (formType.value === 'gift' && !selectedAccountID.value) {
    toast('请选择绑定的记账订单')
    return
  }
  if (formType.value === 'gift' && !Number(selectedAccount.value?.member_id || 0)) {
    toast('赠送单需绑定有会员的记账订单')
    return
  }
  const items = Object.entries(selection)
    .map(([pid, row]) => ({
      product_id: Number(pid),
      unit: String(row.unit || '').trim(),
      quantity: Number(row.quantity || 0),
      remark: String(row.remark || '').trim() || undefined
    }))
    .filter((item) => item.product_id > 0 && item.unit && item.quantity > 0)
  if (!items.length) {
    toast('请先选择商品')
    return
  }
  const reason = resolveReasonValue()
  if (!reason) {
    toast('请先维护 PERSONALUSE 字典')
    return
  }
  submitting.value = true
  try {
    await createInventoryLossOrder(auth.token, {
      store_id: auth.storeId || undefined,
      account_id: formType.value === 'gift' ? selectedAccountID.value : undefined,
      type: formType.value,
      member_id: formType.value === 'gift' ? Number(selectedAccount.value?.member_id || 0) || undefined : undefined,
      reason,
      items
    })
    toastSuccess('已提交')
    setTimeout(() => {
      Taro.navigateBack().catch(() => Taro.redirectTo({ url: '/pages/home/index' }))
    }, 400)
  } catch (err) {
    toastError(err, '提交失败')
  } finally {
    submitting.value = false
  }
}

useDidShow(() => {
  void loadProducts()
  void loadReasonOptions()
  void loadAccounts(accountKeyword.value)
})
</script>

<style lang="less" src="./index.less"></style>
