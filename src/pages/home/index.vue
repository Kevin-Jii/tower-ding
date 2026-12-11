<template>
<view class="page">
    <view class="home">
      <view class="hero" :style="heroStyle">
        <view class="heroText" @tap.stop="toggleUserMenu">
          <view class="brandRow">
            <view class="brand">Tower 中台</view>
            <view :class="['brandChevron', userMenuOpen ? 'brandChevron--open' : '']" />
          </view>
          <view class="greeting">{{ greeting }}，{{ userName }}</view>
        </view>
        <view class="notificationBtn" :style="notificationStyle" @tap="openNotifications">
          <LucideIcon name="bell-ring" color="#102039" :size="25" :stroke-width="1.8" />
          <view v-if="hasNotification" class="notificationDot" />
        </view>
      </view>

      <view v-if="userMenuOpen" class="userMenuDismiss" @tap="closeUserMenu" @touchmove.stop.prevent="noopTouchMove" />
      <view v-if="userMenuOpen" class="userMenu" :style="userMenuStyle" @tap.stop @touchmove.stop>
        <view class="userMenuIdentity">
          <view class="userMenuAvatar">{{ initials }}</view>
          <view class="userMenuMeta">
            <view class="userMenuName">{{ userName }}</view>
            <view class="userMenuPhone">{{ maskedCurrentPhone }}</view>
          </view>
        </view>
        <view class="userMenuDivider" />
        <view class="userMenuItem" @tap="openProfileEditor">
          <view class="userMenuIcon userMenuIcon--blue">
            <LucideIcon name="pencil" color="#2d72dc" :size="19" :stroke-width="2" />
          </view>
          <view class="userMenuItemText">
            <view class="userMenuItemTitle">修改用户信息</view>
            <view class="userMenuItemSub">昵称和登录密码</view>
          </view>
          <view class="userMenuArrow">›</view>
        </view>
        <view class="userMenuItem" @tap="openAccountSheet">
          <view class="userMenuIcon userMenuIcon--purple">
            <LucideIcon name="users-round" color="#6658dc" :size="20" :stroke-width="2" />
          </view>
          <view class="userMenuItemText">
            <view class="userMenuItemTitle">快捷切换账号</view>
            <view class="userMenuItemSub">{{ rememberedAccountHint }}</view>
          </view>
          <view class="userMenuArrow">›</view>
        </view>
        <view class="userMenuItem" @tap="go('/pages/mine/index')">
          <view class="userMenuIcon">
            <LucideIcon name="user-round" color="#516176" :size="20" :stroke-width="2" />
          </view>
          <view class="userMenuItemText">
            <view class="userMenuItemTitle">账号与设置</view>
          </view>
          <view class="userMenuArrow">›</view>
        </view>
      </view>

      <view class="panel overviewPanel">
        <view class="panelTitle">经营数据概览</view>
        <view class="overviewGrid">
          <view class="overviewItem" @tap="go('/pages/accounting/index')">
            <view class="overviewMain">
              <view>
                <view class="metricLabel">今日销售额</view>
                <view class="metricValue">¥{{ formatMoney(totalTurnoverAmount) }}</view>
              </view>
              <view class="metricIcon metricIcon--sales">
                <LucideIcon name="chart-column-increasing" color="#287fe5" :size="15" />
              </view>
            </view>
          </view>

          <view class="overviewItem" @tap="go('/pages/accounting/unpaid')">
            <view class="overviewMain">
              <view>
                <view class="metricLabel">待支付订单</view>
                <view class="metricValue">{{ unpaidCount }}</view>
              </view>
              <view class="metricIcon metricIcon--payment">
                <LucideIcon name="receipt-text" color="#697789" :size="15" />
              </view>
            </view>
          </view>

          <view class="overviewItem" @tap="go('/pages/inventory/stock-list')">
            <view class="overviewMain">
              <view>
                <view class="metricLabel warningLabel">
                  库存预警
                  <text v-if="lowStockCount > 0" class="warningDot" />
                </view>
                <view class="metricValue metricValue--danger">{{ lowStockCount }}</view>
              </view>
              <view class="metricIcon metricIcon--stock">
                <LucideIcon name="bell-ring" color="#ff3f48" :size="15" />
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="panel">
        <view class="panelTitle">快捷操作</view>
        <view class="actionGrid">
          <view v-for="item in quickActions" :key="item.title" class="actionCard" @tap="go(item.url)">
            <view :class="['actionIcon', `actionIcon--${item.tone}`]">
              <LucideIcon :name="item.icon" :color="item.color" :size="30" :stroke-width="1.75" />
            </view>
            <view class="actionTitle">{{ item.title }}</view>
          </view>
        </view>
      </view>

      <view class="panel businessPanel">
        <view class="panelTitle">业务管理</view>
        <swiper class="businessSwiper" :style="businessSwiperStyle" :current="businessPageIndex" :duration="280" @change="onBusinessPageChange">
          <swiper-item v-for="(pageItems, pageIndex) in businessPages" :key="pageIndex">
            <view class="businessGrid">
              <view v-for="item in pageItems" :key="item.title" class="actionCard businessActionCard" @tap="go(item.url)">
                <view :class="['actionIcon', `actionIcon--${item.tone}`]">
                  <LucideIcon :name="item.icon" :color="item.color" :size="30" :stroke-width="1.75" />
                </view>
                <view class="actionTitle">{{ item.title }}</view>
              </view>
            </view>
          </swiper-item>
        </swiper>
        <view v-if="businessPages.length > 1" class="businessDots">
          <view v-for="(_, index) in businessPages" :key="index"
            :class="['businessDot', businessPageIndex === index ? 'businessDot--active' : '']" />
        </view>
      </view>

      <view class="panel todoPanel">
        <view class="panelTitle">待办提醒</view>
        <view class="todoList">
          <view v-for="todo in todos" :key="todo.text" class="todoRow" @tap="go(todo.url)">
            <view :class="['todoIcon', `todoIcon--${todo.tone}`]">
              <LucideIcon :name="todo.icon" :color="todo.color" :size="22" />
            </view>
            <view class="todoText">{{ todo.text }}</view>
            <view class="chevron">›</view>
          </view>
        </view>
      </view>
    </view>

    <view v-if="profileEditorOpen" class="profileEditor">
      <view class="profileEditorBackdrop" @tap="closeProfileEditor" @touchmove.stop.prevent="noopTouchMove" />
      <view class="profileEditorPanel" @tap.stop @touchmove.stop>
        <view class="profileEditorHandle" />
        <view class="profileEditorHead">
          <view>
            <view class="profileEditorTitle">修改用户信息</view>
            <view class="profileEditorSub">仅支持修改昵称和登录密码</view>
          </view>
          <view class="profileEditorClose" @tap="closeProfileEditor">×</view>
        </view>
        <view class="profileEditorLabel">昵称</view>
        <input class="profileEditorInput" maxlength="30" placeholder="请输入昵称" :value="profileForm.nickname" @input="onProfileInput('nickname', $event)" />
        <view class="profileEditorLabel">新密码</view>
        <input class="profileEditorInput" password maxlength="32" placeholder="不修改密码请留空，至少 6 位" :value="profileForm.password" @input="onProfileInput('password', $event)" />
        <view class="profileEditorLabel">确认新密码</view>
        <input class="profileEditorInput" password maxlength="32" placeholder="请再次输入新密码" :value="profileForm.confirmPassword" @input="onProfileInput('confirmPassword', $event)" />
        <view class="profileEditorActions">
          <view class="profileEditorCancel" @tap="closeProfileEditor">取消</view>
          <view :class="['profileEditorSave', savingProfile ? 'profileEditorSave--disabled' : '']" @tap="saveProfile">
            {{ savingProfile ? '保存中...' : '保存修改' }}
          </view>
        </view>
      </view>
    </view>

    <RememberedAccountsSheet
      v-if="accountSheetOpen"
      :accounts="rememberedAccounts"
      :switching="switchingAccount"
      @select="onSelectRememberedAccount"
      @close="closeAccountSheet"
      @use-other="onUseOtherAccount"
    />
  </view>
