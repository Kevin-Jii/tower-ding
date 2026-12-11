import type { B2BSupplyOrder, MemberUnsettledAccountGroup, StoreAccount } from '../../services/api'

import { accountAmount } from './bill-format'

export type UnpaidGroup = MemberUnsettledAccountGroup & {
  customer_kind?: 'member' | 'b2b' | 'other'
  customer_id?: number
  order_no?: string
  account_id?: number
}

export function normalizeGroups(value: unknown): UnpaidGroup[] {
  if (!Array.isArray(value)) return []

  return value
    .filter((member): member is UnpaidGroup => {
      return Boolean(member && typeof member === 'object' && Number((member as MemberUnsettledAccountGroup).id) > 0)
    })
    .map((member) => ({
      ...member,
      customer_kind: 'member',
      id: Number(member.id),
      unsettled_accounts: Array.isArray(member.unsettled_accounts)
        ? member.unsettled_accounts.filter((account): account is StoreAccount => {
          return Boolean(account && typeof account === 'object' && Number((account as StoreAccount).id) > 0)
        })
        : []
    }))
}

export function normalizeB2BGroups(orders: B2BSupplyOrder[]): UnpaidGroup[] {
  const groups = new Map<number, UnpaidGroup>()
  orders
    .filter((order) => Number(order.payment_status) !== 3)
    .forEach((order) => {
      const customerId = Number(order.customer_id || 0)
      if (!customerId) return
      const existing = groups.get(customerId)
      const account = {
        id: Number(order.id),
        account_no: order.order_no,
        order_no: order.order_no,
        store_id: order.store_id,
        payment_status: 2,
        channel: 'B2B供货',
        source_type: 'b2b_supply_order',
        source_id: Number(order.id),
        total_amount: Number(order.unpaid_amount ?? order.total_amount ?? 0),
        item_count: order.items?.length || 0,
        remark: order.remark,
        account_date: order.order_date,
        created_at: order.created_at,
        items: (order.items || []).map((item) => ({
          id: Number(item.id || 0),
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit: item.unit_name,
          price: item.supply_price,
          amount: item.amount,
          spec: item.unit_name,
          remark: item.remark
        }))
      } as StoreAccount
      if (existing) {
        existing.unsettled_accounts = [...(existing.unsettled_accounts || []), account]
        existing.unsettled_amount = Number(existing.unsettled_amount || 0) + Number(account.total_amount || 0)
      } else {
        groups.set(customerId, {
          id: customerId,
          customer_id: customerId,
          customer_kind: 'b2b',
          name: order.customer_name || `B2B客户 #${customerId}`,
          phone: order.customer?.phone,
          unsettled_amount: Number(account.total_amount || 0),
          unsettled_accounts: [account]
        })
      }
    })
  return Array.from(groups.values())
}

export function normalizeOtherGroups(accounts: StoreAccount[]): UnpaidGroup[] {
  const groups = new Map<string, UnpaidGroup>()
  accounts
    .filter((account) => {
      return Number(account.payment_status) === 2 &&
        !account.is_canceled &&
        !Number(account.member_id || account.member?.id || 0) &&
        account.source_type !== 'b2b_supply_order'
    })
    .forEach((account) => {
      const orderNo = String(account.order_no || '').trim()
      // 同一外部订单号归为一组；没有订单号时每笔记账单独成组。
      const groupKey = orderNo ? `order:${orderNo}` : `account:${account.id}`
      const existing = groups.get(groupKey)
      if (existing) {
        existing.unsettled_accounts = [...(existing.unsettled_accounts || []), account]
        existing.unsettled_amount = Number(existing.unsettled_amount || 0) + Number(accountAmount(account) || 0)
        return
      }
      groups.set(groupKey, {
        id: -Number(account.id),
        customer_kind: 'other',
        order_no: orderNo || undefined,
        account_id: orderNo ? undefined : Number(account.id),
        name: orderNo ? `订单 ${orderNo}` : (account.account_no || `账单 #${account.id}`),
        unsettled_amount: Number(accountAmount(account) || 0),
        unsettled_accounts: [account]
      })
    })
  return Array.from(groups.values())
}

export function isB2BAccount(account: StoreAccount) {
  return account.source_type === 'b2b_supply_order'
}

export function isReadOnlyAccount(account: StoreAccount) {
  return account.is_read_only === true || account.source_type === 'b2b_supply_order'
}
