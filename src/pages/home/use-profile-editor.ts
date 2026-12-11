import Taro from "@tarojs/taro";
import { reactive, ref, type Ref } from "vue";
import { updateUserProfile } from "../../services/api";
import {
  readRememberedLogins,
  rememberLogin,
} from "../../shared/login-accounts";
import { toast, toastError, toastSuccess } from "../../shared/feedback";
import type { ValueChangeEvent } from "../../shared/ui";
import type { useAuthStore } from "../../stores/auth";

export function useProfileEditor(deps: {
  auth: ReturnType<typeof useAuthStore>;
  userMenuOpen: Ref<boolean>;
  syncRememberedAccounts: () => void;
}) {
  const { auth, userMenuOpen, syncRememberedAccounts } = deps;

  const profileEditorOpen = ref(false);

  const savingProfile = ref(false);

  const profileForm = reactive({
    nickname: "",
    password: "",
    confirmPassword: "",
  });

  function openProfileEditor() {
    userMenuOpen.value = false;
    profileForm.nickname = String(auth.user?.nickname || "");
    profileForm.password = "";
    profileForm.confirmPassword = "";
    profileEditorOpen.value = true;
  }

  function closeProfileEditor() {
    if (savingProfile.value) return;
    profileEditorOpen.value = false;
  }

  function onProfileInput(
    field: "nickname" | "password" | "confirmPassword",
    event: ValueChangeEvent,
  ) {
    const value = String(event?.detail?.value || "");
    profileForm[field] = field === "nickname" ? value.trimStart() : value;
  }

  async function saveProfile() {
    if (!auth.token || savingProfile.value) return;
    const nickname = profileForm.nickname.trim();
    const password = profileForm.password;
    const confirmPassword = profileForm.confirmPassword;
    const oldNickname = String(auth.user?.nickname || "");
    const phone = String(auth.user?.phone || "");

    if (!nickname) {
      toast("昵称不能为空");
      return;
    }
    if (password && password.length < 6) {
      toast("新密码至少 6 位");
      return;
    }
    if (password !== confirmPassword) {
      toast("两次输入的密码不一致");
      return;
    }
    if (nickname === oldNickname && !password) {
      toast("用户信息没有变化");
      return;
    }

    savingProfile.value = true;
    Taro.showLoading({ title: "保存中" });
    try {
      await updateUserProfile(auth.token, {
        nickname,
        ...(password ? { password } : {}),
      });
      if (password && phone) {
        const remembered = readRememberedLogins().find(
          (item) => item.phone === phone,
        );
        if (remembered) rememberLogin(phone, password);
      }
      try {
        await auth.refreshProfile();
      } catch {
        if (auth.user) auth.user.nickname = nickname;
      }
      syncRememberedAccounts();
      profileEditorOpen.value = false;
      toastSuccess("用户信息已更新");
    } catch (err) {
      toastError(err, "保存失败");
    } finally {
      Taro.hideLoading();
      savingProfile.value = false;
    }
  }

  return {
    profileEditorOpen,
    savingProfile,
    profileForm,
    openProfileEditor,
    closeProfileEditor,
    onProfileInput,
    saveProfile,
  };
}
