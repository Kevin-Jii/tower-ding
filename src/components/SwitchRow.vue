<template>
<view class="switchRow">
  <view>
    <view class="editLabel">{{ label }}</view>
    <view class="switchHint">{{ hint }}</view>
  </view>
  <Switch color="#17202a" :checked="checked" @change="onChange" />
</view>
</template>

<script setup lang="ts">
import { Switch } from '@tarojs/components'
import type { ValueChangeEvent } from '../shared/ui'

defineOptions({ name: 'SwitchRow' })

defineProps<{ label: string; hint: string; checked: boolean }>()

const emit = defineEmits<{ change: [event: ValueChangeEvent<boolean>] }>()

function onChange(e: ValueChangeEvent<boolean>) {
  emit('change', e)
}
</script>

<style lang="less" src="./SwitchRow.less"></style>
