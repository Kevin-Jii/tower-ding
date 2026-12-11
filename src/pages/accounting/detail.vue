<template>
<view class="page accountingDetailPage">
  <view class="container accountingDetailContainer">
    <view class="hero card">
      <view v-if="detail?.is_read_only || detail?.source_type === 'b2b_supply_order'" class="sourceBadge">B2B 供货 · 只读账单
      </view>
      <view
        :class="['paymentBadge', Number(detail?.payment_status) === 1 ? 'paymentBadge--done' : 'paymentBadge--pending']">
        {{ paymentStatusLabel }}</view>
      <view class="heroLabel">记账编号</view>
      <view class="heroTitle">{{ detail?.account_no || detail?.order_no || `记账 #${id}` }}</view>
      <view class="heroSub">{{ detail?.store?.name || '当前门店' }}</view>
      <view class="heroAmount">¥ {{ formatMoney(displayTotalAmount) }}</view>
      <view class="heroMetrics">
        <view class="heroMetric">
          <view class="heroMetricLabel">抹零金额</view>
          <view class="heroMetricValue">¥{{ formatMoney(detail?.round_amount) }}</view>
        </view>
        <view class="heroMetric">
          <view class="heroMetricLabel">其他支出</view>
          <view class="heroMetricValue">¥{{ formatMoney(detail?.other_expense_amount) }}</view>
        </view>
        <view class="heroMetric">
          <view class="heroMetricLabel">跑腿费用</view>
          <view class="heroMetricValue heroMetricValue--accent">¥{{ formatMoney(detail?.errand_fee) }}</view>
        </view>
        <view class="heroMetric">
          <view class="heroMetricLabel">赠酒</view>
          <view class="heroMetricValue">{{ giftWineText }}</view>
        </view>
      </view>
    </view>

    <view class="card">
      <view class="sectionHead">
        <view class="sectionTitle">商品明细</view>
        <view class="sectionTip">{{ detail?.items?.length || 0 }} 项</view>
      </view>
      <view v-if="detail?.items?.length">
        <view v-for="item in detail?.items || []" :key="item.id" class="itemRow">
          <view class="itemTop">
            <view>
              <view class="itemTitle">{{ item.product_name || `商品 #${item.product_id}` }}</view>
              <view class="itemMeta">
                {{ formatQty(item.quantity) }} {{ item.unit || '' }}
                <text v-if="item.spec"> · {{ item.spec }}</text>
                <text> · 单价 ¥ {{ formatMoney(item.price) }}/{{ item.unit || '-' }}</text>
              </view>
            </view>
            <view class="itemAmount">¥ {{ formatMoney(item.amount) }}</view>
          </view>
          <view v-if="item.remark" class="itemRemark">{{ item.remark }}</view>
        </view>
      </view>
      <view v-else class="empty">暂无明细数据</view>
    </view>

    <view class="card summary">
      <view class="sectionHead">
        <view class="sectionTitle">基础信息</view>
      </view>
      <view class="flexInfo">
        <view class="flexInfoItem">
          <view class="k">订单号</view>
          <view class="v">{{ detail?.order_no || detail?.account_no || '-' }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">渠道</view>
          <view class="v">{{ channelLabel(detail?.channel) }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">门店</view>
          <view class="v">{{ detail?.store?.name || detail?.store?.id || '-' }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">赠酒成本</view>
          <view class="v">¥ {{ formatMoney(detail?.gift_wine_cost_amount) }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">操作人</view>
          <view class="v">{{ operatorName }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">赠酒</view>
          <view class="v">{{ giftWineText }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">操作时间</view>
          <view class="v">{{ formatDateTime(detail?.created_at) }}</view>
        </view>
        <view class="flexInfoItem">
          <view class="k">标签</view>
          <view class="v">{{ detail?.tag_name || '-' }}</view>
        </view>
        <view class="flexInfoItem flexInfoItem--full">
          <view class="k">记账日期</view>
          <view class="v">{{ formatDate(detail?.account_date || detail?.created_at) }}</view>
        </view>
      </view>
    </view>

    <view class="remarkLine">
      <view class="remarkLabel">账单备注</view>
      <view class="remarkValue">{{ detail?.remark || '无' }}</view>
    </view>

    <view class="detailBottomBar">
      <view class="shareButton" @tap="shareBill">
        <LucideIcon name="share-2" color="#246fe5" :size="20" :stroke-width="2" />
        <text>{{ sharing ? '生成中…' : '分享账单' }}</text>
      </view>
      <view class="againButton" @tap="againAccount">
        <LucideIcon name="plus-circle" color="#ffffff" :size="20" :stroke-width="2" />
        <text>再次记账</text>
      </view>
    </view>

    <canvas id="shareCanvas" type="2d" canvas-id="shareCanvas" class="shareCanvas" />

  </view>
</view>
</template>

<script setup lang="ts">
import Taro, { useDidShow, useRouter } from "@tarojs/taro";

import { computed, ref } from "vue";

import {
  getStoreAccountDetail,
  listDictDataByTypeCode,
  type StoreAccount,
} from "../../services/api";

import { useAuthStore } from "../../stores/auth";
import LucideIcon from "../../components/LucideIcon.vue";

import { toastError } from "../../shared/feedback";
import { mapDict } from "../../shared/dict";
import { formatDateTime, formatMoney, formatDate, formatQuantityFixed as formatQty } from "../../shared/format";

import { useDetailShare } from "./use-detail-share";

const auth = useAuthStore();
const router = useRouter();
const id = Number(router.params?.id || 0);
const detail = ref<StoreAccount | null>(null);
const channelDict = ref<Record<string, string>>({});
const operatorName = computed(() => {
  const operator = detail.value?.operator;
  return operator?.nickname || operator?.username || operator?.phone || "-";
});

const displayTotalAmount = computed(() => {
  const item = detail.value;
  if (!item) return 0;
  return item.gross_total_amount ?? item.total_amount ?? item.amount;
});

const giftWineText = computed(() => {
  const item = detail.value;
  if (Number(item?.is_gift_wine || 0) !== 1) return "否";
  const name =
    String(item?.gift_wine_product_name || "").trim() ||
    (item?.gift_wine_product_id
      ? `商品 #${item.gift_wine_product_id}`
      : "赠酒商品");
  return `${name} ${formatQty(item?.gift_wine_quantity)} ${item?.gift_wine_unit || ""}`.trim();
});

const paymentStatusLabel = computed(() => {
  if (Number(detail.value?.payment_status) === 1) return "已完成";
  return Number(detail.value?.payment_status) === 2 ? "待结账" : "处理中";
});

const { sharing, shareBill } = useDetailShare({
  detail,
  id,
  displayTotalAmount,
});

function againAccount() {
  Taro.navigateTo({ url: "/pages/accounting/create" });
}

function channelLabel(channel?: string) {
  const code = String(channel || "").trim();
  if (!code) return "-";
  return channelDict.value[code] || code;
}

async function loadChannelDict() {
  if (!auth.token) return;
  try {
    const rows = await listDictDataByTypeCode(auth.token, "sales_channel");
    channelDict.value = mapDict(rows);
  } catch {
    channelDict.value = {};
  }
}

async function refresh() {
  if (!auth.token || !id) return;
  try {
    const data = await getStoreAccountDetail(auth.token, id);
    detail.value = data;
  } catch (err) {
    toastError(err, "加载失败");
  }
}

useDidShow(() => {
  void Promise.all([refresh(), loadChannelDict()]);
});
</script>

<style lang="less" src="./detail.less"></style>
