<template>
  <view class="page bindPage">
    <view class="bindCard">
      <image class="bindLogo" src="../../assets/logo.png" mode="aspectFit" />
      <view class="bindTitle">绑定微信</view>
      <view :class="['bindStatus', failed ? 'bindStatus--failed' : '']">{{ status }}</view>
      <button v-if="failed" class="bindRetry" @tap="bind">重新绑定</button>
      <view v-if="failed" class="bindHint">二维码 10 分钟内有效且只能用一次，过期请让管理员在后台重新生成</view>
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

function bindToken() {
  const scene = String(router.params?.scene || '')
  if (!scene) return ''
  try {
    return decodeURIComponent(scene).trim()
  } catch {
    return scene.trim()
  }
}

async function bind() {
  if (binding.value) return
  const token = bindToken()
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
    status.value = errorMessage(err, '绑定失败，请让管理员重新生成二维码')
  } finally {
    binding.value = false
  }
}

useLoad(() => {
  bind()
})
</script>

<style lang="less" src="./index.less"></style>