</template>

<script setup lang="ts">
import Taro, { useDidShow, usePullDownRefresh } from "@tarojs/taro";

import { computed, ref } from "vue";

import LucideIcon from "../../components/LucideIcon.vue";
import RememberedAccountsSheet from "../../components/RememberedAccountsSheet.vue";

import {
  getStoreAccountStats,
  listAllInventories,
  listStoreAccounts,
  listStoreReturns,
  type InventoryWithProduct,
  type StoreAccount,
  type StoreReturn,
} from "../../services/api";

import { useAuthStore } from "../../stores/auth";
import { businessDateStr, formatMoney } from "../../shared/format";
import { toast, toastError } from "../../shared/feedback";
import { noopTouchMove } from "../../shared/ui";
import {
  businessActions,
  quickActions,
  type HomeAction,
  type HomeTodo,
} from "./home-actions";
import { useAccountSwitch } from "./use-account-switch";
import { useProfileEditor } from "./use-profile-editor";

const auth = useAuthStore();

const today = businessDateStr();

const todayAmount = ref(0);

const totalTurnoverAmount = ref(0);

const unpaidCount = ref(0);

const lowStockCount = ref(0);

const pendingReturnCount = ref(0);

const userMenuOpen = ref(false);

const {
  accountSheetOpen,
  switchingAccount,
  rememberedAccounts,
  rememberedAccountHint,
  syncRememberedAccounts,
  openAccountSheet,
  onAvatarLongPress,
  closeAccountSheet,
  onUseOtherAccount,
  onSelectRememberedAccount,
} = useAccountSwitch({ auth, userMenuOpen });

