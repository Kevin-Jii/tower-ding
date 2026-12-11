<template>
<view class="page consumptionPage">
  <view class="container consumptionContainer">
    <view class="memberSummary card">
      <view class="memberSummaryHead">
        <view class="summaryAvatar">{{ String(displayName).slice(0, 1) }}</view>
        <view class="summaryIdentity">
          <view class="summaryName">{{ displayName }}</view>
          <view class="summaryPhone">{{ displayPhone }}</view>
        </view>
        <view class="summaryMemberNo">会员 #{{ member.id }}</view>
      </view>
      <view class="summaryStats">
        <view class="summaryStat">
          <view class="summaryStatLabel">累计消费金额</view>
          <view class="summaryStatValue">¥{{ formatMoney(totalAmount) }}</view>
        </view>
        <view class="summaryStat summaryStat--paid">
          <view class="summaryStatLabel">已支付金额</view>
          <view class="summaryStatValue">¥{{ formatMoney(paidAmount) }}</view>
        </view>
        <view class="summaryStat summaryStat--unpaid">
          <view class="summaryStatLabel">未支付金额</view>
          <view class="summaryStatValue">¥{{ formatMoney(unpaidAmount) }}</view>
        </view>
        <view class="summaryStat">
          <view class="summaryStatLabel">账单数量</view>
          <view class="summaryStatValue">{{ accountCount }}<text class="summaryUnit">笔</text></view>
        </view>
      </view>
    </view>

    <view class="filterBar">
      <view class="filterTitle">消费账单</view>
      <view class="filterOpenBtn" @tap="filterOpen = true">
        <LucideIcon name="settings" color="#17202a" :size="20" :stroke-width="1.8" />
        <text>筛选</text>
      </view>
    </view>

    <view class="dateQuickRow">
      <view :class="['quickBtn', preset === 'all' ? 'quickBtn--on' : '']" @tap="setPreset('all')">全部</view>
      <view :class="['quickBtn', preset === '7d' ? 'quickBtn--on' : '']" @tap="setPreset('7d')">近 7 天</view>
      <view :class="['quickBtn', preset === 'month' ? 'quickBtn--on' : '']" @tap="setPreset('month')">本月</view>
    </view>

    <view class="dateRangeBar">
      <picker mode="date" fields="day" :value="startDate || '2026-01-01'" @change="onStartDateChange">
        <view class="datePickerBox">
          <view class="datePickerLabel">开始日期</view>
          <view class="datePickerValue">{{ startDate || '不限' }}</view>
        </view>
      </picker>
      <view class="dateRangeDash">至</view>
      <picker mode="date" fields="day" :value="endDate || '2026-01-01'" @change="onEndDateChange">
        <view class="datePickerBox">
          <view class="datePickerLabel">结束日期</view>
          <view class="datePickerValue">{{ endDate || '不限' }}</view>
        </view>
      </picker>
      <view class="dateQueryBtn" @tap="refresh(true)">查询</view>
    </view>

    <view class="list">
      <view v-if="loading" class="empty card">正在加载消费记录…</view>
      <view v-else-if="!list.length" class="empty card">
        <view class="emptyTitle">暂无消费记录</view>
        <view class="emptyHint">当前日期或支付状态下没有账单</view>
      </view>

      <BillTicket v-for="account in list" :key="account.id" :status="paymentStatus(account) === 1 ? 'paid' : 'unpaid'"
        :clickable="true" @tap="openAccount(account)">
        <template #header>
          <view class="accountNo">{{ accountNo(account) }}</view>
        </template>
        <template #status>
          <view :class="['paymentTag', paymentStatus(account) === 1 ? 'paymentTag--paid' : 'paymentTag--unpaid']">{{
            paymentLabel(account) }}</view>
        </template>
        <template #content>
          <view class="accountInfo">
            <view class="infoLine"><text class="infoLabel">账单日期</text><text>{{ formatDateTime(account.created_at ||
                account.account_date) }}</text></view>
            <view class="infoLine"><text class="infoLabel">操作人员</text><text>{{ operatorLabel(account) }}</text></view>
            <view class="infoLine"><text class="infoLabel">商品数量</text><text>{{ itemCount(account) }}</text></view>
            <view class="infoLine"><text class="infoLabel">账单备注</text><text>{{ account.remark || '—' }}</text></view>
          </view>
        </template>
        <template #aside>
          <view class="accountAmountBox">
            <view class="amountLabel">账单金额</view>
            <view
              :class="['accountAmount', paymentStatus(account) === 1 ? 'accountAmount--paid' : 'accountAmount--unpaid']">
              ¥{{ formatMoney(accountAmount(account)) }}</view>
            <!-- <view class="accountArrow">›</view> -->
          </view>
        </template>
        <template #items>
          <view v-if="account.items?.length" class="itemTable">
            <view class="itemTableHead"><text>商品名称</text><text>数量</text><text>单价</text><text>小计</text></view>
            <view v-for="item in account.items" :key="item.id" class="itemTableRow">
              <text class="itemName">{{ item.product_name || `商品 #${item.product_id || ''}` }}</text>
              <text>{{ item.quantity || 0 }}{{ item.unit || '' }}</text>
              <text>¥{{ formatMoney(item.price) }}</text>
              <text>¥{{ formatMoney(item.amount) }}</text>
            </view>
          </view>
        </template>
        <template #footer>
          <view class="accountCardFoot"><text>共 {{ itemCount(account) }} 件商品</text><text>查看账单详情 <text
                class="footArrow">›</text></text></view>
        </template>
      </BillTicket>
      <view v-if="loadingMore" class="loadMore">正在加载更多…</view>
      <view v-else-if="list.length && !hasMore" class="loadMore">没有更多账单了</view>
    </view>
  </view>

  <view v-if="filterOpen" class="mask" @tap="filterOpen = false">
    <view class="sheet" @tap.stop>
      <view class="sheetHandle" />
      <view class="sheetTitle">筛选账单</view>
      <view class="sheetHint">日期筛选会应用到消费统计与账单列表</view>
      <view class="sheetLabel">支付状态</view>
      <picker mode="selector" :range="['全部账单', '已支付', '未支付']" :value="paymentFilter" @change="onPaymentChange">
        <view class="sheetPicker">{{ paymentFilter === 0 ? '全部账单' : paymentFilter === 1 ? '已支付' : '未支付' }}
          <text>›</text>
        </view>
      </picker>
      <view class="sheetActions">
        <view class="resetBtn" @tap="resetFilter">恢复本月</view>
        <view class="applyBtn" @tap="applyFilter">应用筛选</view>
      </view>
    </view>
  </view>
