import type { Ref } from 'vue'
import elemeIcon from '../../assets/platforms/eleme.png'
import jdIcon from '../../assets/platforms/jd.png'
import meituanIcon from '../../assets/platforms/meituan.png'
import miniappIcon from '../../assets/platforms/miniapp.png'
import storeIcon from '../../assets/platforms/store.png'
import taobaoIcon from '../../assets/platforms/taobao.png'
import wechatIcon from '../../assets/platforms/wechat.png'
import type { AccountCardViewModel } from './components/account-card-types'
import type { DictData, Member, MemberTag, StoreAccount } from '../../services/api'
import { formatDateTime, parseDateTime, formatMoney, formatQuantity as formatQty, pad2 as pad } from '../../shared/format'
import { memberLabel } from '../../shared/member'
import { toast } from '../../shared/feedback'

export function businessDate() {
  const now = new Date()
  if (now.getHours() < 5) now.setDate(now.getDate() - 1)
  now.setHours(0, 0, 0, 0)
  return now
}

export function businessDateStr() {
  const now = businessDate()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function useAccountDisplay(deps: {
  channelDict: Ref<Record<string, string>>
  members: Ref<Member[]>
}) {
  const { channelDict, members } = deps

  function accountItems(item: StoreAccount) {
    return Array.isArray(item.items) ? item.items : []
  }

  function displayAccountAmount(item: StoreAccount) {
    const total = Number(item.gross_total_amount ?? item.total_amount ?? item.amount ?? 0)
    // const errandFee = Number(item.errand_fee || 0)
    const roundAmount = Number(item.round_amount || 0)
    return Math.max(0, Math.round((total - roundAmount) * 100) / 100)
  }

  function mapDict(rows: DictData[]) {
    const map: Record<string, string> = {}
    rows.forEach((r) => {
      const value = String(r?.value || '').trim()
      if (!value) return
      map[value] = String(r?.label || r?.value || '').trim() || value
    })
    return map
  }

  function channelLabel(channel?: string) {
    const code = String(channel || '').trim()
    if (!code) return '—'
    return channelDict.value[code] || code
  }

  function channelText(item: StoreAccount) {
    return `${item.channel || ''} ${channelLabel(item.channel)}`.toLowerCase()
  }

  function platformInfo(item: StoreAccount) {
    const text = channelText(item)
    if (text.includes('美团') || text.includes('meituan')) {
      return { label: '美团', icon: meituanIcon }
    }
    if (text.includes('饿了么') || text.includes('eleme') || text.includes('elm')) {
      return { label: '饿了么', icon: elemeIcon }
    }
    if (text.includes('淘宝') || text.includes('闪购') || text.includes('taobao') || text.includes('shangou')) {
      return { label: text.includes('闪购') || text.includes('shangou') ? '淘宝闪购' : '淘宝', icon: taobaoIcon }
    }
    if (text.includes('京东') || text.includes('jingdong') || text.includes('jd')) {
      return { label: '京东', icon: jdIcon }
    }
    if (text.includes('商城') || text.includes('小程序') || text.includes('mall') || text.includes('miniapp')) {
      return { label: '商城小程序', icon: miniappIcon }
    }
    if (text.includes('微信') || text.includes('wechat')) {
      return { label: '微信', icon: wechatIcon }
    }
    if (text.includes('线下') || text.includes('门店') || text.includes('offline') || text.includes('store')) {
      return { label: '线下门店', icon: storeIcon }
    }
    return null
  }

  function platformIcon(item: StoreAccount) {
    return platformInfo(item)?.icon || ''
  }

  function platformLabel(item: StoreAccount) {
    return platformInfo(item)?.label || ''
  }

  function orderDisplayNo(item: StoreAccount) {
    if (item.source_type === 'b2b_supply_order' && item.title) return item.title
    return item.order_no || item.account_no || `记账 #${item.id}`
  }

  function accountMember(item: StoreAccount) {
    const memberId = Number(item.member?.id || item.member_id || 0)
    if (!memberId) return item.member || null
    return members.value.find((member) => Number(member.id) === memberId) || item.member || null
  }

  function rowDisplayNo(item: StoreAccount) {
    const member = accountMember(item)
    const name = String(member?.name || '').trim()
    if (!name) return orderDisplayNo(item)
    const phone = String(member?.phone || '').trim()
    return phone ? `${name}-${phone}` : name
  }

  function operatorLabel(item: StoreAccount) {
    const operator = item.operator
    return operator?.nickname || operator?.username || operator?.phone || item.operator_name || '-'
  }

  function isOnlinePaidChannel(item: StoreAccount) {
    const text = channelText(item)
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
  }

  function paymentStatusValue(item: StoreAccount) {
    return Number(item.payment_status || 1) === 2 ? 2 : 1
  }

  function paymentStatusLabel(v?: number) {
    return Number(v || 1) === 2 ? '未支付' : '已支付'
  }

  function isCanceledAccount(item?: StoreAccount | null) {
    return item?.is_canceled === true
  }

  function isReadOnlyAccount(item?: StoreAccount | null) {
    return item?.is_read_only === true || item?.source_type === 'b2b_supply_order'
  }

  function guardEditable(item: StoreAccount): boolean {
    if (isReadOnlyAccount(item)) {
      toast('B2B账单仅供查看')
      return false
    }
    if (isCanceledAccount(item)) {
      toast('已作废订单不可编辑')
      return false
    }
    return true
  }

  function canCancelAccount(item: StoreAccount) {
    if (isCanceledAccount(item) || isReadOnlyAccount(item)) return false
    if (typeof item.can_cancel === 'boolean') return item.can_cancel
    return true
  }

  function canEditAccount(item: StoreAccount) {
    if (isCanceledAccount(item) || isReadOnlyAccount(item)) return false
    if (typeof item.can_edit === 'boolean') return item.can_edit
    const d = accountCreatedAt(item)
    if (!d) return false
    const now = new Date()
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate()
  }

  function accountCreatedAt(item: StoreAccount) {
    return parseDateTime(item.created_at)
  }

  function canEditPaymentStatus(item: StoreAccount) {
    if (isCanceledAccount(item) || isReadOnlyAccount(item)) return false
    const d = accountCreatedAt(item)
    if (!d) return false
    const now = new Date()
    return now.getTime() - d.getTime() >= 0 && now.getTime() - d.getTime() < 5 * 24 * 60 * 60 * 1000
  }

  function hasConsumables(item: StoreAccount) {
    return (item.consumables?.length || 0) > 0
  }

  function canBindConsumables(item: StoreAccount) {
    if (isCanceledAccount(item) || isReadOnlyAccount(item)) return false
    if (typeof item.can_bind_consumables === 'boolean') return item.can_bind_consumables
    return !hasConsumables(item)
  }

  function canOpenMetaSheet(item: StoreAccount) {
    if (isCanceledAccount(item) || isReadOnlyAccount(item)) return false
    return !hasConsumables(item) && canEditPaymentStatus(item)
  }

  function accountMemberLabel(item: StoreAccount) {
    const member = accountMember(item)
    if (member) return memberLabel(member)
    const mid = Number(item.member_id || 0)
    return mid > 0 ? `会员 #${mid}` : '-'
  }

  function normalizeTagColor(value?: string) {
    const color = String(value || '').trim()
    return /^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%a-z]+\))$/i.test(color) ? color : ''
  }

  function normalizeMemberTag(tag: MemberTag | string, index: number) {
    if (typeof tag === 'string') {
      const name = tag.trim()
      return name ? { key: `name:${name}:${index}`, name, color: '' } : null
    }
    const name = String(tag?.name || tag?.label || tag?.tag_name || '').trim()
    if (!name) return null
    const id = String(tag?.id ?? '').trim()
    return {
      key: id ? `id:${id}` : `name:${name}:${index}`,
      name,
      color: normalizeTagColor(tag?.color || tag?.tag_color)
    }
  }

  function accountMemberTags(item: StoreAccount) {
    const member = accountMember(item)
    const tags = Array.isArray(member?.tags) ? member.tags : []
    return tags
      .map(normalizeMemberTag)
      .filter((tag): tag is { key: string; name: string; color: string } => Boolean(tag))
  }

  function accountCardView(item: StoreAccount): AccountCardViewModel {
    return {
      title: rowDisplayNo(item),
      platformIcon: platformIcon(item),
      channel: platformLabel(item) || channelLabel(item.channel),
      amount: formatMoney(displayAccountAmount(item)),
      paymentLabel: paymentStatusLabel(paymentStatusValue(item)),
      unpaid: paymentStatusValue(item) === 2,
      operator: operatorLabel(item),
      createdAt: formatDateTime(item.created_at),
      lines: accountItems(item).map((line) => ({
        key: String(line.id || `${line.product_id}-${line.product_name}`),
        name: line.product_name || `商品 #${line.product_id || ''}`,
        meta: `（${formatQty(line.quantity)}${line.spec ? ` * ${line.spec}` : ''}）`
      })),
      tags: accountMemberTags(item).map((tag) => ({
        key: tag.key,
        name: tag.name,
        style: memberTagStyle(tag)
      })),
      canBindConsumables: canBindConsumables(item),
      canEdit: canEditAccount(item),
      canConfigure: canOpenMetaSheet(item)
    }
  }

  function memberTagStyle(tag: { color?: string }) {
    const color = normalizeTagColor(tag?.color)
    if (!color) return ''
    const match = color.match(/^#([\da-f]{3}|[\da-f]{6})$/i)
    if (!match) return `color: ${color}; border-color: ${color};`
    let hex = match[1]
    if (hex.length === 3) hex = hex.split('').map((char) => char + char).join('')
    const red = parseInt(hex.slice(0, 2), 16)
    const green = parseInt(hex.slice(2, 4), 16)
    const blue = parseInt(hex.slice(4, 6), 16)
    return `color: ${color}; border-color: rgba(${red}, ${green}, ${blue}, 0.28); background-color: rgba(${red}, ${green}, ${blue}, 0.12);`
  }

  return {
    accountItems,
    displayAccountAmount,
    mapDict,
    channelLabel,
    channelText,
    platformInfo,
    platformIcon,
    platformLabel,
    orderDisplayNo,
    accountMember,
    rowDisplayNo,
    operatorLabel,
    isOnlinePaidChannel,
    paymentStatusValue,
    paymentStatusLabel,
    isCanceledAccount,
    isReadOnlyAccount,
    guardEditable,
    canCancelAccount,
    canEditAccount,
    accountCreatedAt,
    canEditPaymentStatus,
    hasConsumables,
    canBindConsumables,
    canOpenMetaSheet,
    accountMemberLabel,
    normalizeTagColor,
    normalizeMemberTag,
    accountMemberTags,
    accountCardView,
    memberTagStyle
  }
}
