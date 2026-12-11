<template>
<view class="page winePage">
    <view class="container wineContainer">
      <view class="summary card">
        <view>
          <view class="summaryLabel">会员存酒</view>
          <view class="summaryValue">{{ total }} 条记录</view>
        </view>
        <view class="btn summaryBtn" @tap="openDeposit">存酒</view>
      </view>

      <view class="searchRow">
        <input class="searchInput" :value="keyword" placeholder="搜索会员 / 手机 / 酒品" confirm-type="search" @input="onKeywordInput" @confirm="refresh" />
        <view class="searchBtn" @tap="refresh">搜索</view>
      </view>

      <view class="tabs">
        <view :class="['tab', activeTab === 'stock' ? 'tab--on' : '']" @tap="switchTab('stock')">当前存酒</view>
        <view :class="['tab', activeTab === 'flow' ? 'tab--on' : '']" @tap="switchTab('flow')">存取流水</view>
      </view>

      <view v-if="activeTab === 'stock'" class="list">
        <view v-if="loading" class="empty card">正在加载...</view>
        <view v-else-if="!storages.length" class="empty card">暂无会员存酒</view>
        <view v-for="row in storages" :key="row.id" class="row card">
          <view class="rowTop">
            <view>
              <view class="rowTitle">{{ row.wine_name || '-' }}</view>
              <view class="rowSub">{{ memberLabel(row.member) }}</view>
            </view>
            <view class="qtyPill">{{ formatQty(row.quantity) }}{{ row.unit || '瓶' }}</view>
          </view>
          <view class="rowFoot">
            <view class="rowMeta">更新时间 {{ formatDate(row.updated_at) }}</view>
            <view v-if="row.remark" class="rowMeta">{{ row.remark }}</view>
          </view>
          <view class="rowActions">
            <view class="miniBtn" @tap="openTransactions(row)">流水</view>
            <view class="miniBtn miniBtn--dark" @tap="openWithdraw(row)">取酒</view>
          </view>
        </view>
      </view>

      <view v-else class="list">
        <view v-if="txnLoading" class="empty card">正在加载...</view>
        <view v-else-if="!transactions.length" class="empty card">暂无存取流水</view>
        <view v-for="row in transactions" :key="row.id" class="row card">
          <view class="rowTop">
            <view>
              <view class="rowTitle">{{ row.wine_name || '-' }}</view>
              <view class="rowSub">{{ memberLabel(row.member) }}</view>
            </view>
            <view :class="['typePill', Number(row.type || 0) === 1 ? 'typePill--in' : 'typePill--out']">
              {{ Number(row.type || 0) === 1 ? '存入' : '取出' }}
            </view>
          </view>
          <view class="rowFoot">
            <view class="rowMeta">数量 {{ formatQty(row.quantity) }}{{ row.unit || '瓶' }}</view>
            <view class="rowMeta">剩余 {{ formatQty(row.balance_after) }}{{ row.unit || '瓶' }}</view>
            <view class="rowMeta">{{ formatDate(row.created_at) }}</view>
            <view v-if="row.remark" class="rowMeta">{{ row.remark }}</view>
          </view>
        </view>
      </view>

      <view v-if="sheetOpen" class="mask" @tap="closeSheet">
        <view class="sheet" @tap.stop>
          <view class="sheetHandle" />
          <view class="sheetTitle">{{ mode === 'deposit' ? '会员存酒' : '会员取酒' }}</view>

          <view v-if="mode === 'deposit'" class="field">
            <view class="fieldLabel">会员</view>
            <picker mode="selector" :range="memberOptions" range-key="label" :value="memberIndex" @change="onMemberChange">
              <view class="pickerFake">{{ selectedMemberLabel }} <text class="pickArrow">›</text></view>
            </picker>
          </view>

          <view class="field">
            <view class="fieldLabel">酒品</view>
            <picker v-if="mode === 'deposit'" mode="selector" :range="productOptions" range-key="label" :value="productIndex" @change="onProductChange">
              <view class="pickerFake">{{ selectedProductLabel }} <text class="pickArrow">›</text></view>
            </picker>
            <input v-else class="input" disabled :value="form.wine_name" />
          </view>

          <view class="grid2">
            <view class="field">
              <view class="fieldLabel">数量</view>
              <input class="input" type="digit" :value="form.quantity" placeholder="1" @input="onQtyInput" />
            </view>
            <view class="field">
              <view class="fieldLabel">单位/规格</view>
              <picker v-if="mode === 'deposit'" mode="selector" :range="unitOptions" range-key="label" :value="unitIndex" @change="onUnitChange">
                <view class="pickerFake">{{ selectedUnitLabel }} <text class="pickArrow">›</text></view>
              </picker>
              <input v-else class="input" disabled :value="form.unit" />
            </view>
          </view>

          <view v-if="mode === 'withdraw' && selectedStorage" class="stockHint">
            当前剩余 {{ formatQty(selectedStorage.quantity) }}{{ selectedStorage.unit || '瓶' }}
          </view>

          <view class="field">
            <view class="fieldLabel">备注</view>
            <input class="input" :value="form.remark" placeholder="可选" @input="onRemarkInput" />
          </view>

          <view class="sheetActions">
            <view class="btn btn--ghost sheetBtn" @tap="closeSheet">取消</view>
            <view :class="['btn', 'sheetBtn', saving ? 'btn--disabled' : '']" @tap="submitAdjust">
              {{ saving ? '提交中...' : '确认提交' }}
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import Taro, { useDidShow, usePullDownRefresh } from '@tarojs/taro'
import { ref } from 'vue'
import {
  listMemberWineStorages,
  listMemberWineTransactions,
  listMembers,
  listStoreSupplierProducts,
  type Member,
  type MemberWineStorage,
  type MemberWineTransaction,
  type SupplierProduct
} from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import { formatDateMinute as formatDate, formatQuantity as formatQty } from '../../shared/format'
import { getSupplierProductId } from '../../shared/product'
import { toastError } from '../../shared/feedback'
import type { ValueChangeEvent } from '../../shared/ui'
import { useWineForm } from './use-wine-form'

