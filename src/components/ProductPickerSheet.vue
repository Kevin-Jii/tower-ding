<template>
<view class="productPickerMask">
  <view class="productPickerBackdrop" catchMove @tap="emit('close')" @touchmove.stop.prevent="noopTouchMove" />
  <view class="productPickerSheet" @tap.stop @touchmove.stop>
    <view class="productPickerTitle">{{ title }}</view>
    <view class="productPickerBody">
      <view class="productPickerCategories" @touchmove.stop>
        <view
          v-for="tab in tabs"
          :key="tab.value"
          :class="['productPickerCategory', activeCategory === tab.value ? 'productPickerCategory--on' : '']"
          @tap="emit('update:activeCategory', tab.value)"
        >
          {{ tab.label }}
        </view>
      </view>
      <view class="productPickerProducts" @touchmove.stop>
        <view v-if="!products.length" class="productPickerEmpty">暂无库存商品</view>
        <view v-for="p in products" :key="p.id || p.product_id" class="productPickerItem" @tap="emit('select', p)">
          <view class="productPickerName">{{ p.product_name || `商品 #${p.product_id || ''}` }}</view>
          <view class="productPickerMeta">库存 {{ p.quantity ?? 0 }} {{ p.unit || '-' }}</view>
        </view>
      </view>
    </view>
    <view class="productPickerClose" @tap="emit('close')">关闭</view>
  </view>
</view>
</template>

<script setup lang="ts">
import { type PropType } from 'vue'
import { noopTouchMove } from '../shared/ui'
defineOptions({ name: 'ProductPickerSheet' })

type Tab = {
  label: string
  value: string
}

type Product = Record<string, any>

defineProps({
    title: { type: String, required: true },
    tabs: { type: Array as PropType<Tab[]>, required: true },
    activeCategory: { type: String, required: true },
    products: { type: Array as PropType<Product[]>, required: true }
  })
const emit = defineEmits(['update:activeCategory', 'select', 'close'])
</script>

<style lang="less" src="./ProductPickerSheet.less"></style>
