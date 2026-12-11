export type SupplierProductIdSource = {
  id?: number | string
  product_id?: number | string
  product?: {
    id?: number | string
  } | null
}

/** 供应商商品的商品 ID：兼容 product_id / product.id / id 三种返回形态 */
export function getSupplierProductId(product?: SupplierProductIdSource | null) {
  return Number(product?.product_id || product?.product?.id || product?.id || 0)
}
