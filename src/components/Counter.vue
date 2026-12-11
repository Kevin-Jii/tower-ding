<template>
<view>
  <text class="title">{{ counter.count }}</text>
  <view class="button" @tap="onAdd">ADD</view>
</view>
</template>

<script setup lang="ts">
import { useCounterStore } from '../stores/counter'
defineOptions({ name: 'Counter' })

const counter = useCounterStore()

function onAdd() {
  counter.increment()
}
</script>

<style lang="less" src="./Counter.less"></style>
