<template>
<view>
  <text class="title">{{ counter.count }}</text>
  <view class="button" @tap="onAdd">ADD</view>
</view>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { useCounterStore } from '../stores/counter'

export default defineComponent({
  name: 'Counter',
  setup() {
    const counter = useCounterStore()

    function onAdd() {
      counter.increment()
    }

    return { counter, onAdd }
  }
})
</script>

<style lang="less" src="./Counter.less"></style>
