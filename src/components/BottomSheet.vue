<template>
<view class="metaMask" @tap="emit('close')">
  <view class="metaSheet" @tap.stop>
    <view class="sheetHandle" />
    <view class="sheetTitle">{{ title }}</view>
    <view v-if="subtitle" class="sheetSub">{{ subtitle }}</view>
    <slot />
    <view v-if="$slots.actions" class="sheetActions">
      <slot name="actions" />
    </view>
  </view>
</view>
</template>

<script setup lang="ts">
defineOptions({ name: 'BottomSheet' })

defineProps<{ title: string; subtitle?: string }>()

const emit = defineEmits<{ close: [] }>()
</script>

<style lang="less" src="./BottomSheet.less"></style>
