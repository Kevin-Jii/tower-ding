import { request } from './http'
import { type PaginatedList, unwrapList } from './api-shared'

export type StoreExpense = {
  id: number
  expense_no?: string
  store_id?: number
  expense_date?: string
  category_code?: string
  category_name?: string
  amount?: number
  remark?: string
  operator_id?: number
  operator_name?: string
  created_at?: string
  updated_at?: string
  store?: { id?: number; name?: string }
  operator?: { id?: number; nickname?: string; username?: string; phone?: string }
}

export type StoreExpenseStats = {
  total_amount?: number
  count?: number
}

export function listStoreExpenses(
  authToken: string,
  params: {
    store_id?: number
    category_code?: string
    keyword?: string
    start_date?: string
    end_date?: string
    page?: number
    page_size?: number
  } = {}
) {
  return request<StoreExpense[] | PaginatedList<StoreExpense>>('/store-expenses', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function getStoreExpense(authToken: string, id: number) {
  return request<StoreExpense>(`/store-expenses/${id}`, { method: 'GET', authToken })
}

export function getStoreExpenseStats(
  authToken: string,
  params: { store_id?: number; category_code?: string; start_date?: string; end_date?: string } = {}
) {
  return request<StoreExpenseStats>('/store-expenses/stats', { method: 'GET', data: params, authToken })
}

export function createStoreExpense(
  authToken: string,
  body: { store_id?: number; category_code: string; amount: number; remark?: string }
) {
  return request<StoreExpense>('/store-expenses', { method: 'POST', data: body, authToken })
}

export function updateStoreExpense(
  authToken: string,
  id: number,
  body: { category_code?: string; amount?: number; remark?: string }
) {
  return request<StoreExpense>(`/store-expenses/${id}`, { method: 'PUT', data: body, authToken })
}
