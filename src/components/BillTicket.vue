<template>
<view :class="['billTicket', `billTicket--${status}`, clickable ? 'billTicket--clickable' : '']" @tap="onTap">
  <view class="billTicketTopNotch" />
  <view class="billTicketSideNotch billTicketSideNotch--left" />
  <view class="billTicketSideNotch billTicketSideNotch--right" />

  <view class="billTicketHeader">
    <view class="billTicketHeaderMain"><slot name="header" /></view>
    <view class="billTicketStatus"><slot name="status" /></view>
  </view>

  <view class="billTicketBody">
    <view class="billTicketMain"><slot name="content" /></view>
    <view class="billTicketAside"><slot name="aside" /></view>
  </view>

  <view class="billTicketItems"><slot name="items" /></view>
  <view class="billTicketFooter"><slot name="footer" /></view>
</view>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'

export type BillTicketStatus = 'paid' | 'unpaid' | 'neutral'

export default defineComponent({
  name: 'BillTicket',
  props: {
    status: {
      type: String as PropType<BillTicketStatus>,
      default: 'neutral'
    },
    clickable: {
      type: Boolean,
      default: false
    }
  },
  emits: ['tap'],
  setup(props, { emit }) {
    function onTap() {
      if (props.clickable) emit('tap')
    }

    return { onTap }
  }
})
</script>

<style lang="less" src="./BillTicket.less"></style>
