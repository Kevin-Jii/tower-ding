import { defineStore } from 'pinia'
import Taro from '@tarojs/taro'
import { getUserProfile, type UserProfile } from '../services/api'
import { request } from '../services/http'

type User = UserProfile & {
  id: number
  phone?: string
  nickname?: string
  username?: string
  store_id?: number
}

type LoginResponse = {
  token: string
  refresh_token?: string
  token_type: string
  expires_in?: number
  refresh_expires_in?: number
  user_info: User
}

const STORAGE_KEY = 'tower.auth'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: '' as string,
    refreshToken: '' as string,
    user: null as User | null
  }),
  getters: {
    isAuthed: (s) => Boolean(s.token),
    storeId: (s) => s.user?.store_id || s.user?.store?.id || 0
  },
  actions: {
    hydrate() {
      try {
        const v = Taro.getStorageSync(STORAGE_KEY)
        if (v?.token) {
          this.token = v.token
          this.refreshToken = v.refreshToken || v.refresh_token || ''
          this.user = v.user || null
        } else {
          this.token = ''
          this.refreshToken = ''
          this.user = null
        }
      } catch {
        this.token = ''
        this.refreshToken = ''
        this.user = null
      }
    },
    persistLogin(data: LoginResponse) {
      this.token = data.token
      this.refreshToken = data.refresh_token || ''
      this.user = data.user_info
      Taro.setStorageSync(STORAGE_KEY, { token: this.token, refreshToken: this.refreshToken, user: this.user })
    },
    async getWechatCode() {
      const res = await Taro.login()
      return String(res.code || '')
    },
    async login(phone: string, password: string) {
      const data = await request<LoginResponse>('/auth/login', {
        method: 'POST',
        data: { phone, password }
      })
      this.persistLogin(data)
    },
    async loginWithWechat() {
      const code = await this.getWechatCode()
      if (!code) throw new Error('微信登录凭证获取失败，请重试')
      const data = await request<LoginResponse>('/auth/wechat-login', {
        method: 'POST',
        data: { code },
        showLoading: false
      })
      this.persistLogin(data)
    },
    async loginWithWechatPhone(phoneCode: string) {
      const loginCode = await this.getWechatCode()
      if (!loginCode) throw new Error('微信登录凭证获取失败，请重试')
      const data = await request<LoginResponse>('/auth/wechat-phone-login', {
        method: 'POST',
        data: { login_code: loginCode, phone_code: phoneCode },
        showLoading: false
      })
      this.persistLogin(data)
    },
    async bindWechatByToken(token: string) {
      const code = await this.getWechatCode()
      if (!code) throw new Error('微信登录凭证获取失败，请重试')
      const data = await request<LoginResponse>('/auth/wechat-bind-by-token', {
        method: 'POST',
        data: { token, code },
        showLoading: false
      })
      this.persistLogin(data)
    },
    async bindWechat() {
      if (!this.token) throw new Error('请先登录')
      const code = await this.getWechatCode()
      if (!code) throw new Error('微信登录凭证获取失败')
      await request<null>('/users/wechat-bind', {
        method: 'POST',
        data: { code },
        authToken: this.token,
        showLoading: false
      })
      await this.refreshProfile()
    },
    async refreshProfile() {
      if (!this.token) return null
      const user = await getUserProfile(this.token)
      this.user = user
      Taro.setStorageSync(STORAGE_KEY, { token: this.token, refreshToken: this.refreshToken, user: this.user })
      return user
    },
    async refreshSession() {
      if (!this.refreshToken) return false
      try {
        const data = await request<LoginResponse>('/auth/refresh', {
          method: 'POST',
          data: { refresh_token: this.refreshToken },
          showLoading: false
        })
        this.token = data.token
        this.refreshToken = data.refresh_token || this.refreshToken
        this.user = data.user_info
        Taro.setStorageSync(STORAGE_KEY, { token: this.token, refreshToken: this.refreshToken, user: this.user })
        return true
      } catch {
        this.logout()
        return false
      }
    },
    logout() {
      this.token = ''
      this.refreshToken = ''
      this.user = null
      Taro.removeStorageSync(STORAGE_KEY)
    }
  }
})
