import { request } from './http'
import { type PaginatedList, unwrapList } from './api-shared'
import { type StoreAccount } from './api-store-account'

export type MemberTag = {
  id?: number | string
  name?: string
  label?: string
  tag_name?: string
  color?: string
  tag_color?: string
}

export type Member = {
  id: number
  store_id?: number
  uid?: string
  name?: string
  phone?: string
  balance?: string | number
  points?: number
  level?: number
  recent_consumption_at?: string
  consumption_count?: number
  total_consumption_amount?: number | string
  tags?: Array<MemberTag | string>
  version?: number
  created_at?: string
  updated_at?: string
}

export type MemberStats = {
  total?: number
  total_consumption_amount?: number | string
  active_30_days?: number
  total_points?: number
}

export type MemberUnsettledAccountGroup = Member & {
  unsettled_amount?: number | string
  unsettled_accounts?: StoreAccount[]
}

export type MemberUnsettledAccountPage = {
  list: MemberUnsettledAccountGroup[]
  total: number
  page: number
  page_size: number
  page_num: number
}

export function listMembers(
  authToken: string,
  params: { store_id?: number; keyword?: string; page?: number; page_size?: number } = {}
) {
  return request<Member[] | PaginatedList<Member>>('/members', {
    method: 'GET',
    data: { page: 1, page_size: 50, ...params },
    authToken
  }).then(unwrapList)
}

export function getMemberPage(
  authToken: string,
  params: { store_id?: number; keyword?: string; page?: number; page_size?: number } = {}
) {
  return request<Member[] | PaginatedList<Member>>('/members', {
    method: 'GET',
    data: { page: 1, page_size: 50, ...params },
    authToken,
    showLoading: false
  }).then((payload) => {
    if (Array.isArray(payload)) {
      return { list: payload, total: payload.length, page: params.page || 1, page_size: params.page_size || payload.length }
    }
    return {
      list: payload?.list || [],
      total: Number(payload?.total || 0),
      page: Number(payload?.page || params.page || 1),
      page_size: Number(payload?.page_size || params.page_size || 50),
      page_num: Number(payload?.page_num || 0)
    }
  })
}

/** `GET /members/stats`，用于会员列表顶部经营概览。后端未上线时页面会回退到列表数据。 */
export function getMemberStats(
  authToken: string,
  params: { store_id?: number } = {}
) {
  return request<MemberStats>('/members/stats', {
    method: 'GET',
    data: params,
    authToken,
    showLoading: false
  })
}

export function getMemberUnsettledAccounts(
  authToken: string,
  params: { store_id?: number; member_id?: number; keyword?: string } = {}
) {
  return request<MemberUnsettledAccountGroup[] | { list?: MemberUnsettledAccountGroup[] }>(
    '/members/unsettled-accounts',
    { method: 'GET', data: params, authToken, showLoading: false }
  ).then((payload) => Array.isArray(payload) ? payload : payload?.list || [])
}

export function createMember(
  authToken: string,
  body: {
    name?: string
    phone?: string
    balance?: number
    points?: number
    level?: number
    remark?: string
    store_id?: number
  }
) {
  return request<Member>('/members', { method: 'POST', data: body, authToken })
}
