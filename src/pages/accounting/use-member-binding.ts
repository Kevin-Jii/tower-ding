import { computed, ref } from 'vue'

import { listMembers, type Member } from '../../services/api'
import { memberLabel } from '../../shared/member'
import type { ValueChangeEvent } from '../../shared/ui'
import type { useAuthStore } from '../../stores/auth'

type AuthStore = ReturnType<typeof useAuthStore>

/** 会员绑定：搜索、选择弹窗与已选会员状态 */
export function useMemberBinding(deps: { auth: AuthStore }) {
  const { auth } = deps

  const members = ref<Member[]>([])

  const memberSearchKeyword = ref('')

  const selectedMemberId = ref(0)

  const bindMemberEnabled = ref(false)

  const memberSheetOpen = ref(false)

  const memberOptions = computed(() => [
    { label: '不绑定会员', value: 0 },
    ...members.value.map((m) => ({ label: memberLabel(m), value: Number(m.id || 0) }))
  ])

  const memberIndex = computed(() => {
    const i = memberOptions.value.findIndex((m) => m.value === selectedMemberId.value)
    return i >= 0 ? i : 0
  })

  const selectedMemberLabel = computed(() => memberOptions.value[memberIndex.value]?.label || '不绑定会员')

  function onMemberSearchInput(e: ValueChangeEvent) {
    memberSearchKeyword.value = String(e?.detail?.value || '')
  }

  function searchMembers() {
    void loadMembers(memberSearchKeyword.value.trim())
  }

  function onBindMemberSwitch(e: ValueChangeEvent<boolean>) {
    bindMemberEnabled.value = Boolean(e?.detail?.value)
    if (bindMemberEnabled.value) {
      memberSheetOpen.value = true
      void loadMembers(memberSearchKeyword.value.trim())
      return
    }
    selectedMemberId.value = 0
    memberSheetOpen.value = false
  }

  function pickMember(member: Member) {
    selectedMemberId.value = Number(member?.id || 0)
    bindMemberEnabled.value = selectedMemberId.value > 0
    memberSheetOpen.value = false
  }

  function closeMemberSheet() {
    memberSheetOpen.value = false
    if (!selectedMemberId.value) bindMemberEnabled.value = false
  }

  async function loadMembers(keyword = '') {
    if (!auth.token) return
    try {
      members.value = await listMembers(auth.token, {
        keyword: keyword || undefined,
        page: 1,
        page_size: 100
      })
    } catch {
      members.value = []
    }
  }

  return {
    members,
    memberSearchKeyword,
    selectedMemberId,
    bindMemberEnabled,
    memberSheetOpen,
    memberOptions,
    memberIndex,
    selectedMemberLabel,
    onMemberSearchInput,
    searchMembers,
    onBindMemberSwitch,
    pickMember,
    closeMemberSheet,
    loadMembers
  }
}
