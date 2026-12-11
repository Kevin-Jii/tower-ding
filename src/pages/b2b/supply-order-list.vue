<template>
<view class="page supplyOrderPage">
  <view class="container supplyOrderContainer">
    <view class="pageHeader">
      <view class="pageHeading">
        <view class="title">{{ customerName || '全部客户' }}</view>
        <view class="pageSummary">
          <text>供货单</text>
          <text v-if="!loading"> · 共 {{ orders.length }} 笔</text>
        </view>
      </view>
      <view class="createButton" hover-class="createButton--pressed" @tap="openCreate">
        <LucideIcon name="package-plus" color="#ffffff" :size="18" :stroke-width="2" />
        <text>新增</text>
      </view>
    </view>

    <view class="orderList">
      <template v-if="loading">
        <view v-for="i in 3" :key="i" class="orderSkeleton" aria-hidden="true">
          <view class="skeletonLine skeletonLine--title" />
          <view class="skeletonLine skeletonLine--amount" />
          <view class="skeletonLine skeletonLine--meta" />
          <view class="skeletonStatusRow">
            <view class="skeletonPill" />
            <view class="skeletonPill" />
          </view>
        </view>
      </template>

      <view v-else-if="!orders.length" class="emptyState">
        <view class="emptyIcon">
          <LucideIcon name="file-text" color="#596579" :size="28" :stroke-width="1.8" />
        </view>
        <view class="emptyTitle">暂无供货单</view>
        <view class="emptyDescription">创建第一笔供货记录后，可在这里跟进配送和收款状态。</view>
        <view class="emptyButton" hover-class="emptyButton--pressed" @tap="openCreate">新增供货单</view>
      </view>

      <view
        v-for="o in orders"
        v-else
        :key="o.id"
        class="orderCard"
        hover-class="orderCard--pressed"
        :hover-stay-time="80"
        @tap="openDetail(o.id)"
      >
        <view class="orderTop">
          <view class="orderIdentity">
            <view class="orderNumber">{{ o.order_no || `供货单 #${o.id}` }}</view>
            <view class="orderMeta">
              <text v-if="!customerName">{{ o.customer_name || o.customer?.name || '-' }} · </text>
              <text>{{ formatDate(o.order_date || o.created_at) }}</text>
            </view>
          </view>
          <view class="orderAmount">¥{{ formatMoney(o.total_amount) }}</view>
        </view>

        <view class="orderStatusRow">
          <view class="statusGroup">
            <view :class="['statusTag', `statusTag--${paymentTone(o.payment_status)}`]">
              {{ paymentLabel(o.payment_status) }}
            </view>
            <view :class="['statusTag', `statusTag--${deliveryTone(o.delivery_status)}`]">
              {{ deliveryLabel(o.delivery_status) }}
            </view>
          </view>
          <view class="detailLink">明细 <text class="detailArrow">›</text></view>
        </view>

        <view v-if="hasAvailableActions(o)" class="orderActions" @tap.stop>
          <view
            v-if="canMarkDelivered(o)"
            :class="['actionButton', 'actionButton--primary', actionLoading ? 'actionButton--disabled' : '']"
            hover-class="actionButton--pressed"
            @tap="markDelivered(o)"
          >
            {{ isActionLoading(o, 'delivery') ? '处理中…' : '确认配送' }}
          </view>
          <view
            v-if="canMarkPaid(o)"
            :class="['actionButton', 'actionButton--secondary', actionLoading ? 'actionButton--disabled' : '']"
            hover-class="actionButton--pressed"
            @tap="markPaid(o)"
          >
            {{ isActionLoading(o, 'payment') ? '处理中…' : '确认收款' }}
          </view>
        </view>
      </view>
    </view>
  </view>
</view>
</template>

<script lang="ts">
import Taro, { useDidShow, usePullDownRefresh, useRouter } from '@tarojs/taro'


import { ref } from 'vue'


import LucideIcon from '../../components/LucideIcon.vue'


import {
  listB2BSupplyOrders,
  updateB2BSupplyOrderDeliveryStatus,
  updateB2BSupplyOrderPaymentStatus,
  type B2BSupplyOrder
} from '../../services/api'


import { useAuthStore } from '../../stores/auth'

