<template>
<view class="page login">
    <view class="erpBackdrop">
      <view class="dashPanel dashPanel--top">
        <view class="dashPanelTitle" />
        <view class="dashRow">
          <view class="dashBar dashBar--blue" />
          <view class="dashBar dashBar--green" />
          <view class="dashBar" />
        </view>
      </view>
      <view class="dashPanel dashPanel--side">
        <view class="dashMetric" />
        <view class="dashMetric dashMetric--wide" />
      </view>
    </view>
    <view class="loginBody">
      <view class="container loginContainer">
        <view class="card form">
          <view class="loginBrand">
            <image class="brandHeroLogo" src="../../assets/tabbar/home-active.png" mode="aspectFit" />
            <view>
              <view class="headline">Tower ERP</view>
              <view class="subtitle">门店经营管理系统</view>
            </view>
          </view>

          <button class="wechatLoginBtn" open-type="getPhoneNumber" :disabled="loading || !agreedTerms"
            @getphonenumber="onWechatPhoneLogin">
            <view class="wechatLoginIcon">微</view>
            <text>{{ loading ? '登录中...' : '微信手机号快捷登录' }}</text>
          </button>
          <view :class="['wechatLoginHint', !agreedTerms ? 'wechatLoginHint--notice' : '']">
            {{ agreedTerms ? '首次登录将用微信绑定手机号匹配已有员工账号' : '请先勾选下方协议后使用快捷登录' }}
          </view>

          <view class="passwordLoginToggle" @tap="showPasswordLogin = !showPasswordLogin">
            <view class="loginDividerLine" />
            <text>{{ showPasswordLogin ? '收起账号密码登录' : '使用账号密码登录' }}</text>
            <view class="loginDividerLine" />
          </view>

          <view v-if="showPasswordLogin" class="passwordLoginPanel">
            <view class="label">手机号</view>
            <input class="input" type="number" maxlength="11" placeholder="请输入手机号" :value="phone" @input="onPhoneInput" />

            <view class="label">密码</view>
            <view class="pwdWrap">
              <input class="input pwdInput" :password="maskPassword" placeholder="请输入登录密码" :value="password"
                @input="onPwdInput" />
              <view class="pwdEye" @tap.stop="maskPassword = !maskPassword">
                <view class="eyeDraw">
                  <view class="eyeDrawOutline" />
                  <view class="eyeDrawPupil" />
                  <view v-if="!maskPassword" class="eyeDrawSlash" />
                </view>
              </view>
            </view>

            <view class="rememberRow" @tap="rememberPwd = !rememberPwd">
              <view :class="['rememberCheck', rememberPwd ? 'rememberCheck--on' : '']">
                <text v-if="rememberPwd">✓</text>
              </view>
              <view class="rememberText">记住密码</view>
            </view>

            <view :class="['btn', 'full', 'loginBtn', loading ? 'loginBtn--loading' : '']" @tap="onSubmit">{{ loading ?
              '登录中...' : '账号密码登录' }}</view>
          </view>
        </view>
      </view>
    </view>

    <view class="loginFooter">
      <view class="agreeRow">
        <view class="agreeCheckWrap" @tap.stop="agreedTerms = !agreedTerms">
          <view :class="['rememberCheck', agreedTerms ? 'rememberCheck--on' : '']">
            <text v-if="agreedTerms">✓</text>
          </view>
        </view>
        <view class="agreeText">
          <text class="agreePlain">我已阅读并同意</text>
          <view class="agreeLink" @tap="onOpenUserAgreement">《用户服务协议》</view>
          <text class="agreePlain">与</text>
          <view class="agreeLink" @tap="onOpenPrivacyPolicy">《隐私政策》</view>
          <text class="agreePlain">，并授权在登录过程中处理我的手机号等必要信息。</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
import Taro, { useDidShow } from '@tarojs/taro'


import { ref } from 'vue'


import { useAuthStore } from '../../stores/auth'
import {
  forgetLogin,
  readRememberedLogins,
  rememberLogin,
  type RememberedLogin
} from '../../shared/login-accounts'

type GetPhoneNumberEvent = {
  detail?: {
    code?: string
    errMsg?: string
  }
}

