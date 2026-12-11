<template>
<view class="index">
  <Counter />
</view>
</template>

<script lang="ts">
import Counter from '../../components/Counter.vue'

export default {
  name: 'Index',
  components: {
    Counter
  }
}
</script>

<style lang="less" src="./index.less"></style>