export default {
  components: { LucideIcon },
  setup() {
    const auth = useAuthStore()
    
    
    const router = useRouter()
    
    
    const customerId = Number(router.params?.customer_id || 0)
    
    
    const customerName = decodeURIComponent(String(router.params?.customer_name || ''))
    
    
    const orders = ref<B2BSupplyOrder[]>([])
    
    
    const loading = ref(false)


    const actionLoading = ref('')
    
    
    
    function formatMoney(v: any) {
      const n = Number(v || 0)
      return Number.isFinite(n) ? n.toFixed(2) : '0.00'
    }
    
    
    
    function formatDate(v?: string) {
      if (!v) return '-'
      return String(v).slice(0, 10)
    }
    
    
    
    function paymentLabel(v?: number) {
      if (Number(v) === 3) return '已收款'
      if (Number(v) === 2) return '部分收款'
      return '未收款'
    }
    
    
    
    function deliveryLabel(v?: number) {
      if (Number(v) === 2) return '已配送'
      if (Number(v) === 3) return '已取消'
      return '待配送'
    }



    function paymentTone(v?: number) {
      if (Number(v) === 3) return 'success'
      if (Number(v) === 2) return 'warning'
      return 'pending'
    }



    function deliveryTone(v?: number) {
      if (Number(v) === 2) return 'success'
      if (Number(v) === 3) return 'cancelled'
      return 'pending'
    }
    
    
    
    function canMarkDelivered(row: B2BSupplyOrder) {
      return Number(row.delivery_status) !== 2 && Number(row.delivery_status) !== 3
    }



    function canMarkPaid(row: B2BSupplyOrder) {
      return Number(row.payment_status) !== 3
    }



    function hasAvailableActions(row: B2BSupplyOrder) {
      return canMarkDelivered(row) || canMarkPaid(row)
    }



    function isActionLoading(row: B2BSupplyOrder, action: 'delivery' | 'payment') {
      return actionLoading.value === `${action}:${row.id}`
    }
    
    
    
    async function refresh() {
      if (!auth.token) {
        Taro.redirectTo({ url: '/pages/login/index' })
        return
      }
      loading.value = true
      try {
        orders.value = await listB2BSupplyOrders(auth.token, {
          store_id: auth.storeId || undefined,
          customer_id: customerId || undefined,
          page: 1,
          page_size: 50
        })
      } catch (err: any) {
        orders.value = []
        Taro.showToast({ title: err?.message || '加载供货单失败', icon: 'none' })
      } finally {
        loading.value = false
      }
    }
    
    
    
    async function markDelivered(row: B2BSupplyOrder) {
      if (!auth.token || actionLoading.value || !canMarkDelivered(row)) return
      actionLoading.value = `delivery:${row.id}`
      try {
        await updateB2BSupplyOrderDeliveryStatus(auth.token, row.id, { delivery_status: 2 })
        await refresh()
      } catch (err: any) {
        Taro.showToast({ title: err?.message || '操作失败', icon: 'none' })
      } finally {
        actionLoading.value = ''
      }
    }
    
    
    
    async function markPaid(row: B2BSupplyOrder) {
      if (!auth.token || actionLoading.value || !canMarkPaid(row)) return
      actionLoading.value = `payment:${row.id}`
      try {
        await updateB2BSupplyOrderPaymentStatus(auth.token, row.id, {
          payment_status: 3,
          paid_amount: Number(row.total_amount || 0)
        })
        await refresh()
      } catch (err: any) {
        Taro.showToast({ title: err?.message || '操作失败', icon: 'none' })
      } finally {
        actionLoading.value = ''
      }
    }
    
    
    
    function openCreate() {
      Taro.navigateTo({ url: `/pages/b2b/supply-order-form${customerId ? `?customer_id=${customerId}` : ''}` })
    }
    
    
    
    function openDetail(id: number) {
      Taro.navigateTo({ url: `/pages/b2b/supply-order-detail?id=${id}` })
    }
    
    
    
    useDidShow(() => refresh())
    
    
    
    usePullDownRefresh(async () => {
      await refresh()
      Taro.stopPullDownRefresh()
    })

    return {
      Taro,
      useDidShow,
      usePullDownRefresh,
      useRouter,
      ref,
      LucideIcon,
      listB2BSupplyOrders,
      updateB2BSupplyOrderDeliveryStatus,
      updateB2BSupplyOrderPaymentStatus,
      useAuthStore,
      auth,
      router,
      customerId,
      customerName,
      orders,
      loading,
      actionLoading,
      formatMoney,
      formatDate,
      paymentLabel,
      deliveryLabel,
      paymentTone,
      deliveryTone,
      canMarkDelivered,
      canMarkPaid,
      hasAvailableActions,
      isActionLoading,
      refresh,
      markDelivered,
      markPaid,
      openCreate,
      openDetail,
    }
  }
}
</script>

<style lang="less" src="./supply-order-list.less"></style>
