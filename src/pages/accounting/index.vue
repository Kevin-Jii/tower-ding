<template>
<view class="page">
    <view class="container">
      <view class="businessCard">
        <view class="businessHead">
          <view class="businessTitle"><view class="businessTitleDot" />今日经营</view>
          <Picker mode="date" fields="day" :value="accountDate" :end="today" @change="onAccountDateChange">
            <view class="dateButton">
              <LucideIcon name="clock" color="#0f2447" :size="16" :stroke-width="2" />
              <text>{{ accountDate || '选择日期' }}</text>
              <text class="dateChevron">⌄</text>
            </view>
          </Picker>
        </view>
        <view class="businessMetrics">
          <view class="metricBlock">
            <view class="metricAmountRow">
              <view class="metricValue">¥ {{ formatMoney(totalTurnoverAmount) }}</view>
            </view>
          </view>
          <view class="quickSquare" @tap="goCreate('quick')">
            <text class="quickSquareIcon">＋</text>
            <text class="quickSquareLabel">快速记账</text>
          </view>
        </view>
      </view>

      <view class="sectionHead">
        <view class="sectionTitleWrap">
          <view class="section-title">最近记录</view>
          <view class="transactionBadge">{{ stats?.count ?? 0 }} 笔</view>
        </view>
        <view class="filterBtn" @tap="openFilterSheet">
          筛选
          <text v-if="activeFilterCount" class="filterBadge">{{ activeFilterCount }}</text>
        </view>
      </view>
      <scroll-view class="listScroll" :scroll-y="true" :enhanced="true" :show-scrollbar="false" :lower-threshold="100" @scrolltolower="refresh(false)">
        <view class="list">
          <view v-if="!list.length" class="empty card">暂无记账数据</view>
          <view v-for="item in list" :key="accountIdentity(item)" :class="['swipeCell', isCanceledAccount(item) ? 'swipeCell--canceled' : '']">
            <template v-if="isCanceledAccount(item)">
              <CanceledRecordCard :view="accountCardView(item)" @tap="handleRowTap(item)" />
            </template>
            <template v-else-if="isReadOnlyAccount(item)">
              <B2BRecordCard :view="accountCardView(item)" @tap="handleRowTap(item)" />
            </template>
            <template v-else>
              <view v-if="canCancelAccount(item)"
                :class="['swipeDelete', swipeMovingId === item.id || swipeOpenId === item.id ? 'swipeDelete--visible' : '', cancelingId === item.id ? 'swipeDelete--loading' : '']"
                @tap.stop="confirmCancelAccount(item)">{{ cancelingId === item.id ? '作废中' : '作废' }}</view>
              <view class="swipeContent" :style="rowTranslateX(item)" @touchstart="onRowTouchStart(item, $event)"
                @touchmove="onRowTouchMove(item, $event)" @touchend="onRowTouchEnd(item)" @touchcancel="onRowTouchEnd(item)">
                <AccountingRecordCard :view="accountCardView(item)" @tap="handleRowTap(item)"
                  @bind-consumables="openConsumableSheet(item)" @edit="goEditAccountProducts(item)"
                  @configure="openMetaSheet(item)" />
              </view>
            </template>
          </view>
          <view v-if="list.length" class="loadMore">{{ loadingMore ? '加载中...' : hasMore ? '上拉加载更多' : '没有更多了' }}</view>
        </view>
      </scroll-view>
    </view>

    <view v-if="filterSheetOpen" class="metaMask" @tap="closeFilterSheet">
      <view class="metaSheet" @tap.stop>
        <view class="sheetHandle" />
        <view class="sheetTitle">筛选条件</view>

        <view class="editRow">
          <view class="editLabel">会员搜索</view>
          <input class="filterInput" :value="memberKeyword" placeholder="姓名 / 手机号 / 会员号" confirm-type="search"
            @input="onMemberKeywordInput" />
        </view>

        <view class="editRow">
          <view class="editLabel">支付状态</view>
          <picker mode="selector" :range="paymentFilterOptions" range-key="label" :value="paymentFilterIndex"
            @change="onPaymentFilterChange">
            <view class="pickerFake">{{ paymentFilterLabel }} <text class="pickArrowInline">›</text></view>
          </picker>
        </view>

        <view class="sheetActions">
          <view class="btn btn--ghost sheetBtn" @tap="resetFilters">重置</view>
          <view class="btn sheetBtn" @tap="applyFilters">确定</view>
        </view>
      </view>
    </view>

    <view v-if="metaSheetOpen" class="metaMask" @tap="closeMetaSheet">
      <view class="metaSheet" @tap.stop>
        <view class="sheetHandle" />
        <view class="sheetTitle">编辑记账</view>
        <view class="sheetSub">{{ editingAccount?.account_no || `记账 #${editingAccount?.id || ''}` }}</view>

        <view v-if="editingAccount && canEditAccount(editingAccount)" class="editProductsBtn" @tap="goEditAccountProducts()">
          <view>
            <view class="editProductsTitle">编辑商品明细</view>
            <view class="editProductsHint">修改商品、规格和数量后自动重算销售额</view>
          </view>
          <text class="editProductsArrow">›</text>
        </view>

        <view class="switchRow">
          <view>
            <view class="editLabel">支付状态</view>
            <view class="switchHint">{{ paymentStatus === 1 ? '已支付' : '未支付' }}</view>
          </view>
          <Switch color="#17202a" :checked="paymentStatus === 1" @change="onPaymentStatusSwitch" />
        </view>

        <view class="switchRow">
          <view>
            <view class="editLabel">是否跑腿</view>
            <view class="switchHint">{{ editIsErrandOrder === 1 ? '跑腿订单' : '普通订单' }}</view>
          </view>
          <Switch color="#17202a" :checked="editIsErrandOrder === 1" @change="onErrandSwitch" />
        </view>

        <view v-if="editIsErrandOrder === 1" class="editRow">
          <view class="editLabel">跑腿费用</view>
          <input class="filterInput" type="digit" :value="editErrandFee" placeholder="0.00"
            @input="onEditErrandFeeInput" />
        </view>

        <view class="switchRow">
          <view>
            <view class="editLabel">是否抹零</view>
            <view class="switchHint">{{ editIsRounding === 1 ? '抹零订单' : '不抹零' }}</view>
          </view>
          <Switch color="#17202a" :checked="editIsRounding === 1" @change="onRoundingSwitch" />
        </view>

        <view v-if="editIsRounding === 1" class="editRow">
          <view class="editLabel">抹零金额</view>
          <input class="filterInput" type="digit" :value="editRoundingAmount" placeholder="0.00"
            @input="onEditRoundingAmountInput" />
        </view>

        <view class="sheetActions">
          <view class="btn btn--ghost sheetBtn" @tap="closeMetaSheet">取消</view>
          <view :class="['btn', 'sheetBtn', savingMeta ? 'btn--disabled' : '']" @tap="saveAccountMeta">
            {{ savingMeta ? '保存中...' : '保存设置' }}
          </view>
        </view>
      </view>
    </view>

    <view v-if="consumableSheetOpen" class="metaMask" @tap="closeConsumableSheet">
      <view class="metaSheet" @tap.stop>
        <view class="sheetHandle" />
        <view class="sheetTitle">绑定消耗品</view>
        <view class="sheetSub">{{ consumableTarget?.account_no || `记账 #${consumableTarget?.id || ''}` }}</view>

        <view v-for="(line, idx) in consumableLines" :key="idx" class="consumeLine">
          <view class="lineHead">
            <view class="lineTitle">消耗品 {{ idx + 1 }}</view>
            <view v-if="consumableLines.length > 1" class="lineRemove" @tap="removeConsumableLine(idx)">移除</view>
          </view>
          <view class="editRow">
            <view class="editLabel">类型</view>
            <view class="paySeg">
              <view :class="['paySegItem', line.kind === 'product' ? 'paySegItem--on' : '']"
                @tap="setConsumableKind(idx, 'product')">档案</view>
              <view :class="['paySegItem', line.kind === 'custom' ? 'paySegItem--on' : '']"
                @tap="setConsumableKind(idx, 'custom')">自定义</view>
            </view>
          </view>
          <template v-if="line.kind === 'product'">
            <view class="editRow">
              <view class="editLabel">消耗品</view>
              <picker mode="selector" :range="consumableProductOptions" range-key="label"
                :value="consumableProductIndex(line)" @change="onConsumableProductChange(idx, $event)">
                <view class="pickerFake">{{ consumableProductLabel(line) }} <text class="pickArrowInline">›</text>
                </view>
              </picker>
            </view>
            <view class="editRow">
              <view class="editLabel">数量</view>
              <input class="filterInput" type="digit" :value="line.quantity" placeholder="1"
                @input="onConsumableQtyInput(idx, $event)" />
            </view>
          </template>
          <template v-else>
            <view class="editRow">
              <view class="editLabel">名称</view>
              <input class="filterInput" :value="line.name" placeholder="自定义消耗品名称"
                @input="onConsumableNameInput(idx, $event)" />
            </view>
            <view class="editRow">
              <view class="editLabel">金额</view>
              <input class="filterInput" type="digit" :value="line.amount" placeholder="0.00"
                @input="onConsumableAmountInput(idx, $event)" />
            </view>
          </template>
        </view>

        <view class="consumeTotal">消耗品合计 ¥{{ formatMoney(consumableBindTotal) }}</view>

        <view class="sheetActions">
          <view class="btn btn--ghost sheetBtn" @tap="addConsumableLine">加一行</view>
          <view :class="['btn', 'sheetBtn', consumableSaving ? 'btn--disabled' : '']" @tap="saveConsumables">
            {{ consumableSaving ? '保存中...' : '保存消耗品' }}
          </view>
        </view>
      </view>
    </view>

  </view>