const {
  profileEditorOpen,
  savingProfile,
  profileForm,
  openProfileEditor,
  closeProfileEditor,
  onProfileInput,
  saveProfile,
} = useProfileEditor({ auth, userMenuOpen, syncRememberedAccounts });

const menuButtonRect = (() => {
  try {
    return Taro.getMenuButtonBoundingClientRect();
  } catch {
    return null;
  }
})();

const systemInfo = (() => {
  try {
    return Taro.getSystemInfoSync();
  } catch {
    return null;
  }
})();

const heroStyle = computed(() => {
  const statusBarHeight = Number(systemInfo?.statusBarHeight || 20);
  const menuTop = Number(menuButtonRect?.top || statusBarHeight + 7);
  const rightInset = menuButtonRect
    ? Math.max(
        Number(systemInfo?.windowWidth || 375) -
          Number(menuButtonRect.left || 0) +
          12,
        96,
      )
    : 108;
  return {
    paddingTop: `${Math.max(statusBarHeight + 6, menuTop)}px`,
    paddingRight: `${rightInset}px`,
  };
});

const notificationStyle = computed(() => ({
  top: `${Number(menuButtonRect?.top || Number(systemInfo?.statusBarHeight || 20) + 7)}px`,
  right: menuButtonRect
    ? `${Math.max(Number(systemInfo?.windowWidth || 375) - Number(menuButtonRect.left || 0) + 8, 94)}px`
    : "98px",
}));

const userMenuStyle = computed(() => ({
  top: `${Math.max(
    Number(systemInfo?.statusBarHeight || 20) + 52,
    Number(menuButtonRect?.bottom || 59) + 10,
  )}px`,
}));

const userName = computed(
  () => auth.user?.nickname || auth.user?.username || "井科伟",
);

const initials = computed(() => {
  const text =
    auth.user?.nickname || auth.user?.username || auth.user?.phone || "井";
  return String(text).slice(0, 1).toUpperCase();
});

const greeting = computed(() => {
  const h = new Date().getHours();
  if (h < 11) return "早上好";
  if (h < 18) return "下午好";
  return "晚上好";
});

const maskedCurrentPhone = computed(() => {
  const phone = String(auth.user?.phone || "");
  if (phone.length < 7) return phone || "未绑定手机号";
  return `${phone.slice(0, 3)} **** ${phone.slice(-4)}`;
});

const hasNotification = computed(
  () =>
    unpaidCount.value > 0 ||
    lowStockCount.value > 0 ||
    pendingReturnCount.value > 0,
);

const businessPages = computed<HomeAction[][]>(() =>
  [businessActions.slice(0, 4), businessActions.slice(4)].filter(
    (page) => page.length > 0,
  ),
);

const businessPageIndex = ref(0);

const businessSwiperStyle = computed(() => {
  const itemCount =
    businessPages.value[businessPageIndex.value]?.length || 0;
  const rows = Math.max(1, Math.ceil(itemCount / 4));
  return { height: `${rows * 82 + (rows - 1) * 24}px` };
});

