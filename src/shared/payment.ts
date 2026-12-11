/** B2B 供货单收款状态文案：3 已收款 / 2 部分收款 / 其他未收款 */
export function supplyPaymentLabel(value?: number) {
  if (Number(value) === 3) return '已收款'
  if (Number(value) === 2) return '部分收款'
  return '未收款'
}
