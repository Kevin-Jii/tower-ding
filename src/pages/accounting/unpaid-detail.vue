<template>
<view class="page unpaidDetailPage">
  <view class="container unpaidDetailContainer">

    <!-- =========================
           加载状态
      ========================== -->
    <view v-if="loading" class="emptyState">
      <view class="loadingDot"></view>
      <view>正在加载账单…</view>
    </view>

    <!-- =========================
           空状态
      ========================== -->
    <view v-else-if="!member" class="emptyState">
      <view class="emptyIcon">¥</view>
      <view class="emptyTitle">暂无未结账单</view>
      <view class="emptyHint">{{ customerKind === 'other' ? '当前没有其他客户待结算账单' : '当前会员没有待结算消费' }}</view>
    </view>

    <!-- =========================
           页面主体
      ========================== -->
    <template v-else>

      <!-- ==========================================
             会员账单总览
        =========================================== -->
      <view class="customerHero">

        <view class="heroTop">

          <view class="heroCustomer">

            <view class="heroLabel">
              {{ customerKind === 'other' ? '其他客户账单' : '会员账单' }}
            </view>

            <view class="heroName">
              {{
              customerKind === 'other'
              ? member.name
              : (member.name || member.phone || `会员 #${member.id}`)
              }}
            </view>

            <view v-if="member.phone" class="heroPhone">
              {{ member.phone }}
            </view>

          </view>

          <!-- 账单数量 -->
          <view class="heroCount">

            <view class="heroCountNumber">
              {{ accounts.length }}
            </view>

            <view class="heroCountLabel">
              笔未结
            </view>

          </view>

        </view>


        <view class="heroDivider"></view>


        <view class="heroBottom">

          <view class="heroAmountBox">

            <view class="heroAmountLabel">
              待结账金额
            </view>

            <view class="heroAmount">
              ¥ {{ formatMoney(totalAmount) }}
            </view>

          </view>

          <button class="heroShareButton" :loading="sharing" :disabled="sharing" aria-label="分享账单" @tap="shareBills">
            <LucideIcon name="share" color="#2563EB" :size="22" :stroke-width="2.2" />
          </button>

        </view>

      </view>


      <!-- ==========================================
             消费记录标题
        =========================================== -->
      <view class="recordHeader">

        <view class="recordHeaderMain">

          <view class="recordTitle">
            消费记录
          </view>

          <view class="recordSubtitle">
            以下为全部未结账单
          </view>

        </view>

        <view class="recordCount">
          {{ accounts.length }} 笔
        </view>

      </view>


      <!-- ==========================================
             账单列表
        =========================================== -->
      <view class="billList">

        <view v-for="(account, accountIndex) in accounts" :key="account.id" class="billCard">

          <!-- ===============================
                 左侧日期
            ================================= -->
          <view class="billDateBlock">

            <view class="billDate">
              {{ formatBillDate(
              account.created_at ||
              account.account_date
              ) }}
            </view>

            <view class="billTime">
              {{ formatBillTime(
              account.created_at ||
              account.account_date
              ) }}
            </view>

            <view class="billIndex">
              NO.{{
              String(accountIndex + 1).padStart(2, '0')
              }}
            </view>

          </view>


          <!-- ===============================
                 账单主体
            ================================= -->
          <view class="billBody">

            <!-- 账单标题 -->
            <view class="billTop">

              <view class="billTitleBox">

                <view class="billTitle">
                  {{ getBillTitle(account) }}
                </view>

                <view class="billDateText">
                  {{
                  formatFullBillDate(
                  account.created_at ||
                  account.account_date
                  )
                  }}
                </view>

              </view>

              <view class="billTotal">
                ¥ {{ formatMoney(
                accountAmount(account)
                ) }}
              </view>

            </view>


            <!-- ===============================
                   商品列表
              ================================= -->
            <view v-if="account.items?.length" class="billProducts">

              <view v-for="(item, itemIndex) in account.items" :key="item.id || itemIndex" class="billProduct">

                <view class="productInfo">

                  <view class="productName">
                    {{
                    item.product_name ||
                    `商品 #${item.product_id || '-'}`
                    }}
                  </view>

                  <view class="productDesc">

                    <text>
                      {{ formatQuantity(item.quantity) }}
                      {{ item.unit || '项' }}
                    </text>

                    <text v-if="item.spec">
                      · {{ item.spec }}
                    </text>

                  </view>

                  <!-- 客户备注，如果有 -->
                  <view v-if="item.remark" class="productRemark">
                    {{ item.remark }}
                  </view>

                </view>


                <view class="productPrice">
                  ¥ {{ formatMoney(
                  itemAmount(item)
                  ) }}
                </view>

              </view>

            </view>


            <!-- 无商品 -->
            <view v-else class="billEmpty">
              暂无商品明细
            </view>


            <!-- ===============================
                   单笔账单底部
              ================================= -->
            <view class="billFooter">

              <view class="billFooterLeft">
                共 {{ account.items?.length || 0 }} 项商品
              </view>

              <view class="billFooterRight">
                未结账
              </view>

            </view>

          </view>

        </view>

      </view>


    </template>


    <!-- ==========================================
           隐藏 Canvas
      =========================================== -->
    <canvas id="billShareCanvas" type="2d" class="shareCanvas" />

  </view>
