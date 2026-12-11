import { ref } from 'vue'
import { listDictDataByTypeCode } from '../../services/api'
import { mapDict } from '../../shared/dict'
import type { useAuthStore } from '../../stores/auth'

/** 出入库原因字典：单据里存的是 code，展示时转 name */
export function useReasonDict(auth: ReturnType<typeof useAuthStore>) {
  const reasonDict = ref<Record<string, string>>({})

  async function loadReasonDict() {
    if (!auth.token || Object.keys(reasonDict.value).length) return
    try {
      const rows = await listDictDataByTypeCode(auth.token, 'inventory_reason')
      reasonDict.value = mapDict(rows)
    } catch {
      // 字典加载失败时回退显示 code，不打扰用户
    }
  }

  function reasonName(code?: string | null) {
    const value = String(code || '').trim()
    if (!value) return '—'
    return reasonDict.value[value] || value
  }

  return { reasonDict, loadReasonDict, reasonName }
}
