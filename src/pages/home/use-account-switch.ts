import Taro from "@tarojs/taro";
import { computed, ref, type Ref } from "vue";
import {
  readRememberedLogins,
  rememberLogin,
  type RememberedLogin,
} from "../../shared/login-accounts";
import { toastError } from "../../shared/feedback";
import type { useAuthStore } from "../../stores/auth";

export function useAccountSwitch(deps: {
  auth: ReturnType<typeof useAuthStore>;
  userMenuOpen: Ref<boolean>;
}) {
  const { auth, userMenuOpen } = deps;

  const accountSheetOpen = ref(false);

  const switchingAccount = ref(false);

  const rememberedAccounts = ref<RememberedLogin[]>([]);

  const rememberedAccountHint = computed(() => {
    const count = rememberedAccounts.value.length;
    return count > 0 ? `${count} 个已记住账号` : "添加或登录其他账号";
  });

  function syncRememberedAccounts() {
    rememberedAccounts.value = readRememberedLogins();
  }

  function openAccountSheet() {
    if (!auth.token || switchingAccount.value) return;
    userMenuOpen.value = false;
    syncRememberedAccounts();
    accountSheetOpen.value = true;
  }

  function onAvatarLongPress() {
    openAccountSheet();
  }

  function closeAccountSheet() {
    if (switchingAccount.value) return;
    accountSheetOpen.value = false;
  }

  function onUseOtherAccount() {
    if (switchingAccount.value) return;
    accountSheetOpen.value = false;
    auth.logout();
    Taro.reLaunch({ url: "/pages/login/index" });
  }

  async function onSelectRememberedAccount(account: RememberedLogin) {
    if (switchingAccount.value) return;
    switchingAccount.value = true;
    Taro.showLoading({ title: "切换中" });
    try {
      await auth.login(account.phone, account.password);
      rememberLogin(account.phone, account.password);
      accountSheetOpen.value = false;
      Taro.reLaunch({ url: "/pages/home/index" });
    } catch (err) {
      toastError(err, "切换账号失败");
    } finally {
      Taro.hideLoading();
      switchingAccount.value = false;
    }
  }

  return {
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
  };
}