</view>
</template>

<script lang="ts">
import Taro, { useDidShow, usePullDownRefresh, useReachBottom, useRouter } from '@tarojs/taro'

import { computed, ref } from 'vue'

import LucideIcon from '../../components/LucideIcon.vue'
import BillTicket from '../../components/BillTicket.vue'
import {
  getStoreAccountDetail,
  getStoreAccountStats,
  listStoreAccounts,
  type Member,
  type StoreAccount
} from '../../services/api'
import { formatDateTime } from '../../shared/format'
import { useAuthStore } from '../../stores/auth'

type Preset = 'all' | '7d' | 'month'
type PaymentFilter = 0 | 1 | 2

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function dateString(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function todayString() {
  return dateString(new Date())
}

function monthStartString() {
  const date = new Date()
  date.setDate(1)
  return dateString(date)
}

function daysAgoString(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return dateString(date)
}

function readRouteParam(value: unknown) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export default {
  components: { BillTicket, LucideIcon },
  setup() {
    const auth = useAuthStore()
    const router = useRouter()
    const memberId = Number(router.params?.id || 0)
    const member = ref<Member>({
      id: memberId,
      name: readRouteParam(router.params?.name),
      phone: readRouteParam(router.params?.phone)
    })
    const list = ref<StoreAccount[]>([])
    const stats = ref<Record<string, any>>({})
    const loading = ref(false)
    const loadingMore = ref(false)
    const page = ref(1)
    const pageSize = 10
    const hasMore = ref(true)
    const startDate = ref(monthStartString())
    const endDate = ref(todayString())
    const preset = ref<Preset>('month')
    const paymentFilter = ref<PaymentFilter>(0)
    const filterOpen = ref(false)

    const displayName = computed(() => member.value.name || member.value.phone || `会员 #${memberId}`)
    const displayPhone = computed(() => member.value.phone || '未填写手机号')
    const totalAmount = computed(() => {
      const paid = stats.value.paid_amount
      const unpaid = stats.value.unpaid_amount
      if (paid !== undefined || unpaid !== undefined) {
        return Number(paid || 0) + Number(unpaid || 0)
      }
      return list.value.reduce((sum, item) => sum + accountAmount(item), 0)
    })
    const paidAmount = computed(() => {
      if (stats.value.paid_amount !== undefined) return Number(stats.value.paid_amount || 0)
      return list.value.reduce((sum, item) => sum + (paymentStatus(item) === 1 ? accountAmount(item) : 0), 0)
    })
    const unpaidAmount = computed(() => {
      if (stats.value.unpaid_amount !== undefined) return Number(stats.value.unpaid_amount || 0)
      return Math.max(0, totalAmount.value - paidAmount.value)
    })
    const accountCount = computed(() => Number(stats.value.count ?? list.value.length ?? 0))

    function formatMoney(value: any) {
      const amount = Number(value || 0)
      return Number.isFinite(amount) ? amount.toFixed(2) : '0.00'
    }

    function accountAmount(item: StoreAccount) {
      return Number(item.gross_total_amount ?? item.total_amount ?? item.amount ?? 0)
    }

    function paymentStatus(item: StoreAccount): 1 | 2 {
      return Number(item.payment_status || 1) === 2 ? 2 : 1
    }

    function paymentLabel(item: StoreAccount) {
      return paymentStatus(item) === 2 ? '未支付' : '已支付'
    }

    function accountNo(item: StoreAccount) {
      return item.account_no || item.order_no || `记账 #${item.id}`
    }

    function operatorLabel(item: StoreAccount) {
      return item.operator?.nickname || item.operator?.username || item.operator?.phone || '-'
    }

    function itemCount(item: StoreAccount) {
      if (item.item_count !== undefined) return Number(item.item_count || 0)
      return item.items?.length || 0
    }

    function setPreset(value: Preset, immediate = true) {
      preset.value = value
      if (value === 'all') {
        startDate.value = ''
        endDate.value = ''
      } else if (value === '7d') {
        startDate.value = daysAgoString(6)
        endDate.value = todayString()
      } else {
        startDate.value = monthStartString()
        endDate.value = todayString()
      }
      if (immediate) void refresh(true)
    }

    function onStartDateChange(event: any) {
      const value = String(event?.detail?.value || '').trim()
      if (!value) return
      if (endDate.value && value > endDate.value) {
        Taro.showToast({ title: '开始日期不能晚于结束日期', icon: 'none' })
        return
      }
      preset.value = 'all'
      startDate.value = value
    }

    function onEndDateChange(event: any) {
      const value = String(event?.detail?.value || '').trim()
      if (!value) return
      if (startDate.value && value < startDate.value) {
        Taro.showToast({ title: '结束日期不能早于开始日期', icon: 'none' })
        return
      }
      preset.value = 'all'
      endDate.value = value
    }

    function onPaymentChange(event: any) {
      paymentFilter.value = Number(event?.detail?.value || 0) as PaymentFilter
    }

    function openAccount(item: StoreAccount) {
      Taro.navigateTo({ url: `/pages/accounting/detail?id=${item.id}` })
    }

    async function fillAccountItems(accounts: StoreAccount[]) {
      if (!auth.token) return accounts
      return Promise.all(accounts.map(async (item) => {
        if (Array.isArray(item.items) && item.items.length) return item
        try {
          const detail = await getStoreAccountDetail(auth.token, item.id)
          return { ...item, items: detail.items || [] }
        } catch {
          return item
        }
      }))
    }

    async function refresh(reset = true) {
      if (!auth.token) {
        await Taro.redirectTo({ url: '/pages/login/index' })
        return
      }
      if (!memberId || loading.value || loadingMore.value) return
      if (reset) {
        page.value = 1
        hasMore.value = true
        loading.value = true
      } else {
        if (!hasMore.value) return
        loadingMore.value = true
      }
      try {
        const query = {
          store_id: auth.storeId || undefined,
          member_id: memberId,
          start_date: startDate.value || undefined,
          end_date: endDate.value || undefined,
          payment_status: paymentFilter.value || undefined,
          page: page.value,
          page_size: pageSize
        }
        const [accounts, accountStats] = await Promise.all([
          listStoreAccounts(auth.token, query),
          reset
            ? getStoreAccountStats(auth.token, {
                store_id: auth.storeId || undefined,
                member_id: memberId,
                start_date: startDate.value || undefined,
                end_date: endDate.value || undefined
              })
            : Promise.resolve(stats.value)
        ])
        const filledAccounts = await fillAccountItems(accounts)
        list.value = reset ? filledAccounts : [...list.value, ...filledAccounts]
        stats.value = accountStats
        hasMore.value = accounts.length >= pageSize
        if (hasMore.value) page.value += 1
      } catch (error: any) {
        Taro.showToast({ title: error?.message || '加载失败', icon: 'none' })
      } finally {
        loading.value = false
        loadingMore.value = false
      }
    }

    function applyFilter() {
      filterOpen.value = false
      void refresh(true)
    }

    function resetFilter() {
      setPreset('month', false)
      paymentFilter.value = 0
    }

    useDidShow(() => {
      void refresh(true)
    })

    usePullDownRefresh(async () => {
      await refresh(true)
      Taro.stopPullDownRefresh()
    })

    useReachBottom(() => {
      void refresh(false)
    })

    return {
      Taro,
      member,
      displayName,
      displayPhone,
      list,
      loading,
      loadingMore,
      hasMore,
      startDate,
      endDate,
      preset,
      paymentFilter,
      filterOpen,
      totalAmount,
      paidAmount,
      unpaidAmount,
      accountCount,
      formatMoney,
      formatDateTime,
      accountAmount,
      paymentStatus,
      paymentLabel,
      accountNo,
      operatorLabel,
      itemCount,
      setPreset,
      onStartDateChange,
      onEndDateChange,
      onPaymentChange,
      openAccount,
      applyFilter,
      resetFilter,
      refresh
    }
  }
}
</script>

<style lang="less" src="./index.less"></style>
