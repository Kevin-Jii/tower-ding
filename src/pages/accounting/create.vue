<template>
<view class="page accountingFormPage">
    <view class="container">
      <view v-if="isEditMode" class="card editModeCard">
        <view class="editModeTitle">编辑已记账账单</view>
        <view class="editModeHint">商品、规格或数量变化后，售价、销售额和库存会同步更新</view>
      </view>
      <view class="card metaCard">
        <view class="metaHint">基础信息</view>
        <view v-if="channelDictLoading" class="dictHint">正在加载渠道选项…</view>
        <view v-else-if="!channelOptions.length" class="dictHint dictHint--warn">未配置「销售渠道」字典，无法提交，请联系管理员</view>
        <template v-else>
          <view class="roRow">
            <text class="roK">销售渠道</text>
            <picker mode="selector" :range="channelOptions" range-key="label" :value="channelIndex"
              @change="onChannelChange">
              <view class="pickerFake">{{ channelLabel }} <text class="pickArrowInline">›</text></view>
            </picker>
          </view>
        </template>
        <view class="switchRow">
          <view>
            <view class="roK">是否绑定会员</view>
            <view class="switchHint">{{ bindMemberEnabled ? selectedMemberLabel : '不绑定会员' }}</view>
          </view>
          <Switch color="#111418" :checked="bindMemberEnabled" @change="onBindMemberSwitch" />
        </view>
        <view class="roRow">
          <text class="roK">支付状态</text>
          <view class="paySeg">
            <view :class="['paySegItem', paymentStatus === 1 ? 'paySegItem--on' : '']" @tap="paymentStatus = 1">已支付
            </view>
            <view :class="['paySegItem', paymentStatus === 2 ? 'paySegItem--on' : '']" @tap="paymentStatus = 2">未支付
            </view>
          </view>
        </view>
        <view v-if="isSupplementMode" class="roRow supplementRow">
          <text class="roK">补记日期</text>
          <picker mode="date" fields="day" :value="supplementDate" :end="todayDate" @change="onSupplementDateChange">
            <view class="pickerFake datePickerFake">
              <text>{{ supplementDate || '请选择日期' }}</text>
              <text class="pickArrowInline">›</text>
            </view>
          </picker>
        </view>
      </view>

      <view v-if="isTakeawayChannel" class="card takeawayCard">
        <view class="totalLabel">外卖订单</view>
        <view class="takeawayHint">{{ channelLabel }} 实际收入会覆盖商品明细销售额，商品明细只用于扣库存和成本核算</view>
        <view class="takeawayFields">
          <view class="takeawayField">
            <view class="fieldLabel">外卖订单号</view>
            <input class="input takeawayInput" type="number" maxlength="32" :value="orderNo" placeholder="如：1"
              @input="onOrderNoInput" />
          </view>
          <view class="takeawayField">
            <view class="fieldLabel">平台收入金额</view>
            <input class="input takeawayInput" type="digit" :value="incomeAmount" placeholder="0.00"
              @input="onIncomeAmountInput" />
          </view>
        </view>
      </view>

      <view class="section-title">商品明细</view>
      <view class="list">
        <view v-for="(line, idx) in lines" :key="idx" class="line card">
          <view class="lineHead">
            <view class="lineTitle">第 {{ idx + 1 }} 行</view>
            <view v-if="lines.length > 1" class="lineRemove" @tap="removeLine(idx)">删除</view>
          </view>
          <view class="lineMode">
            <view :class="['modePill', !line.is_custom ? 'modePill--on' : '']" @tap="setLineMode(idx, false)">库存商品
            </view>
            <view :class="['modePill', line.is_custom ? 'modePill--on' : '']" @tap="setLineMode(idx, true)">自定义内容</view>
          </view>
          <view v-if="!line.is_custom" class="inventoryProductBlock">
            <view class="inventoryCompactRow">
              <view class="compactProductPick" @tap="openPicker(idx)">
                <view v-if="line.product_id" class="compactProductName">{{ line.product_name }}</view>
                <view v-else class="compactProductPlaceholder">选择商品</view>
                <view class="compactProductArrow">›</view>
              </view>
              <view class="compactQty">
                <view class="stepper compactStepper" @tap.stop>
                  <view class="stepBtn" @tap="decQty(idx)">−</view>
                  <view class="stepVal">{{ qtyStr(line) }}</view>
                  <view class="stepBtn" @tap="incQty(idx)">+</view>
                </view>
              </view>
            </view>
            <view v-if="line.product_id" class="compactSpec">
              <view class="compactSpecLabel">规格</view>
              <view v-if="lineUnitOptions(line).length" class="unitPills">
                <view v-for="u in lineUnitOptions(line)" :key="u.value"
                  :class="['unitPill', line.unit === u.value ? 'unitPill--on' : '']"
                  @tap="setLineUnit(idx, u.value, u.spec)">
                  {{ u.label }}
                </view>
              </view>
              <view v-else class="compactSpecEmpty">暂无可售规格</view>
            </view>
          </view>
          <view v-else class="customBox">
            <view class="fieldLabel">记账内容</view>
            <input class="input compactInput" :value="line.product_name" placeholder="如：临时服务费 / 手工收入"
              @input="onCustomNameInput(idx, $event)" />
            <view class="row2">
              <view class="col">
                <view class="fieldLabel mt">单位</view>
                <input class="input compactInput" :value="line.unit" placeholder="次/份/项"
                  @input="onCustomUnitInput(idx, $event)" />
              </view>
              <view class="col">
                <view class="fieldLabel mt">单价</view>
                <input class="input compactInput" type="digit" :value="line.price || ''" placeholder="0.00"
                  @input="onCustomPriceInput(idx, $event)" />
              </view>
            </view>
            <view class="fieldLabel mt">备注</view>
            <input class="input compactInput" :value="line.remark || ''" placeholder="选填"
              @input="onLineRemarkInput(idx, $event)" />
          </view>
          <view v-if="line.is_custom" class="customQtyRow">
            <view class="fieldLabel">数量</view>
            <view class="stepper" @tap.stop>
              <view class="stepBtn" @tap="decQty(idx)">−</view>
              <view class="stepVal">{{ qtyStr(line) }}</view>
              <view class="stepBtn" @tap="incQty(idx)">+</view>
            </view>
          </view>
        </view>
      </view>

      <view class="btnRow">
        <view class="btn btn--ghost" @tap="addLine">+ 添加一行</view>
      </view>

      <view class="card totalCard">
        <view class="totalLabel">金额设置</view>
        <view v-if="isTakeawayChannel" class="amountSummary">
          <view class="amountLine">
            <text>商品标价合计</text>
            <text>¥ {{ formatMoney(markedAmount) }}</text>
          </view>
          <view class="amountLine">
            <text>平台收入金额</text>
            <text>¥ {{ formatMoney(incomeAmount) }}</text>
          </view>
        </view>
        <view v-else class="totalHint">商品单价与每行小计由后端按单位自动取价并计算</view>
        <view class="fieldLabel mt">其他支出</view>
        <input class="input" type="digit" :value="otherExpenseAmount" placeholder="0.00" @input="onOtherExpenseInput" />

        <view class="fieldLabel mt">账单备注</view>
        <textarea class="textarea billRemarkInput" :value="billRemark" maxlength="500" placeholder="填写本张账单的备注信息" @input="onBillRemarkInput" />

        <view class="switchRow mt">
          <view>
            <view class="roK">是否赠酒</view>
            <view class="switchHint">{{ giftWineEnabled ? giftWineSummary : '不赠酒' }}</view>
          </view>
          <Switch color="#111418" :checked="giftWineEnabled" @change="onGiftWineSwitch" />
        </view>
        <view v-if="giftWineEnabled" class="giftWineBox">
          <view class="pickRow" @tap="openGiftWinePicker">
            <view v-if="giftWineProductId" class="pickMain">
              <view class="pickName">{{ giftWineProductName }}</view>
              <view class="pickSub">ID {{ giftWineProductId }}</view>
            </view>
            <view v-else class="pickPlaceholder">点击选择赠酒商品</view>
            <view class="pickArrow">›</view>
          </view>
          <view v-if="giftWineProductId" class="lineReadRow">
            <view class="lrItem lrItem--wide">
              <view class="fieldLabel">规格单位</view>
              <view v-if="giftWineUnitOptions.length" class="unitPills">
                <view v-for="u in giftWineUnitOptions" :key="u.value"
                  :class="['unitPill', giftWineUnit === u.value ? 'unitPill--on' : '']"
                  @tap="setGiftWineUnit(u.value)">
                  {{ u.label }}
                </view>
              </view>
              <view v-if="!giftWineUnitOptions.length" class="lrVal lrVal--hint">
                暂无可售规格
              </view>
              <view v-else-if="giftWineUnitOptions.length < 2" class="lrVal lrVal--hint">
                当前只有一个可售规格
              </view>
            </view>
          </view>
          <view class="giftWineFoot">
            <view class="giftQty">
              <view class="fieldLabel">赠酒数量</view>
              <view class="stepper" @tap.stop>
                <view class="stepBtn" @tap="decGiftWineQty">−</view>
                <input class="stepInput" type="digit" :value="giftWineQuantity" @input="onGiftWineQuantityInput" />
                <view class="stepBtn" @tap="incGiftWineQty">+</view>
              </view>
            </view>
            <view class="giftCost">
              <view class="fieldLabel">赠酒成本</view>
              <view class="netValue">¥ {{ formatMoney(giftWineCostAmount) }}</view>
            </view>
          </view>
        </view>

      </view>

      <view class="btnRow">
        <view :class="['btn', submitting ? 'btn--disabled' : '']" @tap="submit">{{ submitting ? '提交中…' : isEditMode ? '保存账单' : '提交记账' }}
        </view>
      </view>

      <ProductPickerSheet
        v-if="pickerOpen"
        :title="pickerTarget === 'gift' ? '选择赠酒商品' : '选择商品'"
        :tabs="productTabs"
        :active-category="productTab"
        :products="filteredProducts"
        @update:active-category="productTab = $event"
        @select="pickProduct"
        @close="closePicker"
      />

      <view v-if="memberSheetOpen" class="mask" @tap="closeMemberSheet">
        <view class="sheet memberSheet" @tap.stop @touchmove.stop>
          <view class="sheetTitle">选择会员</view>
          <view class="memberSearchRow">
            <input
              class="memberSearchInput"
              :value="memberSearchKeyword"
              placeholder="姓名 / 手机号 / 会员号"
              confirm-type="search"
              @input="onMemberSearchInput"
              @confirm="searchMembers"
            />
            <view class="memberSearchBtn" @tap="searchMembers">搜索</view>
          </view>
          <view class="sheetList memberList" @touchmove.stop>
            <view v-if="!members.length" class="sheetEmpty">暂无会员</view>
            <view
              v-for="member in members"
              :key="member.id"
              :class="['sheetRow', selectedMemberId === Number(member.id || 0) ? 'sheetRow--on' : '']"
              @tap="pickMember(member)"
            >
              <view>
                <view class="sheetName">{{ memberLabel(member) }}</view>
                <view class="sheetSub">会员 #{{ member.id }}</view>
              </view>
            </view>
          </view>
          <view class="sheetClose btn btn--ghost" @tap="closeMemberSheet">关闭</view>
        </view>
      </view>
    </view>