const todos = computed<HomeTodo[]>(() => [
  {
    text:
      unpaidCount.value > 0
        ? `有 ${unpaidCount.value} 笔未支付账单`
        : "暂无未支付账单",
    icon: "file-text",
    tone: "blue",
    color: "#287fe5",
    url: "/pages/accounting/unpaid",
  },
  {
    text:
      lowStockCount.value > 0
        ? `有 ${lowStockCount.value} 个商品库存偏低`
        : "暂无库存预警",
    icon: "triangle-alert",
    tone: "orange",
    color: "#ff9d2d",
    url: "/pages/inventory/stock-list",
  },
  {
    text:
      pendingReturnCount.value > 0
        ? `今日有 ${pendingReturnCount.value} 条返厂记录`
        : "今日暂无返厂记录",
    icon: "clock",
    tone: "blue",
    color: "#287fe5",
    url: "/pages/store-return/index",
  },
]);

function onBusinessPageChange(event: { detail?: { current?: number } }) {
  businessPageIndex.value = Number(event?.detail?.current || 0);
}

function isLowStock(row: InventoryWithProduct) {
  const qty = Number(row.quantity || 0);
  return Number.isFinite(qty) && qty < 3;
}

function countUnpaid(rows: StoreAccount[]) {
  const orders = new Set<string>();
  rows.forEach((row) => {
    if (Number(row.payment_status || 1) !== 2 || row.is_canceled) return;

    const orderNo = String(row.order_no || "").trim();
    if (orderNo) {
      orders.add(`order:${orderNo}`);
      return;
    }
    if (row.source_type === "b2b_supply_order" && Number(row.source_id || 0) > 0) {
      orders.add(`b2b:${row.source_id}`);
      return;
    }
    orders.add(`account:${row.id}`);
  });
  return orders.size;
}

async function refresh() {
  if (!auth.token) {
    Taro.redirectTo({ url: "/pages/login/index" });
    return;
  }
  const storeID = auth.storeId || undefined;
  try {
    const [accountStats, unpaidRows, inventories, returnRows] =
      await Promise.all([
        getStoreAccountStats(auth.token, {
          store_id: storeID,
          start_date: today,
          end_date: today,
        }),
        listStoreAccounts(auth.token, {
          store_id: storeID,
          payment_status: 2,
          page: 1,
          page_size: 100,
        }),
        listAllInventories(auth.token, { store_id: storeID }),
        listStoreReturns(auth.token, {
          store_id: storeID,
          start_date: today,
          end_date: today,
          page: 1,
          page_size: 100,
        }),
      ]);
    todayAmount.value = Number(accountStats?.gross_total_amount || 0);
    totalTurnoverAmount.value = Number(
      accountStats?.total_turnover_amount || 0,
    );
    unpaidCount.value = countUnpaid(unpaidRows);
    lowStockCount.value = inventories.filter(isLowStock).length;
    pendingReturnCount.value = (returnRows as StoreReturn[]).length;
  } catch (err) {
    toastError(err, "首页数据加载失败");
  }
}

function go(url: string) {
  userMenuOpen.value = false;
  if (!auth.token) {
    Taro.redirectTo({ url: "/pages/login/index" });
    return;
  }
  Taro.navigateTo({ url });
}

function toggleUserMenu() {
  if (!auth.token || switchingAccount.value) return;
  syncRememberedAccounts();
  userMenuOpen.value = !userMenuOpen.value;
}

function closeUserMenu() {
  userMenuOpen.value = false;
}

function openNotifications() {
  if (unpaidCount.value > 0) {
    go("/pages/accounting/unpaid");
    return;
  }
  if (lowStockCount.value > 0) {
    go("/pages/inventory/stock-list");
    return;
  }
  if (pendingReturnCount.value > 0) {
    go("/pages/store-return/index");
    return;
  }
  toast("暂无待办提醒");
}

useDidShow(() => {
  syncRememberedAccounts();
  void refresh();
});

usePullDownRefresh(async () => {
  await refresh();
  Taro.stopPullDownRefresh();
});
</script>

<style lang="less" src="./index.less"></style>
