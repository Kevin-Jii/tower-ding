<template>
  <view class="page bindPage">
    <view class="bindCard">
      <image class="bindLogo" src="../../assets/logo.png" mode="aspectFit" />
      <view class="bindTitle">绑定微信</view>
      <view :class="['bindStatus', failed ? 'bindStatus--failed' : '']">{{ status }}</view>
      <button v-if="showScan" class="bindRetry" @tap="scanBind">扫码绑定</button>
      <input
        v-if="showScan"
        class="bindInput"
        :value="manualToken"
        placeholder="或输入管理员给的绑定令牌"
        @input="onTokenInput"
      />
      <button v-if="showScan" class="bindRetry" @tap="manualBind">输入令牌绑定</button>
      <button v-if="failed && !showScan" class="bindRetry" @tap="bind">重新绑定</button>
      <view v-if="failed || showScan" class="bindHint">二维码 10 分钟内有效且只能用一次，过期请让管理员在后台重新生成</view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import Taro, { useLoad, useRouter } from '@tarojs/taro'
import { useAuthStore } from '../../stores/auth'
import { errorMessage } from '../../shared/feedback'

defineOptions({ name: 'WechatBindPage' })

const router = useRouter()
const auth = useAuthStore()
const status = ref('正在绑定…')
const failed = ref(false)
const binding = ref(false)
const showScan = ref(false)
const manualToken = ref('')

function sceneToken() {
  const scene = String(router.params?.scene || '')
  if (!scene) return ''
  try {
    return decodeURIComponent(scene).trim()
  } catch {
    return scene.trim()
  }
}

/** 普通二维码内容为 tower-wechat-bind:<令牌>，也兼容直接扫到令牌本身 */
function parseToken(raw: string) {
  const text = String(raw || '').trim()
  const prefix = 'tower-wechat-bind:'
  return text.startsWith(prefix) ? text.slice(prefix.length).trim() : text
}

async function bindWithToken(token: string) {
  if (binding.value) return
  if (!token) {
    failed.value = true
    status.value = '二维码无效，请让管理员重新生成'
    return
  }
  binding.value = true
  failed.value = false
  status.value = '正在绑定…'
  try {
    await auth.bindWechatByToken(token)
    status.value = '绑定成功，正在进入…'
    setTimeout(() => {
      Taro.reLaunch({ url: '/pages/home/index' })
    }, 500)
  } catch (err) {
    failed.value = true
    showScan.value = true
    status.value = errorMessage(err, '绑定失败，请让管理员重新生成二维码')
  } finally {
    binding.value = false
  }
}

function bind() {
  void bindWithToken(sceneToken())
}

async function scanBind() {
  try {
    const res = await Taro.scanCode({ onlyFromCamera: false })
    await bindWithToken(parseToken(res.result))
  } catch {
    // 用户取消扫码不提示
  }
}

function onTokenInput(e: { detail: { value: string } }) {
  manualToken.value = e.detail.value
}

function manualBind() {
  void bindWithToken(parseToken(manualToken.value))
}

useLoad(() => {
  if (sceneToken()) {
    bind()
  } else {
    showScan.value = true
    status.value = '扫管理员给的绑定二维码，或输入绑定令牌'
  }
})
</script>

<style lang="less" src="./index.less"></style>
