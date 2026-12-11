<template>
<view class="page">
    <view class="container">
      <view class="eyebrow">门店返厂管理</view>
      <view class="title">新增返厂记录</view>

      <view class="card formCard">
        <view class="fieldLabel">返厂日期</view>
        <picker mode="date" fields="day" :value="returnDate" @change="onDateChange">
          <view class="pickerFake">{{ returnDate }} <text>›</text></view>
        </picker>

        <view class="fieldLabel fieldLabel--spaced">选择商品</view>
        <view class="productGrid">
          <view
            v-for="product in products"
            :key="product.id"
            :class="['productOption', isSelected(product.id) ? 'productOption--on' : '']"
            @tap="toggleProduct(product)"
          >
            <view class="productName">{{ product.product_name || `返厂商品 #${product.id}` }}</view>
            <view class="productDeposit">押金 ¥{{ formatMoney(product.deposit) }}</view>
          </view>
        </view>
        <view v-if="!products.length" class="emptyProducts">暂无可返厂商品</view>

        <view v-if="lines.length" class="selectedBlock">
          <view class="selectedTitle">已选商品</view>
          <view v-for="line in lines" :key="line.product_id" class="returnLine">
            <view class="lineHead">
              <view class="lineTitle">{{ line.product_name || `商品 #${line.product_id}` }}</view>
              <view class="lineRemove" @tap="removeLineByProduct(line.product_id)">移除</view>
            </view>
            <view class="qtyRow">
              <input class="input qtyInput" type="digit" :value="line.quantity" placeholder="数量" @input="onQtyInput(line.product_id, $event)" />
              <input class="input qtyInput" type="digit" :value="line.deposit" placeholder="单件押金" @input="onDepositInput(line.product_id, $event)" />
            </view>
          </view>
        </view>

        <view class="photoBlock">
          <view class="photoHead">
            <view>
              <view class="photoTitle">返厂照片</view>
              <view class="photoHint">最多 3 张，单张不超过 20MB</view>
            </view>
            <view class="photoCount">{{ photos.length }}/3</view>
          </view>
          <view class="photoGrid">
            <view v-for="(photo, index) in photos" :key="photo.id" class="photoItem" @tap="previewPhoto(index)">
              <image class="photoImage" :src="photo.previewUrl" mode="aspectFill" />
              <view v-if="photo.status === 'uploading'" class="photoMask">上传中</view>
              <view v-else-if="photo.status === 'failed'" class="photoMask photoMask--failed">待重试</view>
              <view v-if="!saving" class="photoRemove" aria-label="删除照片" @tap.stop="removePhoto(index)">
                <LucideIcon name="x" color="#ffffff" :size="14" :stroke-width="2.5" />
              </view>
            </view>
            <view
              v-if="photos.length < 3"
              :class="['photoAdd', saving ? 'photoAdd--disabled' : '']"
              aria-label="添加返厂照片"
              @tap="choosePhotos"
            >
              <LucideIcon name="image-plus" color="#687385" :size="28" :stroke-width="1.9" />
              <view class="photoAddText">添加照片</view>
            </view>
          </view>
        </view>

        <input class="input mt" type="digit" :value="logisticsFee" placeholder="物流费用" @input="onLogisticsInput" />
        <input class="input mt" :value="remark" placeholder="备注（选填）" @input="onRemarkInput" />
        <view :class="['btn', 'mt', saving ? 'btn--disabled' : '']" @tap="submitReturn">
          {{ saving ? '保存中...' : '保存返厂记录' }}
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
import Taro, { useDidShow } from '@tarojs/taro'


import { ref } from 'vue'


import LucideIcon from '../../components/LucideIcon.vue'


import {
  createStoreReturn,
  listStoreReturnProducts,
  uploadStoreReturnPhoto,
  type StoreReturnProduct
} from '../../services/api'


import { useAuthStore } from '../../stores/auth'