</template>

<script setup lang="ts">
import { Picker, Switch } from '@tarojs/components'
import Taro, { useDidShow, usePullDownRefresh, useReachBottom } from '@tarojs/taro'
import { computed, ref } from 'vue'
import LucideIcon from '../../components/LucideIcon.vue'
import AccountingRecordCard from './components/AccountingRecordCard.vue'
import B2BRecordCard from './components/B2BRecordCard.vue'
import CanceledRecordCard from './components/CanceledRecordCard.vue'
import {
  getStoreAccountStats,
  cancelStoreAccount,
  getStoreAccountDetail,
  listDictDataByTypeCode,
  listMembers,
  listStoreAccounts,
  type Member,
  type StoreAccount
} from '../../services/api'
import { useAuthStore } from '../../stores/auth'
import { parseDateTime, formatMoney } from '../../shared/format'
import { businessDateStr, useAccountDisplay } from './use-account-display'
import { useConsumableSheet } from './use-consumable-sheet'
import { useAccountMetaSheet } from './use-account-meta-sheet'
import { useAccountSwipe } from './use-account-swipe'

const auth = useAuthStore()

const list = ref<StoreAccount[]>([])

const stats = ref<{
  gross_total_amount?: number
  total_amount?: number
  total_turnover_amount?: number
  store_account_turnover_amount?: number
  count?: number
} | null>(null)

