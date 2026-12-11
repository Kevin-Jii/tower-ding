import { request } from './http'
import { type PaginatedList, unwrapList } from './api-shared'
import { type ProductUnitSpec } from './api-product'

export type B2BCustomer = {
  id: number
  store_id?: number
  name?: string
  customer_type?: string
  contact_person?: string
  phone?: string
  address?: string
  settlement?: string
  price_level?: string
  credit_limit?: number
  receivable?: number
  status?: number
  remark?: string
}

export type B2BPrice = {
  id: number
  store_id?: number
  customer_id?: number
  price_level?: string
  product_id?: number
  unit_spec_id?: number
  unit_name?: string
  supply_price?: number
  min_quantity?: number
  is_enabled?: boolean
  remark?: string
  customer?: B2BCustomer
  product?: {
    id?: number
    name?: string
    product_name?: string
    category_id?: number
    category_name?: string
    category?: { id?: number; name?: string; sort?: number }
  }
  unit_spec?: ProductUnitSpec
}

export type B2BSupplyOrderItem = {
  id?: number
  product_id?: number
  product_name?: string
  unit_spec_id?: number
  unit_name?: string
  factor_to_base?: number
  quantity?: number
  base_quantity?: number
  supply_price?: number
  cost_price?: number
  amount?: number
  cost_amount?: number
  profit_amount?: number
  remark?: string
}

export type B2BSupplyOrder = {
  id: number
  order_no?: string
  store_id?: number
  customer_id?: number
  customer_name?: string
  order_date?: string
  total_amount?: number
  paid_amount?: number
  unpaid_amount?: number
  cost_amount?: number
  profit_amount?: number
  payment_status?: number
  delivery_status?: number
  remark?: string
  operator_id?: number
  operator_name?: string
  created_at?: string
  updated_at?: string
  customer?: B2BCustomer
  items?: B2BSupplyOrderItem[]
}

export function listB2BCustomers(
  authToken: string,
  params: { store_id?: number; keyword?: string; status?: number; page?: number; page_size?: number } = {}
) {
  return request<B2BCustomer[] | PaginatedList<B2BCustomer>>('/b2b/customers', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function createB2BCustomer(authToken: string, body: Record<string, unknown>) {
  return request<B2BCustomer>('/b2b/customers', { method: 'POST', data: body, authToken })
}

export function listB2BPrices(
  authToken: string,
  params: {
    store_id?: number
    customer_id?: number
    price_level?: string
    product_id?: number
    keyword?: string
    page?: number
    page_size?: number
  } = {}
) {
  return request<B2BPrice[] | PaginatedList<B2BPrice>>('/b2b/prices', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function listB2BSupplyOrders(
  authToken: string,
  params: {
    store_id?: number
    customer_id?: number
    keyword?: string
    payment_status?: number
    delivery_status?: number
    start_date?: string
    end_date?: string
    page?: number
    page_size?: number
  } = {}
) {
  return request<B2BSupplyOrder[] | PaginatedList<B2BSupplyOrder>>('/b2b/supply-orders', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function getB2BSupplyOrder(authToken: string, id: number) {
  return request<B2BSupplyOrder>(`/b2b/supply-orders/${id}`, { method: 'GET', authToken })
}

export function createB2BSupplyOrder(authToken: string, body: Record<string, unknown>) {
  return request<B2BSupplyOrder>('/b2b/supply-orders', { method: 'POST', data: body, authToken })
}

export function updateB2BSupplyOrderDeliveryStatus(authToken: string, id: number, body: { delivery_status: number }) {
  return request<B2BSupplyOrder>(`/b2b/supply-orders/${id}/delivery-status`, { method: 'PUT', data: body, authToken })
}

export function updateB2BSupplyOrderPaymentStatus(
  authToken: string,
  id: number,
  body: { payment_status: number; paid_amount?: number }
) {
  return request<B2BSupplyOrder>(`/b2b/supply-orders/${id}/payment-status`, { method: 'PUT', data: body, authToken })
}