export default {
  setup() {
    /** 与协议正文「更新日期」或条款变更保持一致时，已同意用户可自动勾选 */
    const POLICY_VERSION = '2026-05-11'
    
    
    const POLICY_ACCEPT_KEY = 'tower.login.policyAcceptedVersion'
    
    
    const auth = useAuthStore()
    
    
    const phone = ref('')
    
    
    const password = ref('')
    
    
    const loading = ref(false)


    const showPasswordLogin = ref(false)
    
    
    const rememberPwd = ref(false)
    
    
    const agreedTerms = ref(false)
    
    
    /** true 为密文（小眼睛点一下可短暂查看明文） */
    const maskPassword = ref(true)
    
    
    const autoLoginChecked = ref(false)
    
    
    
    function onPhoneInput(e: any) {
      phone.value = String(e?.detail?.value || '')
    }
    
    
    function onPwdInput(e: any) {
      password.value = String(e?.detail?.value || '')
    }
    
    
    
    function hydrateRememberForm() {
      try {
        const saved = readRememberedLogins()[0] as RememberedLogin | undefined
        if (saved?.phone && saved?.password) {
          phone.value = String(saved.phone)
          password.value = String(saved.password)
          rememberPwd.value = true
        }
      } catch {
        // ignore
      }
    }
    
    
    
    function hydratePolicyAccept() {
      try {
        const v = Taro.getStorageSync(POLICY_ACCEPT_KEY) as string | undefined
        if (v && v === POLICY_VERSION) {
          agreedTerms.value = true
        }
      } catch {
        // ignore
      }
    }
    
    
    
    function redirectAuthedUser() {
      if (autoLoginChecked.value) return
      autoLoginChecked.value = true
      auth.hydrate()
      if (auth.isAuthed) {
        Taro.reLaunch({ url: '/pages/home/index' })
      }
    }
    
    
    
    function onOpenUserAgreement() {
      Taro.navigateTo({ url: '/pages/login/user-agreement' }).catch(() => {
        Taro.showToast({ title: '打开失败，请重试', icon: 'none' })
      })
    }
    
    
    
    function onOpenPrivacyPolicy() {
      Taro.navigateTo({ url: '/pages/login/privacy-policy' }).catch(() => {
        Taro.showToast({ title: '打开失败，请重试', icon: 'none' })
      })
    }
    
    
    
    function finishLogin() {
      Taro.setStorageSync(POLICY_ACCEPT_KEY, POLICY_VERSION)
      return Taro.reLaunch({ url: '/pages/home/index' })
    }



    async function onWechatPhoneLogin(event: GetPhoneNumberEvent) {
      if (loading.value) return
      if (!agreedTerms.value) {
        Taro.showToast({ title: '请先阅读并同意用户协议和隐私政策', icon: 'none' })
        return
      }

      const detail = event?.detail
      if (detail?.errMsg !== 'getPhoneNumber:ok' || !detail.code) {
        const denied = /deny|cancel/i.test(String(detail?.errMsg || ''))
        Taro.showToast({
          title: denied
            ? '已取消手机号授权，可使用账号密码登录'
            : '手机号授权失败，请重试或使用账号密码登录',
          icon: 'none'
        })
        return
      }

      loading.value = true
      Taro.showLoading({ title: '登录中', mask: true })
      try {
        await auth.loginWithWechatPhone(detail.code)
        Taro.hideLoading()
        await finishLogin()
      } catch (err: any) {
        Taro.hideLoading()
        const message = String(err?.message || '')
        Taro.showToast({
          title: message.includes('用户不存在')
            ? '该手机号尚未开通账号，请联系管理员'
            : message || '微信登录失败，请重试',
          icon: 'none'
        })
      } finally {
        loading.value = false
      }
    }



    async function onSubmit() {
      if (loading.value) return
      if (!agreedTerms.value) {
        Taro.showToast({ title: '请先阅读并同意用户协议和隐私政策', icon: 'none' })
        return
      }
      if (phone.value.trim().length !== 11) {
        Taro.showToast({ title: '请输入 11 位手机号', icon: 'none' })
        return
      }
      if (password.value.trim().length < 6) {
        Taro.showToast({ title: '密码至少 6 位', icon: 'none' })
        return
      }
    
      loading.value = true
      Taro.showLoading({ title: '登录中' })
      try {
        await auth.login(phone.value.trim(), password.value)
        if (rememberPwd.value) {
          rememberLogin(phone.value.trim(), password.value)
        } else {
          forgetLogin(phone.value.trim())
        }
        Taro.hideLoading()
        await finishLogin()
      } catch (err: any) {
        Taro.hideLoading()
        Taro.showToast({ title: err?.message || '登录失败', icon: 'none' })
      } finally {
        loading.value = false
      }
    }
    useDidShow(() => {
      redirectAuthedUser()
      hydrateRememberForm()
      hydratePolicyAccept()
    })

    return {
      Taro,
      useDidShow,
      ref,
      useAuthStore,
      POLICY_VERSION,
      POLICY_ACCEPT_KEY,
      auth,
      phone,
      password,
      loading,
      showPasswordLogin,
      rememberPwd,
      agreedTerms,
      maskPassword,
      autoLoginChecked,
      onPhoneInput,
      onPwdInput,
      hydrateRememberForm,
      hydratePolicyAccept,
      redirectAuthedUser,
      onOpenUserAgreement,
      onOpenPrivacyPolicy,
      finishLogin,
      onWechatPhoneLogin,
      onSubmit,
    }
  }
}
</script>

<style lang="less" src="./index.less"></style>