const channelDict = ref<Record<string, string>>({})

const channelOptions = ref<Array<{ label: string; value: string }>>([])

const members = ref<Member[]>([])

const {
  accountItems,
  displayAccountAmount,
  mapDict,
  channelLabel,
  channelText,
  platformInfo,
  platformIcon,
  platformLabel,
  orderDisplayNo,
  accountMember,
  rowDisplayNo,
  operatorLabel,
  isOnlinePaidChannel,
  paymentStatusValue,
  paymentStatusLabel,
  isCanceledAccount,
  isReadOnlyAccount,
  canCancelAccount,
  canEditAccount,
  accountCreatedAt,
  canEditPaymentStatus,
  hasConsumables,
  canBindConsumables,
  canOpenMetaSheet,
  accountMemberLabel,
  normalizeTagColor,
  normalizeMemberTag,
  accountMemberTags,
  accountCardView,
  memberTagStyle
} = useAccountDisplay({ channelDict, members })

const today = businessDateStr()

const accountDate = ref(today)

const paymentFilter = ref(0)

const memberKeyword = ref('')

const filterSheetOpen = ref(false)

const page = ref(1)

const pageSize = 10

const hasMore = ref(true)

const loadingMore = ref(false)

const refreshing = ref(false)

const cancelingId = ref(0)

const paymentFilterOptions = [
  { label: '全部', value: 0 },
  { label: '已支付', value: 1 },
  { label: '未支付', value: 2 }
]

