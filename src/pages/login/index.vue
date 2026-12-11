<template>
<view class="page login">
    <image class="loginBg" src="../../assets/login-bg.png" mode="aspectFill" />
    <view class="loginBody">
      <view class="container loginContainer">
        <view class="loginBrand">
          <image class="brandHeroLogo" src="../../assets/logo.png" mode="aspectFit" />
          <view>
            <view class="headline">Tower ERP</view>
            <view class="subtitle">门店经营管理系统</view>
          </view>
        </view>

        <view class="card form">
          <view class="formTitle">欢迎登录</view>
          <view class="formSub">使用员工账号密码登录</view>

          <view class="label">手机号</view>
          <input class="input" type="number" maxlength="11" placeholder="请输入手机号" placeholder-class="inputPlaceholder" :value="phone" @input="onPhoneInput" />

          <view class="label">密码</view>
          <view class="pwdWrap">
            <input class="input pwdInput" :password="maskPassword" placeholder="请输入登录密码" placeholder-class="inputPlaceholder" :value="password"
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
            '登录中...' : '登录' }}</view>
        </view>
      </view>
    </view>

    <view class="loginFooter">
      <view class="otherDivider">
        <view class="loginDividerLine" />
        <text>其他登录方式</text>
        <view class="loginDividerLine" />
      </view>

      <button v-if="needPhoneBind" class="wechatLoginBtn" open-type="getPhoneNumber" :disabled="loading"
        @getphonenumber="onWechatPhoneLogin">
        <view class="wechatLoginIcon">微</view>
        <text>{{ loading ? '登录中...' : '授权手机号完成绑定' }}</text>
      </button>
      <button v-else :class="['wechatLoginBtn', !agreedTerms ? 'wechatLoginBtn--pending' : '']" :disabled="loading"
        @tap="onWechatLogin">
        <view class="wechatLoginIcon">微</view>
        <text>{{ loading ? '登录中...' : '微信登录' }}</text>
      </button>
      <view :class="['wechatLoginHint', !agreedTerms ? 'wechatLoginHint--notice' : '']">
        {{ !agreedTerms ? '请先勾选下方协议后使用微信登录' : needPhoneBind ? '该微信尚未绑定员工账号，授权手机号后自动绑定' : '已绑定微信的员工可直接登录' }}
      </view>

      <view class="wechatLoginHint" @tap="onOpenWechatBind">管理员发了绑定二维码？点此扫码绑定微信</view>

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

<script setup lang="ts">
import Taro, { useDidShow } from '@tarojs/taro'
import { toast, toastError, errorMessage } from '../../shared/feedback'
import type { ValueChangeEvent } from '../../shared/ui'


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

/** 与协议正文「更新日期」或条款变更保持一致时，已同意用户可自动勾选 */
const POLICY_VERSION = '2026-05-11'


const POLICY_ACCEPT_KEY = 'tower.login.policyAcceptedVersion'


const auth = useAuthStore()


const phone = ref('')


const password = ref('')


const loading = ref(false)


const rememberPwd = ref(false)


const agreedTerms = ref(false)
const needPhoneBind = ref(false)


/** true 为密文（小眼睛点一下可短暂查看明文） */
const maskPassword = ref(true)


const autoLoginChecked = ref(false)



function onPhoneInput(e: ValueChangeEvent) {
  phone.value = String(e?.detail?.value || '')
}


function onPwdInput(e: ValueChangeEvent) {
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
    toast('打开失败，请重试')
  })
}



function onOpenWechatBind() {
  Taro.navigateTo({ url: '/pages/wechat-bind/index' }).catch(() => {
    toast('打开绑定页失败')
  })
}

function onOpenPrivacyPolicy() {
  Taro.navigateTo({ url: '/pages/login/privacy-policy' }).catch(() => {
    toast('打开失败，请重试')
  })
}



function finishLogin() {
  Taro.setStorageSync(POLICY_ACCEPT_KEY, POLICY_VERSION)
  return Taro.reLaunch({ url: '/pages/home/index' })
}



/** 微信登录：先凭 openid 直接登录，未绑定再切换到手机号授权绑定 */
async function onWechatLogin() {
  if (loading.value) return
  if (!agreedTerms.value) {
    toast('请先勾选下方协议，再使用微信登录')
    return
  }
  loading.value = true
  Taro.showLoading({ title: '登录中', mask: true })
  try {
    await auth.loginWithWechat()
    Taro.hideLoading()
    await finishLogin()
  } catch (err) {
    Taro.hideLoading()
    const message = errorMessage(err, '')
    if (/未绑定|绑定/.test(message)) {
      needPhoneBind.value = true
      toast('该微信尚未绑定，请授权手机号完成绑定')
    } else {
      toast(message || '微信登录失败，请重试')
    }
  } finally {
    loading.value = false
  }
}


async function onWechatPhoneLogin(event: GetPhoneNumberEvent) {
  if (loading.value) return
  if (!agreedTerms.value) {
    toast('请先阅读并同意用户协议和隐私政策')
    return
  }

  const detail = event?.detail
  if (detail?.errMsg !== 'getPhoneNumber:ok' || !detail.code) {
    const denied = /deny|cancel/i.test(String(detail?.errMsg || ''))
    toast(
      denied
        ? '已取消手机号授权，可使用账号密码登录'
        : `手机号授权失败：${detail?.errMsg || '未知错误'}`
    )
    return
  }

  loading.value = true
  Taro.showLoading({ title: '登录中', mask: true })
  try {
    await auth.loginWithWechatPhone(detail.code)
    Taro.hideLoading()
    await finishLogin()
  } catch (err) {
    Taro.hideLoading()
    const message = errorMessage(err, '')
    toast(
      message.includes('用户不存在')
        ? '该手机号尚未开通账号，请联系管理员'
        : message || '微信登录失败，请重试'
    )
  } finally {
    loading.value = false
  }
}



async function onSubmit() {
  if (loading.value) return
  if (!agreedTerms.value) {
    toast('请先阅读并同意用户协议和隐私政策')
    return
  }
  if (phone.value.trim().length !== 11) {
    toast('请输入 11 位手机号')
    return
  }
  if (password.value.trim().length < 6) {
    toast('密码至少 6 位')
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
  } catch (err) {
    Taro.hideLoading()
    toastError(err, '登录失败')
  } finally {
    loading.value = false
  }
}
useDidShow(() => {
  redirectAuthedUser()
  hydrateRememberForm()
  hydratePolicyAccept()
})
</script>

<style lang="less" src="./index.less"></style>
