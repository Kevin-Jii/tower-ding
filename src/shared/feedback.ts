import Taro from '@tarojs/taro'

export function toast(title: string) {
  Taro.showToast({ title, icon: 'none' })
}

export function toastSuccess(title: string) {
  Taro.showToast({ title, icon: 'success' })
}

export function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message || fallback : (err as any)?.message || fallback
}

export function toastError(err: unknown, fallback: string) {
  toast(errorMessage(err, fallback))
}
