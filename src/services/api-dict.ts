import { request } from './http'

export type DictOption = { label: string; value: string }

/** 单位字典（优先新接口 /dict/data，回退旧接口 /dict-data） */
export async function listDictOptionsByTypeCode(authToken: string, typeCode: string) {
  const toOptions = (rows: Array<any>) =>
    rows
      .map((r) => ({
        label: String(r?.label || r?.name || r?.value || '').trim(),
        value: String(r?.value || '').trim()
      }))
      .filter((o) => o.label && o.value)
  try {
    const rows = await request<Array<any>>('/dict/data', {
      method: 'GET',
      data: { type_code: typeCode },
      authToken
    })
    return toOptions(rows)
  } catch {
    const rows = await request<Array<any>>('/dict-data', {
      method: 'GET',
      data: { type_code: typeCode },
      authToken
    })
    return toOptions(rows)
  }
}

/** tower-go model.DictData；门店端用于下拉/标签选择 */
export type DictData = {
  id?: number
  type_id?: number
  type_code?: string
  label?: string
  value?: string
  sort?: number
  is_default?: boolean
  status?: number
}

/** GET /dict-data?type_code=… 需登录；与后台 dict_types.code 对应 */
export function listDictDataByTypeCode(authToken: string, typeCode: string) {
  return request<DictData[]>('/dict-data', {
    method: 'GET',
    data: { type_code: typeCode },
    authToken
  })
}
