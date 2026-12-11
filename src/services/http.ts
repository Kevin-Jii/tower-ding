import Taro from '@tarojs/taro'
import { CLIENT_SOURCE_HEADER, getClientSource } from './client-source'

const DEFAULT_BASE_URL = 'http://47.120.27.64:5713/api/v1'
const AUTH_STORAGE_KEY = 'tower.auth'
let loadingCount = 0
let redirectingToLogin = false

export type ApiResponse<T> = {
  code: number
  message?: string
  error?: string
  data: T
}

function getBaseUrl() {
  return (process.env.TARO_APP_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '')
}

function showGlobalLoading() {
  loadingCount += 1
  if (loadingCount === 1) {
    Taro.showLoading({ title: '加载中', mask: true })
  }
}

function hideGlobalLoading() {
  loadingCount = Math.max(0, loadingCount - 1)
  if (loadingCount === 0) {
    Taro.hideLoading()
  }
}

function cleanQueryData(data: unknown): unknown {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data
  const cleaned: Record<string, unknown> = {}
  Object.entries(data as Record<string, unknown>).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (value === 'undefined' || value === 'null') return
    cleaned[key] = value
  })
  return cleaned
}

function readAuthStorage(): { token?: string; refreshToken?: string; user?: unknown } {
  try {
    return Taro.getStorageSync(AUTH_STORAGE_KEY) || {}
  } catch {
    return {}
  }
}

function clearAuthStorage() {
  Taro.removeStorageSync(AUTH_STORAGE_KEY)
}

function isAuthExpiredResponse(statusCode: number, body?: ApiResponse<unknown>) {
  const code = Number(body?.code || 0)
  return statusCode === 401 || code === 401 || Math.floor(code / 100) === 401
}

function isAuthPublicPath(path: string) {
  return ['/auth/login', '/auth/refresh', '/auth/wechat-login', '/auth/wechat-phone-login'].includes(path)
}

function redirectToLogin() {
  clearAuthStorage()
  const route = Taro.getCurrentPages()?.slice(-1)?.[0]?.route
  if (route === 'pages/login/index') return
  if (redirectingToLogin) return
  redirectingToLogin = true
  void Taro.reLaunch({ url: '/pages/login/index' }).finally(() => {
    redirectingToLogin = false
  })
}

export async function withGlobalLoading<T>(run: () => Promise<T>, enabled = true) {
  if (!enabled) return run()
  showGlobalLoading()
  try {
    return await run()
  } finally {
    hideGlobalLoading()
  }
}

export async function request<T>(
  path: string,
  options: Omit<Taro.request.Option, 'url'> & { authToken?: string; showLoading?: boolean } = {}
): Promise<T> {
  const url = `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const { authToken, header, showLoading = true, method, data, ...rest } = options
  const storedAuth = readAuthStorage()
  const effectiveToken = authToken || (isAuthPublicPath(path) ? '' : String(storedAuth.token || ''))
  const requestMethod = method || 'GET'
  const requestData = requestMethod === 'GET' ? cleanQueryData(data) : data
  if (showLoading) showGlobalLoading()
  try {
    const res = await Taro.request<ApiResponse<T>>({
      url,
      method: requestMethod,
      data: requestData as Taro.request.Option['data'],
      header: {
        'content-type': 'application/json',
        [CLIENT_SOURCE_HEADER]: getClientSource(),
        ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {}),
        ...(header || {})
      },
      ...rest
    })

    const body = res.data
    if (isAuthExpiredResponse(res.statusCode, body)) {
      if (!isAuthPublicPath(path)) redirectToLogin()
      throw new Error(body?.message || body?.error || '登录已过期，请重新登录')
    }
    if (!body) throw new Error('接口返回为空')

    if (body.code !== 0 && body.code !== 200) {
      const msg = body.message || body.error || `请求失败(${body.code})`
      throw new Error(msg)
    }

    return body.data as T
  } finally {
    if (showLoading) hideGlobalLoading()
  }
}

export async function uploadFile<T>(
  path: string,
  options: Omit<Taro.uploadFile.Option, 'url'> & { authToken?: string; showLoading?: boolean }
): Promise<T> {
  const url = `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const { authToken, header, showLoading = true, ...rest } = options
  const storedAuth = readAuthStorage()
  const effectiveToken = authToken || String(storedAuth.token || '')
  if (showLoading) showGlobalLoading()
  try {
    const res = await Taro.uploadFile({
      url,
      header: {
        [CLIENT_SOURCE_HEADER]: getClientSource(),
        ...(effectiveToken ? { Authorization: `Bearer ${effectiveToken}` } : {}),
        ...(header || {})
      },
      ...rest
    })

    let body: ApiResponse<T>
    try {
      body = (typeof res.data === 'string' ? JSON.parse(res.data) : res.data) as ApiResponse<T>
    } catch {
      throw new Error('上传接口返回格式异常')
    }

    if (isAuthExpiredResponse(res.statusCode, body)) {
      if (!isAuthPublicPath(path)) redirectToLogin()
      throw new Error(body?.message || body?.error || '登录已过期，请重新登录')
    }
    if (!body) throw new Error('上传接口返回为空')
    if (body.code !== 0 && body.code !== 200) {
      throw new Error(body.message || body.error || `上传失败(${body.code})`)
    }

    return body.data as T
  } finally {
    if (showLoading) hideGlobalLoading()
  }
}
