import { request, uploadFile } from './http'
import { type PaginatedList, unwrapList } from './api-shared'

export type StoreReturnItem = {
  id?: number
  product_id?: number
  product_name?: string
  quantity?: number
  deposit?: number
  remark?: string
}

export type StoreReturn = {
  id: number
  return_no?: string
  store_id?: number
  return_date?: string
  logistics_fee?: number
  total_deposit?: number
  item_count?: number
  photos?: string[]
  remark?: string
  operator_id?: number
  operator_name?: string
  created_at?: string
  updated_at?: string
  items?: StoreReturnItem[]
}

export type Gallery = {
  id: number
  name?: string
  url?: string
  size?: number
  mime_type?: string
}

export type StoreReturnProduct = {
  id: number
  store_id?: number
  product_name?: string
  deposit?: number
  remark?: string
  status?: number
}

export type StoreReturnStats = {
  total_deposit?: number
  logistics_fee?: number
  return_count?: number
  item_count?: number
}

export function listStoreReturns(
  authToken: string,
  params: { store_id?: number; keyword?: string; start_date?: string; end_date?: string; page?: number; page_size?: number } = {}
) {
  return request<StoreReturn[] | PaginatedList<StoreReturn>>('/store-returns', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

export function getStoreReturn(authToken: string, id: number) {
  return request<StoreReturn>(`/store-returns/${id}`, { method: 'GET', authToken })
}

export function getStoreReturnStats(
  authToken: string,
  params: { store_id?: number; start_date?: string; end_date?: string } = {}
) {
  return request<StoreReturnStats>('/store-returns/stats', { method: 'GET', data: params, authToken })
}

export function createStoreReturn(authToken: string, body: Record<string, unknown>) {
  return request<StoreReturn>('/store-returns', { method: 'POST', data: body, authToken })
}

export function uploadStoreReturnPhoto(authToken: string, filePath: string) {
  return uploadFile<Gallery>('/galleries/upload', {
    filePath,
    name: 'file',
    formData: {
      category: 'store-return',
      remark: '返厂记录照片'
    },
    authToken,
    showLoading: false
  })
}

export function listStoreReturnProducts(
  authToken: string,
  params: { store_id?: number; keyword?: string; status?: number; page?: number; page_size?: number; showLoading?: boolean } = {}
) {
  const { showLoading = true, ...data } = params
  return request<StoreReturnProduct[] | PaginatedList<StoreReturnProduct>>('/store-returns/products', {
    method: 'GET',
    data,
    authToken,
    showLoading
  }).then(unwrapList)
}