</view>
</template>

<script setup lang="ts">
import { useDidShow, useRouter } from "@tarojs/taro";

import { computed, ref } from "vue";

import {
  getMemberUnsettledAccounts,
  listStoreAccounts,
  type MemberUnsettledAccountGroup,
  type StoreAccount,
} from "../../services/api";

import { useAuthStore } from "../../stores/auth";
import LucideIcon from "../../components/LucideIcon.vue";

import { toastError } from "../../shared/feedback";
import { formatMoney, formatQuantity } from "../../shared/format";

import {
  accountAmount,
  formatBillDate,
  formatBillTime,
  formatDateTimeSafe,
  formatFullBillDate,
  getBillTitle,
  itemAmount,
} from "./bill-format";
import { useBillShare } from "./use-bill-share";

const auth = useAuthStore();

const router = useRouter();

const memberId = Number(router.params?.member_id || 0);

const customerKind = String(router.params?.customer_kind || "member");

const otherOrderNo = decodeURIComponent(String(router.params?.order_no || "")).trim();

const otherAccountId = Number(router.params?.account_id || 0);

// ==========================================
// 状态
// ==========================================

const member = ref<MemberUnsettledAccountGroup | null>(null);

const loading = ref(false);

// ==========================================
// 计算属性
// ==========================================

const accounts = computed(() => {
  return member.value?.unsettled_accounts || [];
});

const totalAmount = computed(() => {
  return accounts.value.reduce((sum, account) => {
    return sum + accountAmount(account);
  }, 0);
});

const totalItemCount = computed(() => {
  return accounts.value.reduce((sum, account) => {
    return sum + (account.items?.length || 0);
  }, 0);
});

const { sharing, shareBills } = useBillShare({
  member,
  accounts,
  totalAmount,
  totalItemCount,
});

// ==========================================
// 加载数据
// ==========================================

async function refresh() {
  if (!auth.token) {
    return;
  }

  loading.value = true;

  try {
    if (customerKind === "other") {
      const rows: StoreAccount[] = [];
      const pageSize = 100;
      let currentPage = 1;
      while (true) {
        const pageRows = await listStoreAccounts(auth.token, {
          store_id: auth.storeId || undefined,
          payment_status: 2,
          page: currentPage,
          page_size: pageSize,
        });
        rows.push(...pageRows);
        if (pageRows.length < pageSize) break;
        currentPage += 1;
      }
      const otherAccounts = rows.filter((account) => {
        const baseMatch = !account.is_canceled &&
          !Number(account.member_id || account.member?.id || 0) &&
          account.source_type !== "b2b_supply_order";
        if (!baseMatch) return false;
        if (otherOrderNo) return String(account.order_no || "").trim() === otherOrderNo;
        return otherAccountId > 0 && Number(account.id) === otherAccountId;
      });
      const groupName = otherOrderNo
        ? `订单 ${otherOrderNo}`
        : (otherAccounts[0]?.account_no || `账单 #${otherAccountId}`);
      member.value = otherAccounts.length ? {
        id: -Number(otherAccounts[0].id),
        name: groupName,
        unsettled_amount: otherAccounts.reduce((sum, account) => sum + accountAmount(account), 0),
        unsettled_accounts: otherAccounts,
      } : null;
      return;
    }

    if (!memberId) {
      member.value = null;
      return;
    }

    const groups = await getMemberUnsettledAccounts(auth.token, {
      store_id: auth.storeId || undefined,
      member_id: memberId,
    });

    member.value =
      groups.find((item) => Number(item.id) === memberId) ||
      groups[0] ||
      null;
  } catch (err) {
    toastError(err, "加载账单失败");
  } finally {
    loading.value = false;
  }
}

// ==========================================
// 页面显示
// ==========================================

useDidShow(() => {
  void refresh();
});

// ==========================================
// 返回
// ==========================================

const formatDateTime = formatDateTimeSafe;
</script>

<style lang="less" src="./unpaid-detail.less"></style>