type ReturnLine = {
  product_id: number
  product_name: string
  quantity: string
  deposit: string
}

type ReturnPhoto = {
  id: string
  previewUrl: string
  uploadedUrl?: string
  status: 'pending' | 'uploading' | 'uploaded' | 'failed'
}

const MAX_PHOTO_COUNT = 3
const MAX_PHOTO_SIZE = 20 * 1024 * 1024

export default {
  components: { LucideIcon },
  setup() {
    const auth = useAuthStore()
    
    
    const products = ref<StoreReturnProduct[]>([])
    
    
    const returnDate = ref(todayStr())
    
    
    const lines = ref<ReturnLine[]>([])
    
    
    const logisticsFee = ref('')
    
    
    const remark = ref('')


    const photos = ref<ReturnPhoto[]>([])
    
    
    const saving = ref(false)
    
    
    
    function pad(n: number) {
      return n < 10 ? `0${n}` : `${n}`
    }
    
    
    
    function todayStr() {
      const d = new Date()
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    }
    
    
    
    function moneyInputValue(e: any) {
      const raw = String(e?.detail?.value || '').replace(/[^\d.]/g, '')
      const [head, ...tail] = raw.split('.')
      return tail.length ? `${head}.${tail.join('').slice(0, 2)}` : head
    }
    
    
    
    function formatMoney(v: any) {
      const n = Number(v || 0)
      return Number.isFinite(n) ? n.toFixed(2) : '0.00'
    }
    
    
    
    function onDateChange(e: any) {
      returnDate.value = String(e?.detail?.value || returnDate.value)
    }
    
    
    
    function isSelected(productID?: number) {
      return lines.value.some((line) => line.product_id === Number(productID || 0))
    }
    
    
    
    function toggleProduct(product: StoreReturnProduct) {
      const productID = Number(product.id || 0)
      if (!productID) return
      if (isSelected(productID)) {
        removeLineByProduct(productID)
        return
      }
      lines.value.push({
        product_id: productID,
        product_name: product.product_name || '',
        quantity: '1',
        deposit: String(product.deposit ?? '')
      })
    }
    
    
    
    function removeLineByProduct(productID: number) {
      lines.value = lines.value.filter((line) => line.product_id !== Number(productID || 0))
    }
    
    
    
    function findLine(productID: number) {
      return lines.value.find((line) => line.product_id === Number(productID || 0))
    }
    
    
    
    function onQtyInput(productID: number, e: any) {
      const line = findLine(productID)
      if (!line) return
      line.quantity = moneyInputValue(e)
    }
    
    
    
    function onDepositInput(productID: number, e: any) {
      const line = findLine(productID)
      if (!line) return
      line.deposit = moneyInputValue(e)
    }
    
    
    
    function onLogisticsInput(e: any) {
      logisticsFee.value = moneyInputValue(e)
    }
    
    
    
    function onRemarkInput(e: any) {
      remark.value = String(e?.detail?.value || '')
    }


    async function choosePhotos() {
      if (saving.value) return
      const remaining = MAX_PHOTO_COUNT - photos.value.length
      if (remaining <= 0) return
      try {
        const result = await Taro.chooseImage({
          count: remaining,
          sizeType: ['compressed'],
          sourceType: ['album', 'camera']
        })
        const validPhotos: ReturnPhoto[] = []
        let hasOversizedPhoto = false
        result.tempFilePaths.slice(0, remaining).forEach((path, index) => {
          const file = result.tempFiles?.[index]
          if (Number(file?.size || 0) > MAX_PHOTO_SIZE) {
            hasOversizedPhoto = true
            return
          }
          validPhotos.push({
            id: `${Date.now()}-${index}-${path}`,
            previewUrl: path,
            status: 'pending'
          })
        })
        photos.value.push(...validPhotos)
        if (hasOversizedPhoto) {
          Taro.showToast({ title: '单张图片不能超过20MB', icon: 'none' })
        }
      } catch (err: any) {
        if (!String(err?.errMsg || err?.message || '').includes('cancel')) {
          Taro.showToast({ title: '选择图片失败', icon: 'none' })
        }
      }
    }


    function removePhoto(index: number) {
      if (saving.value || index < 0 || index >= photos.value.length) return
      photos.value.splice(index, 1)
    }


    function previewPhoto(index: number) {
      const photo = photos.value[index]
      if (!photo) return
      void Taro.previewImage({
        current: photo.previewUrl,
        urls: photos.value.map((item) => item.previewUrl)
      })
    }


    async function uploadPhotos() {
      const urls: string[] = []
      for (let index = 0; index < photos.value.length; index += 1) {
        const photo = photos.value[index]
        if (photo.uploadedUrl) {
          urls.push(photo.uploadedUrl)
          continue
        }
        photo.status = 'uploading'
        try {
          const gallery = await uploadStoreReturnPhoto(auth.token, photo.previewUrl)
          if (!gallery.url) throw new Error('上传接口未返回图片地址')
          photo.uploadedUrl = gallery.url
          photo.status = 'uploaded'
          urls.push(gallery.url)
        } catch (err: any) {
          photo.status = 'failed'
          throw new Error(`第${index + 1}张图片上传失败：${err?.message || '请重试'}`)
        }
      }
      return urls
    }
    
    
    
    async function loadProducts() {
      if (!auth.token) return Taro.redirectTo({ url: '/pages/login/index' })
      try {
        products.value = await listStoreReturnProducts(auth.token, {
          store_id: auth.storeId || undefined,
          status: 1,
          page: 1,
          page_size: 500
        })
      } catch (err: any) {
        Taro.showToast({ title: err?.message || '加载商品失败', icon: 'none' })
      }
    }
    
    
    
    async function submitReturn() {
      if (!auth.token || saving.value) return
      const items: any[] = []
      for (const line of lines.value) {
        const qty = Number(line.quantity || 0)
        const dep = Number(line.deposit || 0)
        if (!(line.product_id > 0) || !(qty > 0)) {
          Taro.showToast({ title: '请完善返厂商品和数量', icon: 'none' })
          return
        }
        items.push({
          product_id: line.product_id,
          product_name: line.product_name,
          quantity: qty,
          deposit: dep,
          remark: ''
        })
      }
      if (!items.length) {
        Taro.showToast({ title: '请至少选择一个返厂商品', icon: 'none' })
        return
      }
      saving.value = true
      try {
        const photoUrls = await uploadPhotos()
        await createStoreReturn(auth.token, {
          store_id: auth.storeId || undefined,
          return_date: returnDate.value,
          logistics_fee: Number(logisticsFee.value || 0),
          photos: photoUrls,
          remark: remark.value.trim(),
          items
        })
        Taro.showToast({ title: '已保存', icon: 'success' })
        setTimeout(() => {
          Taro.navigateBack()
        }, 350)
      } catch (err: any) {
        Taro.showToast({ title: err?.message || '保存失败', icon: 'none' })
      } finally {
        saving.value = false
      }
    }
    
    
    
    useDidShow(() => {
      void loadProducts()
    })

    return {
      Taro,
      useDidShow,
      ref,
      createStoreReturn,
      listStoreReturnProducts,
      useAuthStore,
      LucideIcon,
      auth,
      products,
      returnDate,
      lines,
      logisticsFee,
      remark,
      photos,
      saving,
      pad,
      todayStr,
      moneyInputValue,
      formatMoney,
      onDateChange,
      isSelected,
      toggleProduct,
      removeLineByProduct,
      findLine,
      onQtyInput,
      onDepositInput,
      onLogisticsInput,
      onRemarkInput,
      choosePhotos,
      removePhoto,
      previewPhoto,
      uploadPhotos,
      loadProducts,
      submitReturn,
    }
  }
}
</script>

<style lang="less" src="./form.less"></style>
