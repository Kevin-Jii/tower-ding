<template>
<view class="halfScreenDialog" @touchmove.stop>
  <view class="halfScreenDialogBackdrop" catchMove @tap="emit('close')" @touchmove.stop.prevent="noopTouchMove" />
  <view class="weui-half-screen-dialog" @tap.stop>
    <view class="weui-half-screen-dialog__hd">
      <view class="weui-half-screen-dialog__hd__main">{{ title }}</view>
      <view v-if="subtitle" class="weui-half-screen-dialog__hd__sub">{{ subtitle }}</view>
      <view v-if="closable" class="weui-half-screen-dialog__hd__side" aria-label="关闭" @tap="emit('close')">×</view>
    </view>
    <view class="weui-half-screen-dialog__bd">
      <slot />
    </view>
    <view v-if="$slots.footer" class="weui-half-screen-dialog__ft">
      <slot name="footer" />
    </view>
  </view>
</view>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'HalfScreenDialog',
  props: {
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    closable: { type: Boolean, default: true }
  },
  emits: ['close'],
  setup(_, { emit }) {
    function noopTouchMove() {}
    return { emit, noopTouchMove }
  }
})
</script>

<style lang="less" src="./HalfScreenDialog.less"></style>
