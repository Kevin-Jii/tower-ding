<template>
<view class="page">
    <view class="container">
      <view class="eyebrow">B2B模块</view>
      <view class="title">新增供货单</view>

      <view class="card createCard">
        <view class="formTitle">供货信息</view>
        <picker mode="selector" :range="customerOptions" range-key="label" :value="customerIndex" @change="onCustomerChange">
          <view class="pickerFake">{{ selectedCustomerLabel }} <text>›</text></view>
        </picker>
        <picker mode="date" fields="day" :value="orderDate" :end="todayDate" @change="onOrderDateChange">
          <view class="pickerFake">
            <text>供货日期：{{ orderDate }}</text>
            <text>›</text>
          </view>
        </picker>

        <view class="lineSection">
          <view class="lineSectionHead">
            <view class="lineSectionTitle">商品明细</view>
            <view class="lineAddBtn" @tap="addLine">+ 添加商品</view>
          </view>
          <view v-if="customerId && !visiblePrices.length" class="lineHint">该客户暂无可用供货价</view>
          <view v-for="(line, idx) in lines" :key="idx" class="orderLine">
            <view class="orderLineHead">
              <view class="orderLineTitle">商品 {{ idx + 1 }}</view>
              <view v-if="lines.length > 1" class="orderLineRemove" @tap="removeLine(idx)">删除</view>
            </view>
            <picker mode="selector" :range="priceOptions" range-key="label" :value="linePriceIndex(line)" @change="onLinePriceChange(idx, $event)">
              <view class="pickerFake">{{ linePriceLabel(line) }} <text>›</text></view>
            </picker>
            <view v-if="selectedLinePrice(line)" class="readonlyPrice">
              <view>
                <view class="readonlyLabel">供货价</view>
                <view class="readonlyValue">¥{{ formatMoney(selectedLinePrice(line)?.supply_price) }}</view>
              </view>
              <view>
                <view class="readonlyLabel">起订数量</view>
                <view class="readonlyValue">{{ selectedLinePrice(line)?.min_quantity ?? 1 }}</view>
              </view>
            </view>
            <input class="input mt" type="digit" :value="line.quantity" placeholder="数量" @input="onLineQtyInput(idx, $event)" />
          </view>
        </view>

        <view class="readonlyPrice orderTotal">
          <view>
            <view class="readonlyLabel">商品合计</view>
            <view class="readonlyValue">¥{{ formatMoney(orderTotalAmount) }}</view>
          </view>
          <view>
            <view class="readonlyLabel">商品数量</view>
            <view class="readonlyValue">{{ lines.length }} 项</view>
          </view>
        </view>
        <input class="input mt" type="digit" :value="paidAmount" placeholder="已收金额" @input="onPaidInput" />
        <input class="input mt" :value="remark" placeholder="备注（选填）" @input="onRemarkInput" />
        <view :class="['btn', 'mt', saving ? 'btn--disabled' : '']" @tap="submitOrder">
          {{ saving ? '提交中…' : '提交供货单' }}
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import Taro, { useDidShow, useRouter } from "@tarojs/taro";
import { computed, ref } from "vue";

import {
  createB2BSupplyOrder,
  listB2BCustomers,
  listB2BPrices,
  type B2BCustomer,
} from "../../services/api";

import { useAuthStore } from "../../stores/auth";

import { toast, toastError, toastSuccess } from "../../shared/feedback";
import { formatDateValue, formatMoney, moneyInputValue } from "../../shared/format";
import type { ValueChangeEvent } from "../../shared/ui";

import { useCustomerPrices } from "./use-customer-prices";
import { useSupplyOrderLines } from "./use-supply-order-lines";

const auth = useAuthStore();
const router = useRouter();

// =========================
// 基础状态
// =========================

const initialCustomerId = Number(router.params?.customer_id || 0);

const todayDate = formatDateValue(new Date());

const orderDate = ref(todayDate);

const customers = ref<B2BCustomer[]>([]);

const customerId = ref(initialCustomerId);

const paidAmount = ref("");
const remark = ref("");

const saving = ref(false);

// =========================
// 客户
// =========================

const customerOptions = computed(() =>
  customers.value.map((customer) => ({
    label: customer.name || `客户 #${customer.id}`,

    value: Number(customer.id),
  })),
);

const customerIndex = computed(() => {
  const index = customerOptions.value.findIndex(
    (item) => Number(item.value) === Number(customerId.value),
  );

  return index >= 0 ? index : 0;
});

const selectedCustomerLabel = computed(() => {
  return customerOptions.value[customerIndex.value]?.label || "请选择客户";
});