const auth = useAuthStore()


const activeTab = ref<'stock' | 'flow'>('stock')


const keyword = ref('')


const loading = ref(false)


const txnLoading = ref(false)


const storages = ref<MemberWineStorage[]>([])


const transactions = ref<MemberWineTransaction[]>([])


const members = ref<Member[]>([])


const products = ref<SupplierProduct[]>([])


const total = ref(0)

const {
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
} = useWineForm({
  members,
  products,
  auth,
  loadProducts: () => loadProducts(),
  onSubmitted: async () => {
    await loadStorages()
    if (activeTab.value === 'flow') await loadTransactions()
  }
})



function onKeywordInput(e: ValueChangeEvent) {
  keyword.value = String(e?.detail?.value || '')
}


function memberLabel(member?: Member) {
  return member?.name || member?.phone || (member?.id ? `会员 #${member.id}` : '-')
}


function openTransactions(row: MemberWineStorage) {
  activeTab.value = 'flow'
  keyword.value = String(row.wine_name || '')
  void loadTransactions(Number(row.id || 0))
}


function switchTab(tab: 'stock' | 'flow') {
  activeTab.value = tab
  if (tab === 'flow') void loadTransactions()
}


async function loadMembers() {
  if (!auth.token) return
  members.value = await listMembers(auth.token, { page: 1, page_size: 100 })
}


async function loadProducts() {
  if (!auth.token) return
  products.value = await listStoreSupplierProducts(auth.token, {
    store_id: auth.storeId || undefined,
    page: 1,
    page_size: 100,
    showLoading: false
  })
  if (mode.value === 'deposit' && products.value.length && !form.product_id) {
    await selectProduct(getSupplierProductId(products.value[0]))
  }
}


async function loadStorages() {
  if (!auth.token) return
  loading.value = true
  try {
    const data = await listMemberWineStorages(auth.token, {
      keyword: keyword.value.trim() || undefined,
      only_stock: 1,
      page: 1,
      page_size: 50
    })
    storages.value = data.list
    total.value = data.total
  } catch (err) {
    toastError(err, '加载存酒失败')
  } finally {
    loading.value = false
  }
}


async function loadTransactions(storageId = 0) {
  if (!auth.token) return
  txnLoading.value = true
  try {
    const data = await listMemberWineTransactions(auth.token, {
      storage_id: storageId || undefined,
      keyword: storageId ? undefined : keyword.value.trim() || undefined,
      page: 1,
      page_size: 50
    })
    transactions.value = data.list
  } catch (err) {
    toastError(err, '加载流水失败')
  } finally {
    txnLoading.value = false
  }
}


async function refresh() {
  if (!auth.token) {
    Taro.redirectTo({ url: '/pages/login/index' })
    return
  }
  await Promise.all([
    loadMembers(),
    loadProducts(),
    activeTab.value === 'stock' ? loadStorages() : loadTransactions()
  ])
}



useDidShow(() => {
  void refresh()
})



usePullDownRefresh(async () => {
  await refresh()
  Taro.stopPullDownRefresh()
})
</script>

<style lang="less" src="./index.less"></style>
