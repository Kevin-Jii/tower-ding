import { request } from './http'

export type UserProfile = {
  id: number
  phone?: string
  nickname?: string
  username?: string
  wechat_openid?: string
  store_id?: number
  store?: {
    id: number
    name?: string
    store_code?: string
    address?: string
    administrative_unit?: string
    phone?: string
    business_hours?: string
    contact_person?: string
    status?: number
  }
  role_id?: number
  role?: { id?: number; name?: string; code?: string }
  status?: number
  created_at?: string
  updated_at?: string
}

export type UpdateUserProfilePayload = {
  nickname?: string
  password?: string
}

export function getUserProfile(authToken: string) {
  return request<UserProfile>('/users/profile', { method: 'GET', authToken })
}

export function updateUserProfile(authToken: string, data: UpdateUserProfilePayload) {
  return request<null>('/users/profile', { method: 'PUT', data, authToken })
}
