import { request } from './http'
import { type PaginatedList, unwrapList } from './api-shared'
import { type Member } from './api-member'

export type StoreAccount = {
  id: number
  store_id?: number
  title?: string
  channel?: string
  amount?: number
  gross_total_amount?: number
  total_amount?: number
  income_amount?: number
  other_expense_amount?: number
  is_errand_order?: number
  errand_fee?: number
  round_amount?: number
  is_supplement?: number
  is_gift_wine?: number
  gift_wine_product_path?: Array<string | number>
  gift_wine_product_id?: number
  gift_wine_product_name?: string
  gift_wine_unit?: string
  gift_wine_quantity?: number
  gift_wine_cost_amount?: number
  net_income_amount?: number
  payment_status?: number
  member_id?: number
  order_no?: string
  account_no?: string
  source_type?: string
  source_id?: number
  item_count?: number
  tag_code?: string
  tag_name?: string
  remark?: string
  account_date?: string
  store?: { id?: number; name?: string }
  member?: Member
  operator?: { id?: number; nickname?: string; username?: string; phone?: string }
  operator_id?: number
  operator_name?: string
  operator_phone?: string
  items?: Array<{
    id: number
    product_id?: number
    product_name?: string
    spec?: string
    quantity?: number
    unit?: string
    price?: number
    amount?: number
    remark?: string
  }>
  consumables?: StoreAccountConsumable[]
  is_canceled?: boolean
  canceled_at?: string
  canceled_by_id?: number
  cancel_remark?: string
  can_edit?: boolean
  can_bind_consumables?: boolean
  can_cancel?: boolean
  is_read_only?: boolean
  created_at?: string
}

export type StoreAccountConsumable = {
  id?: number
  account_id?: number
  product_id?: number
  product_name?: string
  quantity?: number
  unit?: string
  price?: number
  amount?: number
  remark?: string
}

export type StoreAccountConsumableProduct = {
  id: number
  store_id?: number
  name?: string
  cost_price?: number
  remark?: string
  created_at?: string
  updated_at?: string
}

export type CreateStoreAccountItemReq = {
  product_id: number
  product_name?: string
  spec?: string
  quantity: number
  unit?: string
  price?: number
  amount?: number
  remark?: string
}

export type CreateStoreAccountReq = {
  member_id?: number
  payment_status?: number
  channel: string
  order_no?: string
  tag_code?: string
  tag_name?: string
  remark?: string
  account_date?: string
  income_amount?: number
  other_expense_amount?: number
  is_errand_order?: number
  errand_fee?: number
  round_amount?: number
  is_supplement?: number
  is_gift_wine?: number
  gift_wine_product_path?: Array<string | number>
  gift_wine_product_id?: number
  gift_wine_unit?: string
  gift_wine_quantity?: number
  gift_wine_cost_amount?: number
  items: CreateStoreAccountItemReq[]
}

export type UpdateStoreAccountReq = {
  member_id?: number | null
  payment_status?: number
  channel?: string
  order_no?: string
  income_amount?: number
  tag_code?: string
  tag_name?: string
  remark?: string
  account_date?: string
  other_expense_amount?: number
  is_errand_order?: number
  errand_fee?: number
  round_amount?: number
  is_gift_wine?: number
  gift_wine_product_path?: Array<string | number>
  gift_wine_product_id?: number
  gift_wine_unit?: string
  gift_wine_quantity?: number
  gift_wine_cost_amount?: number
  items?: CreateStoreAccountItemReq[]
}

export function listStoreAccounts(
  authToken: string,
  params: { store_id?: number; member_id?: number; channel?: string; order_no?: string; member_keyword?: string; payment_status?: number; start_date?: string; end_date?: string; page?: number; page_size?: number }
) {
  return request<StoreAccount[] | PaginatedList<StoreAccount>>('/store-accounts', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function getStoreAccountDetail(authToken: string, id: number) {
  return request<StoreAccount>(`/store-accounts/${id}`, { method: 'GET', authToken })
}

export function updateStoreAccount(authToken: string, id: number, body: UpdateStoreAccountReq) {
  return request<null>(`/store-accounts/${id}`, { method: 'PUT', data: body, authToken })
}

export function cancelStoreAccount(authToken: string, id: number, body?: { remark?: string }) {
  return request<null>(`/store-accounts/${id}/cancel`, {
    method: 'POST',
    data: body,
    authToken
  })
}

export function getStoreAccountStats(
  authToken: string,
  params: { store_id?: number; member_id?: number; payment_status?: number; start_date?: string; end_date?: string }
) {
  return request<{
    gross_total_amount?: number
    total_amount?: number
    store_account_turnover_amount?: number
    total_turnover_amount?: number
    net_income_amount?: number
    count?: number
    paid_amount?: number
    unpaid_amount?: number
    paid_count?: number
    unpaid_count?: number
  }>('/store-accounts/stats', {
    method: 'GET',
    data: params,
    authToken
  })
}

export function createStoreAccount(authToken: string, body: CreateStoreAccountReq) {
  return request<StoreAccount>('/store-accounts', { method: 'POST', data: body, authToken })
}

export function bindStoreAccountConsumables(
  authToken: string,
  id: number,
  body: { consumables: Array<Record<string, unknown>> }
) {
  return request<null>(`/store-accounts/${id}/consumables`, { method: 'POST', data: body, authToken })
}

export function listStoreAccountConsumableProducts(
  authToken: string,
  params: { store_id?: number; keyword?: string; page?: number; page_size?: number; showLoading?: boolean } = {}
) {
  const { showLoading = true, ...data } = params
  return request<StoreAccountConsumableProduct[] | PaginatedList<StoreAccountConsumableProduct>>(
    '/store-accounts/consumable-products',
    { method: 'GET', data, authToken, showLoading }
  ).then(unwrapList)
}
