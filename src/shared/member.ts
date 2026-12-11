export type MemberLabelSource = {
  id?: number | string
  name?: string
  phone?: string
}

/** 会员展示名：姓名(手机号)，缺一取一，都没有用会员编号，空会员显示 '-' */
export function memberLabel(member?: MemberLabelSource | null) {
  if (!member) return '-'
  const name = String(member.name || '').trim()
  const phone = String(member.phone || '').trim()
  if (name && phone) return `${name}(${phone})`
  return name || phone || `会员 #${member.id ?? ''}`
}
