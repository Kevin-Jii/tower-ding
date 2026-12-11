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

      <view v-if="isPlatformOrderChannel" class="card takeawayCard">
        <view class="totalLabel">{{ platformOrderKind }}订单</view>
        <view class="takeawayHint">{{ channelLabel }} 实际收入会覆盖商品明细销售额，商品明细只用于扣库存和成本核算</view>
        <view class="takeawayFields">
          <view class="takeawayField">
            <view class="fieldLabel">{{ platformOrderKind }}订单号</view>
            <input class="input takeawayInput" type="number" maxlength="32" :value="orderNo" :placeholder="isGroupBuyChannel ? '请输入团购订单号' : '如：1'"
              @input="onOrderNoInput" />
          </view>
          <view class="takeawayField">
            <view class="fieldLabel">{{ isGroupBuyChannel ? '团购金额（自定义）' : '平台收入金额' }}</view>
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
        <view v-if="isPlatformOrderChannel" class="amountSummary">
          <view class="amountLine">
            <text>商品标价合计</text>
            <text>¥ {{ formatMoney(markedAmount) }}</text>
          </view>
          <view class="amountLine">
            <text>{{ isGroupBuyChannel ? '团购金额' : '平台收入金额' }}</text>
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

<script setup lang="ts">
import { Switch } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import { computed, ref } from 'vue'

import {
  createStoreAccount,
  getStoreAccountDetail,
  listDictDataByTypeCode,
  updateStoreAccount,
  type CreateStoreAccountItemReq,
  type CreateStoreAccountReq,
  type DictData,
  type DictOption,
  type StoreAccount
} from '../../services/api'
import ProductPickerSheet from '../../components/ProductPickerSheet.vue'
import { useAuthStore } from '../../stores/auth'
import { toast, toastError, toastSuccess } from '../../shared/feedback'
import { formatMoney, moneyInputValue } from '../../shared/format'
import { memberLabel } from '../../shared/member'
import type { ValueChangeEvent } from '../../shared/ui'
import { useAccountLines } from './use-account-lines'
import { useGiftWine } from './use-gift-wine'
import { useMemberBinding } from './use-member-binding'
import { useProductPicker, type UnitOption } from './use-product-picker'

const auth = useAuthStore()


const router = useRouter()


const editAccountId = Number(router.params?.id || 0)


const isEditMode = computed(() => String(router.params?.mode || '') === 'edit' && editAccountId > 0)


const editLoaded = ref(false)


const editAccountCanceled = ref(false)


const channelOptions = ref<DictOption[]>([])


const channelDictLoading = ref(false)


const channel = ref('')


const paymentStatus = ref(1)


const otherExpenseAmount = ref('')


const orderNo = ref('')


const incomeAmount = ref('')


const billRemark = ref('')


const supplementDate = ref(defaultSupplementDate())


const submitting = ref(false)


const initialModeApplied = ref(false)


const {
  lines,
  newLine,
  addLine,
  removeLine,
  qtyStr,
  setLineMode,
  onCustomNameInput,
  onCustomUnitInput,
  onCustomPriceInput,
  onLineRemarkInput,
  incQty,
  decQty,
  markedAmount,
  accountItemToLine
} = useAccountLines()

const unitOptionsMap = ref<Record<number, UnitOption[]>>({})

const {
  giftWineEnabled,
  giftWineProductPath,
  giftWineProductId,
  giftWineProductName,
  giftWineUnit,
  giftWineQuantity,
  giftWineUnitOptions,
  giftWineCostAmount,
  giftWineSummary,
  setGiftWineUnit,
  onGiftWineSwitch,
  onGiftWineQuantityInput,
  incGiftWineQty,
  decGiftWineQty
} = useGiftWine({ unitOptionsMap })

const {
  members,
  memberSearchKeyword,
  selectedMemberId,
  bindMemberEnabled,
  memberSheetOpen,
  selectedMemberLabel,
  onMemberSearchInput,
  searchMembers,
  onBindMemberSwitch,
  pickMember,
  closeMemberSheet,
  loadMembers
} = useMemberBinding({ auth })

const {
  pickerOpen,
  pickerTarget,
  productTab,
  productTabs,
  filteredProducts,
  setLineUnit,
  lineUnitOptions,
  loadUnitOptionsForProduct,
  openPicker,
  openGiftWinePicker,
  closePicker,
  loadProducts,
  pickProduct
} = useProductPicker({
  auth,
  lines,
  unitOptionsMap,
  giftWineProductId,
  giftWineProductName,
  giftWineProductPath,
  giftWineUnit,
  giftWineQuantity
})

/** 编辑守卫：提示后跳回详情（B2B 只读 / 已作废共用） */
function blockEdit(message: string) {
  editLoaded.value = true
  toast(message)
  setTimeout(() => {
    Taro.redirectTo({ url: `/pages/accounting/detail?id=${editAccountId}` })
  }, 300)
}


const isSupplementMode = computed(() => String(router.params?.mode || '') === 'supplement')


const channelLabel = computed(() => {
  const o = channelOptions.value.find((c) => c.value === channel.value)
  return o?.label || channel.value || '—'
})


const channelIndex = computed(() => {
  const i = channelOptions.value.findIndex((c) => c.value === channel.value)
  return i >= 0 ? i : 0
})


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


const isGroupBuyChannel = computed(() => {
  const text = `${channel.value} ${channelLabel.value}`.toLowerCase()
  return ['抖音', '团购', '点评', 'douyin', 'tuangou', 'dianping'].some((keyword) => text.includes(keyword))
})