</view>
</template>

<script lang="ts">
import { Switch } from '@tarojs/components'


import Taro, { useDidShow, useRouter } from '@tarojs/taro'


import { computed, ref } from 'vue'


import {
  createStoreAccount,
  getStoreAccountDetail,
  listAllInventories,
  listDictDataByTypeCode,
  listMembers,
  listProductUnitSpecs,
  listAllStoreSupplierProducts,
  updateStoreAccount,
  type Member,
  type StoreAccount
} from '../../services/api'


import ProductPickerSheet from '../../components/ProductPickerSheet.vue'


import { useAuthStore } from '../../stores/auth'

export default {
  components: { ProductPickerSheet },
  setup() {
    const auth = useAuthStore()
    
    
    const router = useRouter()


    const editAccountId = Number(router.params?.id || 0)


    const isEditMode = computed(() => String(router.params?.mode || '') === 'edit' && editAccountId > 0)


    const editLoaded = ref(false)


    const editAccountCanceled = ref(false)
    
    
    
    const channelOptions = ref<any[]>([])
    
    
    const channelDictLoading = ref(false)
    
    
    const channel = ref('')
    
    
    const members = ref<Member[]>([])
    
    
    const memberSearchKeyword = ref('')
    
    
    const selectedMemberId = ref(0)
    
    
    const bindMemberEnabled = ref(false)
    
    
    const memberSheetOpen = ref(false)
    
    
    const paymentStatus = ref(1)
    
    
    const otherExpenseAmount = ref('')
    
    
    const orderNo = ref('')
    
    
    const incomeAmount = ref('')


    const billRemark = ref('')
    
    
    const supplementDate = ref(defaultSupplementDate())
    
    
    function newLine() {
      return { product_id: 0, quantity: 1, unit: '', spec: '', price: 0, amount: 0, list_price: 0, product_name: '', remark: '', is_custom: false }
    }
    
    
    
    const lines = ref<any[]>([newLine()])
    
    
    const submitting = ref(false)
    
    
    
    const pickerOpen = ref(false)
    
    
    const pickerLine = ref(0)
    
    
    const pickerTarget = ref<'line' | 'gift'>('line')
    
    
    const products = ref<any[]>([])
    
    
    const categorySource = ref<any[]>([])
    
    
    const productTab = ref('all')
    
    
    const unitOptionsMap = ref({})
    
    
    const initialModeApplied = ref(false)
    
    
    const giftWineEnabled = ref(false)
    
    
    const giftWineProductPath = ref<Array<string | number>>([])
    
    
    const giftWineProductId = ref(0)
    
    
    const giftWineProductName = ref('')
    
    
    const giftWineUnit = ref('')
    
    
    const giftWineQuantity = ref('1')
    
    
    const isSupplementMode = computed(() => String(router.params?.mode || '') === 'supplement')
    
    
    const channelLabel = computed(() => {
      const o = channelOptions.value.find((c) => c.value === channel.value)
      return o?.label || channel.value || '—'
    })
    
    
    
    const channelIndex = computed(() => {
      const i = channelOptions.value.findIndex((c) => c.value === channel.value)
      return i >= 0 ? i : 0
    })
    
    
    const memberOptions = computed(() => [
      { label: '不绑定会员', value: 0 },
      ...members.value.map((m) => ({ label: memberLabel(m), value: Number(m.id || 0) }))
    ])
    
    
    const memberIndex = computed(() => {
      const i = memberOptions.value.findIndex((m) => m.value === selectedMemberId.value)
      return i >= 0 ? i : 0
    })
    
    
    const selectedMemberLabel = computed(() => memberOptions.value[memberIndex.value]?.label || '不绑定会员')
    
    
    const isTakeawayChannel = computed(() => {
      const text = `${channel.value} ${channelLabel.value}`.toLowerCase()
      return [
        '外卖',
        '美团',
        '饿了么',
        '淘宝',
        '闪购',
        '京东',
        '商城',
        '小程序',
        'waimai',
        'takeaway',
        'delivery',
        'meituan',
        'eleme',
        'elm',
        'taobao',
        'shangou',
        'jingdong',
        'jd',
        'mall',
        'miniapp'
      ].some((keyword) => text.includes(keyword))
    })
    
    
    const productTabs = computed(() => {
      const seen = new Map()
      categorySource.value.forEach((p) => {
        const id = Number(p?.category_id || 0)
        const name = String(p?.category_name || '').trim()
        const sort = Number(p?.category_sort)
        if (id > 0 && name && !seen.has(id)) {
          seen.set(id, {
            label: name,
            sort: Number.isFinite(sort) ? sort : null
          })
        }
      })
      const tabs = [{ label: '全部分类', value: 'all' }]
      Array.from(seen.entries())
        .sort(([idA, a], [idB, b]) => compareSort(a.sort, b.sort) || compareNumber(Number(idA), Number(idB)))
        .forEach(([id, item]) => tabs.push({ label: item.label, value: String(id) }))
      return tabs
    })
    
    
    const filteredProducts = computed(() => {
      const rows = productTab.value === 'all'
        ? products.value
        : products.value.filter((p) => String(Number(p?.category_id || 0)) === productTab.value)

      return [...rows].sort(compareProductRows)
    })

    function compareNumber(a, b) {
      return a - b
    }

    function compareSort(a, b) {
      const left = Number(a)
      const right = Number(b)
      const leftValid = Number.isFinite(left)
      const rightValid = Number.isFinite(right)
      if (!leftValid && !rightValid) return 0
      if (!leftValid) return 1
      if (!rightValid) return -1
      return left - right
    }

    function getProductCategorySort(product) {
      const sort = Number(
        product?.category_sort ??
        product?.category?.sort ??
        product?.product?.category?.sort
      )
      return Number.isFinite(sort) ? sort : null
    }

    function compareProductRows(a, b) {
      const categorySort = compareSort(getProductCategorySort(a), getProductCategorySort(b))
      if (categorySort) return categorySort

      const categoryID = compareNumber(getProductCategoryId(a), getProductCategoryId(b))
      if (categoryID) return categoryID

      const name = getSupplierProductName(a, '').localeCompare(getSupplierProductName(b, ''), 'zh-Hans')
      if (name) return name

      return compareNumber(getSupplierProductId(a), getSupplierProductId(b))
    }

    const markedAmount = computed(() => {
      return lines.value.reduce((sum, line) => sum + lineMarkedAmount(line), 0)
    })
    
    
    const giftWineUnitOptions = computed(() => {
      const pid = Number(giftWineProductId.value || 0)
      if (!pid) return []
      return unitOptionsMap.value[pid] || []
    })
    
    
    const selectedGiftWineUnit = computed(() => {
      return giftWineUnitOptions.value.find((u) => u.value === giftWineUnit.value) || giftWineUnitOptions.value[0] || null
    })
    
    
    const giftWineCostAmount = computed(() => {
      if (!giftWineEnabled.value) return 0
      const qty = Number(giftWineQuantity.value || 0)
      const cost = Number(selectedGiftWineUnit.value?.cost_price || 0)
      return qty > 0 && cost > 0 ? Math.round(qty * cost * 100) / 100 : 0
    })
    
    
    const giftWineSummary = computed(() => {
      if (!giftWineProductId.value) return '请选择赠酒商品'
      const qty = Number(giftWineQuantity.value || 0)
      const q = Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/\.?0+$/, '')
      return `${giftWineProductName.value || '赠酒商品'} ${q || 0}${giftWineUnit.value || ''}`
    })
    
    
    const todayDate = computed(() => dateText(new Date()))
    
    
    
    function mapDictOptions(rows) {
      return rows
        .map((r) => ({
          label: String(r.label || r.value || '').trim() || String(r.value || ''),
          value: String(r.value || '').trim()
        }))
        .filter((o) => o.value)
    }
    
    
    
    function pickDefaultValue(rows) {
      const def = rows.find((r) => r.is_default)
      return String(def?.value || rows[0]?.value || '').trim()
    }
    
    
    
    function dateText(date) {
      const y = date.getFullYear()
      const m = String(date.getMonth() + 1).padStart(2, '0')
      const d = String(date.getDate()).padStart(2, '0')
      return `${y}-${m}-${d}`
    }
    
    
    
    function defaultSupplementDate() {
      const d = new Date()
      d.setDate(d.getDate() - 1)
      return dateText(d)
    }
    
    
    
    function onSupplementDateChange(e) {
      supplementDate.value = String(e?.detail?.value || '')
    }
    
    
    
    function getProductCategoryId(product) {
      return Number(product?.category_id || product?.category?.id || product?.product?.category_id || product?.product?.category?.id || 0)
    }
    
    
    
    function getProductCategoryName(product) {
      return String(product?.category?.name || product?.category_name || product?.product?.category?.name || product?.product?.category_name || '').trim()
    }
    
    
    
    function getSupplierProductId(product) {
      return Number(product?.product_id || product?.product?.id || product?.id || 0)
    }
    
    
    
    function getSupplierProductName(product, fallback) {
      return String(product?.product_name || product?.name || product?.product?.product_name || product?.product?.name || fallback || '').trim()
    }
    
    
    
    function getSupplierProductUnit(product, fallback) {
      return String(product?.unit || product?.product?.unit || fallback || '').trim()
    }
    
    
    
    function getSupplierProductPrice(product) {
      const n = Number(product?.sale_price || product?.price || product?.bottle_price || product?.product?.sale_price || product?.product?.price || 0)
      return Number.isFinite(n) && n > 0 ? n : 0
    }
    
    
    
    function productPathOf(product) {
      const categoryId = getProductCategoryId(product)
      const productId = Number(product?.product_id || product?.id || 0)
      return categoryId > 0 ? [categoryId, productId] : [productId]
    }
    
    
    
    async function loadChannelDict() {
      if (!auth.token) return
      channelDictLoading.value = true
      try {
        const rows = await listDictDataByTypeCode(auth.token, 'sales_channel')
        channelOptions.value = mapDictOptions(rows)
        const allowed = new Set(channelOptions.value.map((o) => o.value))
        if (!channel.value || !allowed.has(channel.value)) {
          channel.value = pickDefaultValue(rows) || ''
        }
      } catch (err) {
        channelOptions.value = []
        Taro.showToast({ title: err?.message || '加载销售渠道失败', icon: 'none' })
      } finally {
        channelDictLoading.value = false
      }
    }
    
    
    
    function memberLabel(member) {
      const name = String(member?.name || '').trim()
      const phone = String(member?.phone || '').trim()
      if (name && phone) return `${name}(${phone})`
      return name || phone || `会员 #${member?.id || ''}`
    }
    
    
    
    function onMemberSearchInput(e) {
      memberSearchKeyword.value = String(e?.detail?.value || '')
    }
    
    
    
    function searchMembers() {
      void loadMembers(memberSearchKeyword.value.trim())
    }
    
    
    
    function onBindMemberSwitch(e) {
      bindMemberEnabled.value = Boolean(e?.detail?.value)
      if (bindMemberEnabled.value) {
        memberSheetOpen.value = true
        void loadMembers(memberSearchKeyword.value.trim())
        return
      }
      selectedMemberId.value = 0
      memberSheetOpen.value = false
    }
    
    
    
    function pickMember(member) {
      selectedMemberId.value = Number(member?.id || 0)
      bindMemberEnabled.value = selectedMemberId.value > 0
      memberSheetOpen.value = false
    }
    
    
    
    function closeMemberSheet() {
      memberSheetOpen.value = false
      if (!selectedMemberId.value) bindMemberEnabled.value = false
    }
    
    
    
    function addLine() {
      lines.value.push(newLine())
    }
    
    
    
    function removeLine(i) {
      lines.value.splice(i, 1)
    }
    
    
    
    function qtyStr(line) {
      const n = Number(line.quantity || 1)
      if (!Number.isFinite(n)) return '1'
      return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '')
    }
    
    
    
    function moneyInputValue(e) {
      const raw = String(e?.detail?.value || '').replace(/[^\d.]/g, '')
      const [head, ...tail] = raw.split('.')
      return tail.length ? `${head}.${tail.join('').slice(0, 2)}` : head
    }



    function numericOrderNo(value) {
      return String(value || '').replace(/\D/g, '').slice(0, 32)
    }
    
    
    
    function onOtherExpenseInput(e) {
      otherExpenseAmount.value = moneyInputValue(e)
    }
    
    
    
    function onOrderNoInput(e) {
      orderNo.value = numericOrderNo(e?.detail?.value)
    }
    
    
    
    function onIncomeAmountInput(e) {
      incomeAmount.value = moneyInputValue(e)
    }
    
    
    
    function onChannelChange(e) {
      const idx = Number(e?.detail?.value ?? -1)
      if (!Number.isInteger(idx) || idx < 0 || idx >= channelOptions.value.length) return
      channel.value = channelOptions.value[idx]?.value || ''
      if (isTakeawayChannel.value) orderNo.value = numericOrderNo(orderNo.value)
    }
    
    
    
    function setLineMode(i, isCustom) {
      const line = lines.value[i]
      if (!line) return
      line.is_custom = Boolean(isCustom)
      line.product_id = 0
      line.product_name = ''
      line.unit = ''
      line.spec = ''
      line.price = 0
      line.amount = 0
      line.list_price = 0
      line.remark = ''
    }
    
    
    
    function onCustomNameInput(i, e) {
      const line = lines.value[i]
      if (!line) return
      line.product_name = String(e?.detail?.value || '')
    }
    
    
    
    function onCustomUnitInput(i, e) {
      const line = lines.value[i]
      if (!line) return
      line.unit = String(e?.detail?.value || '')
      line.spec = line.unit
    }
    
    
    
    function onCustomPriceInput(i, e) {
      const line = lines.value[i]
      if (!line) return
      const n = Number(String(e?.detail?.value || '').replace(/[^\d.]/g, ''))
      line.price = Number.isFinite(n) && n >= 0 ? n : 0
    }
    
    
    
    function onLineRemarkInput(i, e) {
      const line = lines.value[i]
      if (!line) return
      line.remark = String(e?.detail?.value || '')
    }



    function onBillRemarkInput(e) {
      billRemark.value = String(e?.detail?.value || '')
    }
    
    
    
    function setLineUnit(i, unit, spec) {
      const line = lines.value[i]
      if (!line) return
      line.unit = unit
      line.spec = spec
      const opt = lineUnitOptions(line).find((o) => o.value === unit)
      line.list_price = Number(opt?.sale_price || 0)
    }
    
    
    
    function setGiftWineUnit(unit) {
      giftWineUnit.value = String(unit || '').trim()
    }
    
    
    
    function lineUnitOptions(line) {
      const pid = Number(line?.product_id || 0)
      if (!pid) return []
      return unitOptionsMap.value[pid] || []
    }
    
    
    
    function buildUnitOptions(specs) {
      const enabled = specs
        .filter((s) => s?.is_enabled !== false && s?.is_saleable === true)
        .map((s) => {
          const label = String(s?.unit_name || s?.unit_code || '').trim()
          const factor = Number(s?.factor_to_base || 1)
          return {
            label,
            value: label,
            spec: label,
            factor,
            cost_price: Number(s?.cost_price || 0),
            sale_price: Number(s?.sale_price || 0)
          }
        })
        .filter((o) => o.value)
    
      const dedup: any[] = []
      const seen = new Set()
      enabled
        .sort((a, b) => a.factor - b.factor)
        .forEach((o) => {
          if (seen.has(o.value)) return
          seen.add(o.value)
          dedup.push({ label: o.label, value: o.value, spec: o.spec, cost_price: o.cost_price, sale_price: o.sale_price })
        })
      return dedup
    }
    
    
    
    function applyProductUnitOptions(productId, opts) {
      unitOptionsMap.value[productId] = opts
      for (const line of lines.value) {
        if (Number(line?.product_id || 0) !== productId) continue
        if (!opts.length) {
          line.unit = ''
          line.spec = ''
          line.list_price = 0
          continue
        }
        const current = opts.find((o) => o.value === line.unit)
        const selected = current || opts[0]
        line.unit = selected.value
        line.spec = selected.spec
        line.list_price = Number(selected?.sale_price || 0)
      }
      if (Number(giftWineProductId.value || 0) !== productId) return
      const currentGiftUnit = opts.find((o) => o.value === giftWineUnit.value)
      giftWineUnit.value = currentGiftUnit?.value || opts[0]?.value || ''
    }



    async function loadUnitOptionsForProduct(productId) {
      if (!auth.token || !productId) return
      try {
        const specs = await listProductUnitSpecs(auth.token, productId)
        const opts = buildUnitOptions(specs)
        applyProductUnitOptions(productId, opts)
      } catch {
        applyProductUnitOptions(productId, [])
        Taro.showToast({ title: '商品规格加载失败，请重新选择商品', icon: 'none' })
      }
    }
    
    
    
    function incQty(i) {
      const line = lines.value[i]
      if (!line) return
      const q = Number(line.quantity || 1)
      line.quantity = Math.round((q + 1) * 100) / 100
    }
    
    
    
    function decQty(i) {
      const line = lines.value[i]
      if (!line) return
      const q = Number(line.quantity || 1)
      line.quantity = Math.max(1, Math.round((q - 1) * 100) / 100)
    }
    
    
    
    function openPicker(lineIdx) {
      pickerTarget.value = 'line'
      pickerLine.value = lineIdx
      productTab.value = 'all'
      pickerOpen.value = true
      void loadProducts()
    }
    
    
    
    function openGiftWinePicker() {
      pickerTarget.value = 'gift'
      productTab.value = 'all'
      pickerOpen.value = true
      void loadProducts()
    }
    
    
    
    function closePicker() {
      pickerOpen.value = false
    }
    
    
    
    async function loadProducts() {
      if (!auth.token) return
      try {
        const storeId = auth.storeId || undefined
        const [inventories, supplierProducts] = await Promise.all([
          listAllInventories(auth.token, { store_id: storeId }),
          listAllStoreSupplierProducts(auth.token, { store_id: storeId })
        ])
        const inventoryByProductId = new Map()
        categorySource.value = supplierProducts.map((p) => ({
          category_id: getProductCategoryId(p),
          category_name: getProductCategoryName(p),
          category_sort: getProductCategorySort(p)
        }))
        inventories.forEach((inv) => {
          const pid = Number(inv?.product_id || 0)
          if (pid > 0) inventoryByProductId.set(pid, inv)
        })
        const rows: any[] = []
        const supplierProductIds = new Set()
        supplierProducts.forEach((p) => {
          const pid = getSupplierProductId(p)
          if (pid <= 0) return
          supplierProductIds.add(pid)
          const inv = inventoryByProductId.get(pid)
          rows.push({
            id: pid,
            product_id: pid,
            product_name: getSupplierProductName(p, inv?.product_name || `商品 #${pid}`),
            quantity: inv?.quantity ?? 0,
            unit: inv?.unit || getSupplierProductUnit(p, ''),
            list_price: getSupplierProductPrice(p),
            category_id: getProductCategoryId(p),
            category_name: getProductCategoryName(p),
            category_sort: getProductCategorySort(p)
          })
        })
        inventories.forEach((inv) => {
          const pid = Number(inv?.product_id || 0)
          if (pid <= 0 || supplierProductIds.has(pid)) return
          rows.push({
            ...inv,
            category_id: 0,
            category_name: '',
            category_sort: null
          })
        })
        products.value = rows
        if (!productTabs.value.some((tab) => tab.value === productTab.value)) {
          productTab.value = 'all'
        }
      } catch (err) {
        Taro.showToast({ title: err?.message || '加载库存商品失败', icon: 'none' })
      }
    }
    
    
    
    async function loadMembers(keyword = '') {
      if (!auth.token) return
      try {
        members.value = await listMembers(auth.token, {
          keyword: keyword || undefined,
          page: 1,
          page_size: 100
        })
      } catch {
        members.value = []
      }
    }
    
    
    
    function applyInitialMode() {
      if (initialModeApplied.value) return
      initialModeApplied.value = true
      const mode = String(router.params?.mode || '')
      if (mode === 'edit') {
        return
      }
      if (mode === 'custom') {
        lines.value = [newLine()]
        setLineMode(0, true)
      } else if (mode === 'quick') {
        lines.value = [newLine()]
        setLineMode(0, false)
      } else if (mode === 'supplement') {
        lines.value = [newLine()]
        setLineMode(0, false)
        supplementDate.value = supplementDate.value || defaultSupplementDate()
      }
    }



    function accountItemToLine(item: any) {
      const productId = Number(item?.product_id || 0)
      const unit = String(item?.unit || item?.spec || '').trim()
      return {
        product_id: productId,
        product_name: String(item?.product_name || '').trim(),
        quantity: Number(item?.quantity || 1),
        unit,
        spec: String(item?.spec || unit).trim(),
        price: Number(item?.price || 0),
        amount: Number(item?.amount || 0),
        list_price: Number(item?.price || 0),
        remark: String(item?.remark || ''),
        is_custom: productId === 0
      }
    }



    async function loadEditAccount() {
      if (!auth.token || !isEditMode.value || editLoaded.value) return
      const account = await getStoreAccountDetail(auth.token, editAccountId) as StoreAccount
      if (account.is_read_only || account.source_type === 'b2b_supply_order') {
        editLoaded.value = true
        Taro.showToast({ title: 'B2B账单仅供查看', icon: 'none' })
        setTimeout(() => {
          Taro.redirectTo({ url: `/pages/accounting/detail?id=${editAccountId}` })
        }, 300)
        return
      }
      if (account.is_canceled) {
        editAccountCanceled.value = true
        editLoaded.value = true
        Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
        setTimeout(() => {
          Taro.redirectTo({ url: `/pages/accounting/detail?id=${editAccountId}` })
        }, 300)
        return
      }
      channel.value = String(account.channel || '')
      paymentStatus.value = Number(account.payment_status || 1) === 2 ? 2 : 1
      selectedMemberId.value = Number(account.member_id || 0)
      bindMemberEnabled.value = selectedMemberId.value > 0
      if (account.member && !members.value.some((member) => Number(member.id) === selectedMemberId.value)) {
        members.value = [account.member, ...members.value]
      }
      otherExpenseAmount.value = String(account.other_expense_amount ?? '')
      orderNo.value = isTakeawayChannel.value ? numericOrderNo(account.order_no) : String(account.order_no || '')
      incomeAmount.value = String(account.total_amount ?? account.income_amount ?? '')
      billRemark.value = String(account.remark || '')
      giftWineEnabled.value = Number(account.is_gift_wine || 0) === 1
      giftWineProductId.value = Number(account.gift_wine_product_id || 0)
      giftWineProductName.value = String(account.gift_wine_product_name || '')
      giftWineProductPath.value = giftWineProductId.value > 0 ? [giftWineProductId.value] : []
      giftWineUnit.value = String(account.gift_wine_unit || '')
      giftWineQuantity.value = String(account.gift_wine_quantity || 1)
      lines.value = Array.isArray(account.items) && account.items.length
        ? account.items.map(accountItemToLine)
        : [newLine()]
      editLoaded.value = true
      Taro.setNavigationBarTitle({ title: '编辑记账' })
      await Promise.all(lines.value
        .filter((line) => !line.is_custom && Number(line.product_id || 0) > 0)
        .map((line) => loadUnitOptionsForProduct(Number(line.product_id))))
    }



    async function initializePage() {
      applyInitialMode()
      await Promise.all([loadChannelDict(), loadProducts(), loadMembers()])
      await loadEditAccount()
    }
    
    
    
    function pickProduct(p) {
      if (pickerTarget.value === 'gift') {
        pickGiftWineProduct(p)
        return
      }
      const i = pickerLine.value
      const row = lines.value[i]
      const pid = Number(p.product_id || 0)
      if (!pid) return
      row.product_id = pid
      row.product_name = p.product_name || `商品 #${pid}`
      row.unit = ''
      row.spec = ''
      row.list_price = Number(p.list_price || 0)
      row.price = undefined
      row.amount = undefined
      void loadUnitOptionsForProduct(pid)
      closePicker()
    }
    
    
    
    function pickGiftWineProduct(p) {
      const pid = Number(p.product_id || 0)
      if (!pid) return
      giftWineProductId.value = pid
      giftWineProductName.value = p.product_name || `商品 #${pid}`
      giftWineProductPath.value = productPathOf(p)
      giftWineUnit.value = ''
      if (!(Number(giftWineQuantity.value || 0) > 0)) giftWineQuantity.value = '1'
      void loadUnitOptionsForProduct(pid)
      closePicker()
    }
    
    
    
    function onGiftWineSwitch(e) {
      giftWineEnabled.value = Boolean(e?.detail?.value)
      if (giftWineEnabled.value) {
        if (!giftWineQuantity.value) giftWineQuantity.value = '1'
        return
      }
      giftWineProductPath.value = []
      giftWineProductId.value = 0
      giftWineProductName.value = ''
      giftWineUnit.value = ''
      giftWineQuantity.value = '1'
    }
    
    
    
    function onGiftWineQuantityInput(e) {
      giftWineQuantity.value = moneyInputValue(e)
    }
    
    
    
    function incGiftWineQty() {
      const q = Number(giftWineQuantity.value || 1)
      giftWineQuantity.value = String(Math.round((q + 1) * 100) / 100)
    }
    
    
    
    function decGiftWineQty() {
      const q = Number(giftWineQuantity.value || 1)
      giftWineQuantity.value = String(Math.max(1, Math.round((q - 1) * 100) / 100))
    }
    
    
    
    function lineMarkedAmount(line) {
      const qty = Number(line?.quantity || 0)
      if (!(qty > 0)) return 0
      if (line?.is_custom) {
        const price = Number(line?.price || 0)
        return price > 0 ? Math.round(qty * price * 100) / 100 : 0
      }
      const price = Number(line?.list_price || 0)
      return price > 0 ? Math.round(qty * price * 100) / 100 : 0
    }
    
    
    
    function formatMoney(v) {
      const n = Number(v || 0)
      return Number.isFinite(n) ? n.toFixed(2) : '0.00'
    }
    
    
    
    async function submit() {
      if (!auth.token) return
      if (isEditMode.value && editAccountCanceled.value) {
        Taro.showToast({ title: '已作废订单不可编辑', icon: 'none' })
        return
      }
      if (!channel.value) {
        Taro.showToast({ title: channelOptions.value.length ? '请选择销售渠道' : '销售渠道字典未配置', icon: 'none' })
        return
      }
      if (isTakeawayChannel.value && !orderNo.value) {
        Taro.showToast({ title: '请输入纯数字外卖订单号', icon: 'none' })
        return
      }
      const items: any[] = []
      let hasMissingUnit = false
      for (const line of lines.value) {
        if (line.is_custom) {
          const name = String(line.product_name || '').trim()
          const unit = String(line.unit || '').trim()
          const qty = Number(line.quantity)
          const price = Number(line.price || 0)
          if (!name && !unit && !price) continue
          if (!name) {
            Taro.showToast({ title: '请填写自定义记账内容', icon: 'none' })
            return
          }
          if (!unit) {
            Taro.showToast({ title: `请填写「${name}」单位`, icon: 'none' })
            return
          }
          if (!(qty > 0) || !(price > 0)) {
            Taro.showToast({ title: `请填写「${name}」数量和单价`, icon: 'none' })
            return
          }
          items.push({
            product_id: 0,
            product_name: name,
            quantity: qty,
            unit,
            price,
            amount: Math.round(qty * price * 100) / 100,
            remark: line.remark || undefined
          })
          continue
        }
        if (!line.product_id) continue
        const qty = Number(line.quantity)
        if (!(qty > 0)) continue
        const unit = String(line.unit || '').trim()
        if (!unit) {
          hasMissingUnit = true
          continue
        }
        items.push({
          product_id: line.product_id,
          quantity: qty,
          unit,
          spec: line.spec || undefined,
          // 不传 price/amount，后端按单位自动取 bottle_price/case_price 并计算小计
          remark: line.remark || undefined
        })
      }
      if (hasMissingUnit) {
        Taro.showToast({ title: '请为商品选择单位', icon: 'none' })
        return
      }
      if (!items.length) {
        Taro.showToast({ title: '请完善至少一行商品（含单位）', icon: 'none' })
        return
      }
      if (giftWineEnabled.value) {
        if (!giftWineProductId.value) {
          Taro.showToast({ title: '请选择赠酒商品', icon: 'none' })
          return
        }
        if (!giftWineUnit.value) {
          Taro.showToast({ title: '请选择赠酒规格单位', icon: 'none' })
          return
        }
        if (!(Number(giftWineQuantity.value || 0) > 0)) {
          Taro.showToast({ title: '请填写赠酒数量', icon: 'none' })
          return
        }
        if (!(giftWineCostAmount.value > 0)) {
          Taro.showToast({ title: '赠酒商品未维护规格成本价', icon: 'none' })
          return
        }
      }
      if (isSupplementMode.value && !supplementDate.value) {
        Taro.showToast({ title: '请选择补记账日期', icon: 'none' })
        return
      }
      submitting.value = true
      try {
        let targetAccountId = editAccountId
        const payload: any = {
          channel: channel.value,
          other_expense_amount: Number(otherExpenseAmount.value || 0),
          remark: billRemark.value.trim() || undefined,
          payment_status: paymentStatus.value,
          member_id: bindMemberEnabled.value && selectedMemberId.value > 0 ? selectedMemberId.value : 0,
          is_supplement: isSupplementMode.value ? 1 : 0,
          is_gift_wine: giftWineEnabled.value ? 1 : 0,
          gift_wine_product_path: giftWineEnabled.value ? giftWineProductPath.value : [],
          gift_wine_product_id: giftWineEnabled.value ? giftWineProductId.value : 0,
          gift_wine_unit: giftWineEnabled.value ? giftWineUnit.value : '',
          gift_wine_quantity: giftWineEnabled.value ? Number(giftWineQuantity.value || 0) : 0,
          gift_wine_cost_amount: giftWineEnabled.value ? giftWineCostAmount.value : 0,
          items
        }
        if (isSupplementMode.value) {
          payload.account_date = supplementDate.value
        }
        if (isTakeawayChannel.value) {
          if (orderNo.value.trim()) payload.order_no = orderNo.value.trim()
          if (incomeAmount.value !== '') payload.income_amount = Number(incomeAmount.value || 0)
          if (!payload.remark) payload.remark = `${channelLabel.value}外卖订单`
        }
        if (isEditMode.value) {
          await updateStoreAccount(auth.token, editAccountId, payload)
          Taro.showToast({ title: '已更新', icon: 'success' })
        } else {
          const account = await createStoreAccount(auth.token, payload)
          targetAccountId = account.id
          Taro.showToast({ title: '已创建', icon: 'success' })
        }
        setTimeout(() => {
          Taro.redirectTo({ url: `/pages/accounting/detail?id=${targetAccountId}` })
        }, 400)
      } catch (err) {
        Taro.showToast({ title: err?.message || '提交失败', icon: 'none' })
      } finally {
        submitting.value = false
      }
    }
    
    
    
    useDidShow(() => {
      void initializePage()
    })

    return {
      Switch,
      Taro,
      useDidShow,
      useRouter,
      computed,
      ref,
      createStoreAccount,
      getStoreAccountDetail,
      listAllInventories,
      listDictDataByTypeCode,
      listMembers,
      listProductUnitSpecs,
      listAllStoreSupplierProducts,
      updateStoreAccount,
      ProductPickerSheet,
      useAuthStore,
      auth,
      router,
      editAccountId,
      isEditMode,
      editLoaded,
      editAccountCanceled,
      channelOptions,
      channelDictLoading,
      channel,
      members,
      memberSearchKeyword,
      selectedMemberId,
      bindMemberEnabled,
      memberSheetOpen,
      paymentStatus,
      otherExpenseAmount,
      orderNo,
      incomeAmount,
      billRemark,
      supplementDate,
      newLine,
      lines,
      submitting,
      pickerOpen,
      pickerLine,
      pickerTarget,
      products,
      categorySource,
      productTab,
      unitOptionsMap,
      initialModeApplied,
      giftWineEnabled,
      giftWineProductPath,
      giftWineProductId,
      giftWineProductName,
      giftWineUnit,
      giftWineQuantity,
      isSupplementMode,
      channelLabel,
      channelIndex,
      memberOptions,
      memberIndex,
      selectedMemberLabel,
      isTakeawayChannel,
      productTabs,
      filteredProducts,
      markedAmount,
      giftWineUnitOptions,
      selectedGiftWineUnit,
      giftWineCostAmount,
      giftWineSummary,
      todayDate,
      mapDictOptions,
      pickDefaultValue,
      dateText,
      defaultSupplementDate,
      onSupplementDateChange,
      getProductCategoryId,
      getProductCategoryName,
      getSupplierProductId,
      getSupplierProductName,
      getSupplierProductUnit,
      getSupplierProductPrice,
      productPathOf,
      loadChannelDict,
      memberLabel,
      onMemberSearchInput,
      searchMembers,
      onBindMemberSwitch,
      pickMember,
      closeMemberSheet,
      addLine,
      removeLine,
      qtyStr,
      moneyInputValue,
      onOtherExpenseInput,
      onOrderNoInput,
      onIncomeAmountInput,
      onBillRemarkInput,
      onChannelChange,
      setLineMode,
      onCustomNameInput,
      onCustomUnitInput,
      onCustomPriceInput,
      onLineRemarkInput,
      setLineUnit,
      setGiftWineUnit,
      lineUnitOptions,
      buildUnitOptions,
      loadUnitOptionsForProduct,
      incQty,
      decQty,
      openPicker,
      openGiftWinePicker,
      closePicker,
      loadProducts,
      loadMembers,
      applyInitialMode,
      accountItemToLine,
      loadEditAccount,
      initializePage,
      pickProduct,
      pickGiftWineProduct,
      onGiftWineSwitch,
      onGiftWineQuantityInput,
      incGiftWineQty,
      decGiftWineQty,
      lineMarkedAmount,
      formatMoney,
      submit,
    }
  }
}
</script>

<style lang="less" src="./create.less"></style>
