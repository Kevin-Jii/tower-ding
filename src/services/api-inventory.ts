import { request } from './http'
import { type PaginatedList, unwrapList, collectPagedList } from './api-shared'

/** 与 tower-go model.InventoryWithProduct 一致 */
export type InventoryWithProduct = {
  id: number
  store_id?: number
  store_name?: string
  product_id?: number
  product_name?: string
  quantity?: number
  unit?: string
}

/** tower-go model.InventoryStats */
export type InventoryStats = {
  total_products?: number
  total_quantity?: number
  total_records?: number
  today_in?: number
  today_out?: number
}

export type InventoryOrderItem = {
  id?: number
  product_id?: number
  product_name?: string
  quantity?: number
  unit?: string
  production_date?: string
  expiry_date?: string
  remark?: string
}

export type InventoryOrder = {
  id: number
  order_no?: string
  type?: number
  store_id?: number
  store_name?: string
  reason?: string
  remark?: string
  total_quantity?: number
  item_count?: number
  operator_name?: string
  operator_phone?: string
  created_at?: string
  items?: InventoryOrderItem[]
}

export type CreateInventoryOrderItemReq = {
  product_id: number
  quantity: number
  production_date?: string
  expiry_date?: string
  remark?: string
}

export type CreateInventoryOrderReq = {
  type: number
  reason: string
  remark?: string
  items: CreateInventoryOrderItemReq[]
}

export function listInventories(
  authToken: string,
  params: { store_id?: number; keyword?: string; page?: number; page_size?: number; showLoading?: boolean }
) {
  const { showLoading = true, ...data } = params
  return request<InventoryWithProduct[] | PaginatedList<InventoryWithProduct>>('/inventories', {
    method: 'GET',
    data,
    authToken,
    showLoading
  }).then(unwrapList)
}

export function listAllInventories(
  authToken: string,
  params: { store_id?: number; keyword?: string } = {}
) {
  return collectPagedList<InventoryWithProduct>((pageParams) =>
    listInventories(authToken, {
      ...params,
      ...pageParams,
      showLoading: false
    })
  )
}

export function getInventoryStats(authToken: string, params: { store_id?: number }) {
  return request<InventoryStats>('/statistics/inventory', { method: 'GET', data: params, authToken })
}

export function listInventoryOrders(
  authToken: string,
  params: { store_id?: number; type?: number; order_no?: string; date?: string; page?: number; page_size?: number }
) {
  return request<InventoryOrder[] | PaginatedList<InventoryOrder>>('/inventory-orders', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function getInventoryOrder(authToken: string, id: number) {
  return request<InventoryOrder>(`/inventory-orders/${id}`, { method: 'GET', authToken })
}

export function createInventoryOrder(authToken: string, body: CreateInventoryOrderReq) {
  return request<InventoryOrder>('/inventory-orders', { method: 'POST', data: body, authToken })
}