const queryRange = computed(() => {
  return {
    start_date: accountDate.value || undefined,
    end_date: accountDate.value || undefined
  }
})

const paymentFilterIndex = computed(() => {
  const i = paymentFilterOptions.findIndex((item) => item.value === paymentFilter.value)
  return i >= 0 ? i : 0
})

const paymentFilterLabel = computed(() => paymentFilterOptions[paymentFilterIndex.value]?.label || '全部')

const activeFilterCount = computed(() => {
  let count = 0
  if (memberKeyword.value.trim()) count += 1
  if (paymentFilter.value) count += 1
  return count
})

const totalTurnoverAmount = computed(() => {
  return Number(stats.value?.total_turnover_amount ?? stats.value?.gross_total_amount ?? stats.value?.total_amount ?? 0)
})

function onAccountDateChange(e: any) {
  accountDate.value = String(e?.detail?.value || '').trim()
  void refresh()
}

function onMemberKeywordInput(e: any) {
  memberKeyword.value = String(e?.detail?.value || '')
}

function onPaymentFilterChange(e: any) {
  const idx = Number(e?.detail?.value ?? 0)
  paymentFilter.value = paymentFilterOptions[idx]?.value || 0
}

function openFilterSheet() {
  filterSheetOpen.value = true
}

function closeFilterSheet() {
  filterSheetOpen.value = false
}

function resetFilters() {
  memberKeyword.value = ''
  paymentFilter.value = 0
  filterSheetOpen.value = false
  void refresh(true)
}

function applyFilters() {
  filterSheetOpen.value = false
  void refresh(true)
}

async function loadChannelDict() {
  if (!auth.token) return
  try {
    const rows = await listDictDataByTypeCode(auth.token, 'sales_channel')
    channelDict.value = mapDict(rows)
    channelOptions.value = rows
      .map((r) => ({
        label: String(r?.label || r?.value || '').trim() || String(r?.value || ''),
        value: String(r?.value || '').trim()
      }))
      .filter((o) => o.value)
  } catch {
    channelDict.value = {}
    channelOptions.value = []
  }
}

async function loadMembers(keyword = '') {
  if (!auth.token) return
  try {
    members.value = await listMembers(auth.token, {
      keyword: keyword || undefined,
      page: 1,
      page_size: 100
    })
  } catch {
    members.value = []
  }
}

async function refresh(reset = true) {
  if (!auth.token) {
    Taro.redirectTo({ url: '/pages/login/index' })
    return
  }
  if (loadingMore.value) return
  loadingMore.value = true
  if (reset) {
    page.value = 1
    hasMore.value = true
  } else if (!hasMore.value) {
    loadingMore.value = false
    return
  }
  const q = queryRange.value
  try {
    const currentPage = page.value
    const [accounts, accountStats] = await Promise.all([
      listStoreAccounts(auth.token, {
        store_id: auth.storeId || undefined,
        start_date: q.start_date,
        end_date: q.end_date,
        member_keyword: memberKeyword.value.trim() || undefined,
        payment_status: paymentFilter.value || undefined,
        page: currentPage,
        page_size: pageSize
      }),
      getStoreAccountStats(auth.token, {
        store_id: auth.storeId || undefined,
        start_date: q.start_date,
        end_date: q.end_date
      })
    ])
    const filledAccounts = await fillAccountItems(accounts)
    list.value = reset ? filledAccounts : mergeAccountPages(list.value, filledAccounts)
    hasMore.value = accounts.length >= pageSize
    if (hasMore.value) page.value = currentPage + 1
    stats.value = accountStats
  } catch (err: any) {
    Taro.showToast({ title: err?.message || '加载失败', icon: 'none' })
  } finally {
    loadingMore.value = false
  }
}

function accountSortTime(item: StoreAccount) {
  return parseDateTime(item.created_at || item.account_date)?.getTime() || 0
}

function accountIdentity(item: StoreAccount) {
  if (item.source_type === 'b2b_supply_order') return `b2b:${Number(item.source_id || Math.abs(item.id))}`
  return `account:${item.id}`
}