const selectedCustomer = computed(() => {
  return (
    customers.value.find(
      (customer) =>
        Number(customer.id || 0) === Number(customerId.value || 0),
    ) || null
  );
});

// =========================
// 供货价与商品明细
// =========================

const {
  prices,
  customerPrices,
  priceOptions,
  selectedLinePrice,
  linePriceIndex,
  linePriceLabel,
} = useCustomerPrices({ selectedCustomer });

const {
  lines,
  resetLines,
  addLine,
  removeLine,
  onLinePriceChange,
  onLineQtyInput,
  orderTotalAmount,
} = useSupplyOrderLines({ selectedLinePrice, priceOptions });

// =========================
// 客户切换
// =========================

function onCustomerChange(event: ValueChangeEvent<number>) {
  const index = Number(event?.detail?.value ?? 0);

  const option = customerOptions.value[index];

  customerId.value = Number(option?.value || 0);

  // 切换客户后必须清空商品
  // 防止旧客户的 price_id
  // 继续残留
  resetLines();
}

// =========================
// 日期
// =========================

function onOrderDateChange(event: ValueChangeEvent) {
  orderDate.value = String(event?.detail?.value || todayDate);
}

// =========================
// 已收金额
// =========================

function onPaidInput(event: ValueChangeEvent) {
  paidAmount.value = moneyInputValue(event);
}

// =========================
// 备注
// =========================

function onRemarkInput(event: ValueChangeEvent) {
  remark.value = String(event?.detail?.value || "");
}

// =========================
// 加载数据
// =========================

async function refresh() {
  if (!auth.token) {
    Taro.redirectTo({
      url: "/pages/login/index",
    });

    return;
  }

  try {
    const [customerList, priceList] = await Promise.all([
      listB2BCustomers(auth.token, {
        store_id: auth.storeId || undefined,

        status: 1,

        page: 1,

        page_size: 100,
      }),

      listB2BPrices(auth.token, {
        store_id: auth.storeId || undefined,

        page: 1,

        page_size: 100,
      }),
    ]);

    customers.value = customerList;

    prices.value = priceList;

    const hasSelectedCustomer = customers.value.some(
      (customer) => Number(customer.id || 0) === Number(customerId.value),
    );

    if (customers.value.length && !hasSelectedCustomer) {
      customerId.value = Number(customers.value[0]?.id || 0);

      resetLines();
    }

    if (!customers.value.length) {
      customerId.value = 0;
      resetLines();
    }
  } catch (error) {
    toastError(error, "加载失败");
  }
}

// =========================
// 提交供货单
// =========================

interface SupplyOrderItemPayload {
  product_id?: number;
  unit_spec_id?: number;
  quantity: number;
  supply_price?: number;
  remark: string;
}

async function submitOrder() {
  if (!auth.token || saving.value) {
    return;
  }

  // 客户
  if (!customerId.value) {
    toast("请选择客户");

    return;
  }

  // 日期
  if (!orderDate.value) {
    toast("请选择供货日期");

    return;
  }

  // 价格
  if (!customerPrices.value.length) {
    toast("该客户暂无可用供货价");

    return;
  }

  const items: SupplyOrderItemPayload[] = [];

  // 校验商品
  for (let index = 0; index < lines.value.length; index += 1) {
    const line = lines.value[index];

    const price = selectedLinePrice(line);

    if (!price) {
      toast(`请选择商品 ${index + 1} 的供货价`);

      return;
    }

    const quantity = Number(line.quantity || 0);

    if (!(quantity > 0)) {
      toast(`请填写商品 ${index + 1} 的数量`);

      return;
    }

    items.push({
      product_id: price.product_id,

      unit_spec_id: price.unit_spec_id,

      quantity,

      supply_price: price.supply_price,

      remark: "",
    });
  }

  if (!items.length) {
    toast("请至少添加一个商品");

    return;
  }

  saving.value = true;

  try {
    await createB2BSupplyOrder(auth.token, {
      store_id: auth.storeId || undefined,

      customer_id: customerId.value,

      order_date: orderDate.value,

      paid_amount: Number(paidAmount.value || 0),

      remark: remark.value.trim(),

      items,
    });

    toastSuccess("已提交");

    setTimeout(() => {
      Taro.navigateBack().catch(() =>
        Taro.redirectTo({
          url: "/pages/b2b/supply-orders",
        }),
      );
    }, 400);
  } catch (error) {
    toastError(error, "保存失败");
  } finally {
    saving.value = false;
  }
}

// =========================
// 页面显示
// =========================

useDidShow(() => {
  refresh();
});

// =========================
// 暴露给模板
// =========================

const visiblePrices = customerPrices;
</script>

<style lang="less" src="./supply-orders.less"></style>
