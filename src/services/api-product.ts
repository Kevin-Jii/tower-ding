import { request } from './http'
import { type PaginatedList, unwrapList, collectPagedList } from './api-shared'

export type SupplierProduct = {
  id: number
  product_id?: number
  supplier_id?: number
  category_id?: number
  category_name?: string
  category?: { id?: number; name?: string; sort?: number }
  product?: {
    id?: number
    name?: string
    product_name?: string
    unit?: string
    category_id?: number
    category_name?: string
    category?: { id?: number; name?: string; sort?: number }
  }
  product_name?: string
  name?: string
  unit?: string
  price?: number
  bottle_price?: number
  case_price?: number
  spec?: string
  status?: number
}

export type ProductUnitSpec = {
  id?: number
  product_id?: number
  unit_code?: string
  unit_name?: string
  factor_to_base?: number
  precision?: number
  cost_price?: number
  sale_price?: number
  is_enabled?: boolean
  is_saleable?: boolean
}

/** tower-go model.Supplier（用于绑定选品） */
export type Supplier = {
  id: number
  supplier_code?: string
  supplier_name?: string
  contact_person?: string
  contact_phone?: string
  status?: number
}

/** 门店-供应商绑定（含嵌套 supplier） */
export type StoreSupplierBinding = {
  id?: number
  store_id?: number
  supplier_id?: number
  status?: number
  supplier?: Supplier
}

/** 全平台供应商商品（管理端）；门店小程序选品请用 {@link listStoreSupplierProducts} */
export function listSupplierProducts(
  authToken: string,
  params: { supplier_id?: number; category_id?: number; keyword?: string; status?: number; page?: number; page_size?: number }
) {
  return request<SupplierProduct[] | PaginatedList<SupplierProduct>>('/supplier-products', {
    method: 'GET',
    data: params,
    authToken
  }).then(unwrapList)
}

/**
 * 当前门店已绑定供应商下的可采商品（tower-go `GET /store-suppliers/products`）。
 * 服务端从 token 取门店；管理员可传 `store_id` 查看其他门店。
 */
export function listStoreSupplierProducts(
  authToken: string,
  params: { store_id?: number; supplier_id?: number; category_id?: number; keyword?: string; page?: number; page_size?: number; showLoading?: boolean } = {}
) {
  const { showLoading = true, ...data } = params
  return request<SupplierProduct[] | PaginatedList<SupplierProduct>>('/store-suppliers/products', {
    method: 'GET',
    data,
    authToken,
    showLoading
  }).then(unwrapList)
}

export function listAllStoreSupplierProducts(
  authToken: string,
  params: { store_id?: number; supplier_id?: number; category_id?: number; keyword?: string } = {}
) {
  return collectPagedList<SupplierProduct>((pageParams) =>
    listStoreSupplierProducts(authToken, {
      ...params,
      ...pageParams,
      showLoading: false
    })
  )
}

/** 更新商品基础单位与价格（门店侧用于维护 bottle/case） */
export function updateSupplierProduct(
  authToken: string,
  id: number,
  body: { unit?: string; bottle_price?: number; case_price?: number; spec?: string }
) {
  return request<null>(`/supplier-products/${id}`, { method: 'PUT', data: body, authToken })
}

export function listProductUnitSpecs(authToken: string, productId: number) {
  return request<ProductUnitSpec[] | PaginatedList<ProductUnitSpec>>('/product-unit-specs', {
    method: 'GET',
    data: { product_id: productId },
    authToken
  }).then(unwrapList)
}

export function batchUpsertProductUnitSpecs(
  authToken: string,
  body: { product_id: number; units: Array<Omit<ProductUnitSpec, 'id' | 'product_id'>> }
) {
  return request<null>('/product-unit-specs/batch', { method: 'POST', data: body, authToken })
}

/** 当前门店已绑定的供应商 `GET /store-suppliers` */
export function listStoreBoundSuppliers(authToken: string, params?: { store_id?: number }) {
  return request<StoreSupplierBinding[] | PaginatedList<StoreSupplierBinding> | Record<string, unknown>>(
    '/store-suppliers',
    {
      method: 'GET',
      data: params || {},
      authToken
    }
  ).then((payload) => {
    if (Array.isArray(payload)) return payload as StoreSupplierBinding[]
    return unwrapList(payload as PaginatedList<StoreSupplierBinding>)
  })
}

/** `POST /store-suppliers` body: store_id + supplier_ids */
export function bindStoreSuppliers(authToken: string, body: { store_id: number; supplier_ids: number[] }) {
  return request<null>('/store-suppliers', { method: 'POST', data: body, authToken })
}

/** `DELETE /store-suppliers` body: store_id + supplier_ids */
export function unbindStoreSuppliers(authToken: string, body: { store_id: number; supplier_ids: number[] }) {
  return request<null>('/store-suppliers', { method: 'DELETE', data: body, authToken })
}

/** 全量供应商目录 `GET /suppliers`（用于搜索后绑定到门店） */
export function listSuppliers(
  authToken: string,
  params: { keyword?: string; status?: number; page?: number; page_size?: number } = {}
) {
  return request<Supplier[] | PaginatedList<Supplier>>('/suppliers', {
    method: 'GET',
    data: {
      page: 1,
      page_size: 50,
      status: 1,
      ...params
    },
    authToken
  }).then(unwrapList)
}