function mergeAccountPages(current: StoreAccount[], incoming: StoreAccount[]) {
  const rows = [...current, ...incoming]
  const seen = new Set<string>()
  return rows.filter((item) => {
    const key = accountIdentity(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).sort((a, b) => accountSortTime(b) - accountSortTime(a))
}

async function fillAccountItems(accounts: StoreAccount[]) {
  if (!auth.token) return accounts
  return Promise.all(accounts.map(async (item) => {
    if (Array.isArray(item.items) && item.items.length) return item
    try {
      const detail = await getStoreAccountDetail(auth.token, item.id)
      return {
        ...item,
        items: detail.items || item.items || [],
        consumables: detail.consumables || item.consumables || [],
        member_id: detail.member_id ?? item.member_id,
        member: detail.member ?? item.member,
        is_canceled: detail.is_canceled ?? item.is_canceled,
        source_type: detail.source_type ?? item.source_type,
        source_id: detail.source_id ?? item.source_id,
        is_read_only: detail.is_read_only ?? item.is_read_only,
        can_edit: detail.can_edit ?? item.can_edit,
        can_bind_consumables: detail.can_bind_consumables ?? item.can_bind_consumables,
        can_cancel: detail.can_cancel ?? item.can_cancel
      }
    } catch {
      return item
    }
  }))
}

function openDetail(item: StoreAccount) {
  if (item.source_type === 'b2b_supply_order') {
    const sourceID = Number(item.source_id || Math.abs(item.id))
    if (sourceID) Taro.navigateTo({ url: `/pages/b2b/supply-order-detail?id=${sourceID}` })
    return
  }
  Taro.navigateTo({ url: `/pages/accounting/detail?id=${item.id}` })
}

const {
  swipeOpenId,
  swipeMovingId,
  swipeStartX,
  swipeStartY,
  swipeStartOpen,
  swipeDeltaX,
  cancelActionWidth,
  pxToRpx,
  closeSwipe,
  rowTranslateX,
  onRowTouchStart,
  onRowTouchMove,
  onRowTouchEnd,
  handleRowTap
} = useAccountSwipe({ canCancelAccount, openDetail, cancelingId })

function confirmCancelAccount(item: StoreAccount) {
  if (cancelingId.value || !canCancelAccount(item)) return
  Taro.showModal({
    title: '确认作废',
    content: '作废后账单不再计入销售额，系统商品库存将自动恢复。确定继续吗？',
    confirmText: '作废',
    confirmColor: '#dc2626',
    success: (res) => {
      if (res.confirm) void cancelAccount(item)
    }
  })
}

async function cancelAccount(item: StoreAccount) {
  if (!auth.token || cancelingId.value || !canCancelAccount(item)) return
  cancelingId.value = item.id
  try {
    await cancelStoreAccount(auth.token, item.id, { remark: '小程序作废账单' })
    Taro.showToast({ title: '已作废', icon: 'success' })
    closeSwipe()
    await refresh(true)
  } catch (err: any) {
    Taro.showToast({ title: err?.message || '作废失败', icon: 'none' })
  } finally {
    cancelingId.value = 0
  }
}

const {
  metaSheetOpen,
  editingAccount,
  paymentStatus,
  editIsErrandOrder,
  editErrandFee,
  editIsRounding,
  editRoundingAmount,
  savingMeta,
  openMetaSheet,
  closeMetaSheet,
  goEditAccountProducts,
  saveAccountMeta,
  onEditErrandFeeInput,
  onEditRoundingAmountInput,
  onPaymentStatusSwitch,
  onErrandSwitch,
  onRoundingSwitch
} = useAccountMetaSheet({
  auth,
  refresh,
  isReadOnlyAccount,
  isCanceledAccount,
  canOpenMetaSheet,
  hasConsumables,
  paymentStatusValue
})

function goCreate(mode: 'quick' | 'custom') {
  Taro.navigateTo({ url: `/pages/accounting/create?mode=${mode}` })
}

const {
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
} = useConsumableSheet({ auth, refresh, isReadOnlyAccount, isCanceledAccount, hasConsumables })

useDidShow(() => refresh(true))

useDidShow(() => {
  void Promise.all([loadChannelDict(), loadMembers(), loadConsumableProducts()])
})

usePullDownRefresh(async () => {
  refreshing.value = true
  await refresh(true)
  refreshing.value = false
  Taro.stopPullDownRefresh()
})

useReachBottom(() => {
  void refresh(false)
})
</script>

<style lang="less" src="./index.less"></style>
