<template>
  <image class="lucideIcon" :style="iconStyle" :src="src" mode="aspectFit" />
</template>

<script setup lang="ts">
import { type LucideIconName } from '../utils/lucide-icons'
import { useLucideIcon } from './use-lucide-icon'
defineOptions({ name: 'LucideIcon' })

const props = defineProps({
    name: { type: String as () => LucideIconName, required: true },
    color: { type: String, default: '#287fe5' },
    size: { type: Number, default: 28 },
    strokeWidth: { type: Number, default: 2.2 }
  })

const { src, iconStyle } = useLucideIcon(props)
</script>

<style lang="less" src="./LucideIcon.less"></style>