/** 外卖与团购都走平台订单：填订单号 + 自定义金额覆盖明细销售额 */
const isPlatformOrderChannel = computed(() => isTakeawayChannel.value || isGroupBuyChannel.value)


const platformOrderKind = computed(() => (isGroupBuyChannel.value ? '团购' : '外卖'))


const todayDate = computed(() => dateText(new Date()))


function mapDictOptions(rows: DictData[]): DictOption[] {
  return rows
    .map((r) => ({
      label: String(r.label || r.value || '').trim() || String(r.value || ''),
      value: String(r.value || '').trim()
    }))
    .filter((o) => o.value)
}


function pickDefaultValue(rows: DictData[]) {
  const def = rows.find((r) => r.is_default)
  return String(def?.value || rows[0]?.value || '').trim()
}


function dateText(date: Date) {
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


function onSupplementDateChange(e: ValueChangeEvent) {
  supplementDate.value = String(e?.detail?.value || '')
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
    toastError(err, '加载销售渠道失败')
  } finally {
    channelDictLoading.value = false
  }
}


function numericOrderNo(value: unknown) {
  return String(value || '').replace(/\D/g, '').slice(0, 32)
}


function onOtherExpenseInput(e: ValueChangeEvent) {
  otherExpenseAmount.value = moneyInputValue(e)
}


function onOrderNoInput(e: ValueChangeEvent) {
  orderNo.value = numericOrderNo(e?.detail?.value)
}


function onIncomeAmountInput(e: ValueChangeEvent) {
  incomeAmount.value = moneyInputValue(e)
}


function onChannelChange(e: ValueChangeEvent<number>) {
  const idx = Number(e?.detail?.value ?? -1)
  if (!Number.isInteger(idx) || idx < 0 || idx >= channelOptions.value.length) return
  channel.value = channelOptions.value[idx]?.value || ''
  if (isPlatformOrderChannel.value) orderNo.value = numericOrderNo(orderNo.value)
}


function onBillRemarkInput(e: ValueChangeEvent) {
  billRemark.value = String(e?.detail?.value || '')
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


async function loadEditAccount() {
  if (!auth.token || !isEditMode.value || editLoaded.value) return
  const account = await getStoreAccountDetail(auth.token, editAccountId) as StoreAccount
  if (account.is_read_only || account.source_type === 'b2b_supply_order') {
    blockEdit('B2B账单仅供查看')
    return
  }
  if (account.is_canceled) {
    editAccountCanceled.value = true
    blockEdit('已作废订单不可编辑')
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
  orderNo.value = isPlatformOrderChannel.value ? numericOrderNo(account.order_no) : String(account.order_no || '')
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


async function submit() {
  if (!auth.token) return
  if (isEditMode.value && editAccountCanceled.value) {
    toast('已作废订单不可编辑')
    return
  }
  if (!channel.value) {
    toast(channelOptions.value.length ? '请选择销售渠道' : '销售渠道字典未配置')
    return
  }
  if (isPlatformOrderChannel.value && !orderNo.value) {
    toast(isGroupBuyChannel.value ? '请输入团购订单号' : '请输入纯数字外卖订单号')
    return
  }
  const items: CreateStoreAccountItemReq[] = []
  let hasMissingUnit = false
  for (const line of lines.value) {
    if (line.is_custom) {
      const name = String(line.product_name || '').trim()
      const unit = String(line.unit || '').trim()
      const qty = Number(line.quantity)
      const price = Number(line.price || 0)
      if (!name && !unit && !price) continue
      if (!name) {
        toast('请填写自定义记账内容')
        return
      }
      if (!unit) {
        toast(`请填写「${name}」单位`)
        return
      }
      if (!(qty > 0) || !(price > 0)) {
        toast(`请填写「${name}」数量和单价`)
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
    toast('请为商品选择单位')
    return
  }
  if (!items.length) {
    toast('请完善至少一行商品（含单位）')
    return
  }
  if (giftWineEnabled.value) {
    if (!giftWineProductId.value) {
      toast('请选择赠酒商品')
      return
    }
    if (!giftWineUnit.value) {
      toast('请选择赠酒规格单位')
      return
    }
    if (!(Number(giftWineQuantity.value || 0) > 0)) {
      toast('请填写赠酒数量')
      return
    }
    if (!(giftWineCostAmount.value > 0)) {
      toast('赠酒商品未维护规格成本价')
      return
    }
  }
  if (isSupplementMode.value && !supplementDate.value) {
    toast('请选择补记账日期')
    return
  }
  submitting.value = true
  try {
    let targetAccountId = editAccountId
    const payload: CreateStoreAccountReq = {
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
    if (isPlatformOrderChannel.value) {
      if (orderNo.value.trim()) payload.order_no = orderNo.value.trim()
      if (incomeAmount.value !== '') payload.income_amount = Number(incomeAmount.value || 0)
      if (!payload.remark) payload.remark = `${channelLabel.value}${platformOrderKind.value}订单`
    }
    if (isEditMode.value) {
      await updateStoreAccount(auth.token, editAccountId, payload)
      toastSuccess('已更新')
    } else {
      const account = await createStoreAccount(auth.token, payload)
      targetAccountId = account.id
      toastSuccess('已创建')
    }
    setTimeout(() => {
      Taro.redirectTo({ url: `/pages/accounting/detail?id=${targetAccountId}` })
    }, 400)
  } catch (err) {
    toastError(err, '提交失败')
  } finally {
    submitting.value = false
  }
}


useDidShow(() => {
  void initializePage()
})
</script>

<style lang="less" src="./create.less"></style>
