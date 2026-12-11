import { ref, type Ref } from 'vue'
import Taro from '@tarojs/taro'
import type { StoreAccount } from '../../services/api'
import type { TouchPointEvent } from '../../shared/ui'

export function useAccountSwipe(deps: {
  canCancelAccount: (item: StoreAccount) => boolean
  openDetail: (item: StoreAccount) => void
  cancelingId: Ref<number>
}) {
  const { canCancelAccount, openDetail, cancelingId } = deps

  const swipeOpenId = ref(0)

  const swipeMovingId = ref(0)

  const swipeStartX = ref(0)

  const swipeStartY = ref(0)

  const swipeStartOpen = ref(false)

  const swipeDeltaX = ref(0)

  const cancelActionWidth = 132

  function pxToRpx(px: number) {
    try {
      const info = Taro.getSystemInfoSync()
      return px * 750 / Number(info.windowWidth || 375)
    } catch {
      return px * 2
    }
  }

  function closeSwipe() {
    swipeOpenId.value = 0
    swipeMovingId.value = 0
    swipeDeltaX.value = 0
    swipeStartOpen.value = false
  }

  function rowTranslateX(item: StoreAccount) {
    if (!canCancelAccount(item)) return ''
    if (swipeMovingId.value === item.id) {
      const x = Math.max(-cancelActionWidth, Math.min(0, swipeDeltaX.value))
      return `transform: translateX(${x}rpx); transition: none;`
    }
    if (swipeOpenId.value === item.id) return `transform: translateX(-${cancelActionWidth}rpx);`
    return ''
  }

  function onRowTouchStart(item: StoreAccount, e: TouchPointEvent) {
    if (cancelingId.value || !canCancelAccount(item)) return
    const touch = e?.touches?.[0]
    if (!touch) return
    swipeStartX.value = Number(touch.pageX || 0)
    swipeStartY.value = Number(touch.pageY || 0)
    swipeStartOpen.value = swipeOpenId.value === item.id
    if (swipeOpenId.value && swipeOpenId.value !== item.id) swipeOpenId.value = 0
    swipeMovingId.value = item.id
    swipeDeltaX.value = swipeStartOpen.value ? -cancelActionWidth : 0
  }

  function onRowTouchMove(item: StoreAccount, e: TouchPointEvent) {
    if (!canCancelAccount(item)) return
    if (swipeMovingId.value !== item.id) return
    const touch = e?.touches?.[0]
    if (!touch) return
    const dx = pxToRpx(Number(touch.pageX || 0) - swipeStartX.value)
    const dy = pxToRpx(Number(touch.pageY || 0) - swipeStartY.value)
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
    if (Math.abs(dx) <= Math.abs(dy)) return
    e?.stopPropagation?.()
    const base = swipeStartOpen.value ? -cancelActionWidth : 0
    swipeDeltaX.value = Math.max(-cancelActionWidth, Math.min(0, base + dx))
  }

  function onRowTouchEnd(item: StoreAccount) {
    if (!canCancelAccount(item)) return
    if (swipeMovingId.value !== item.id) return
    const shouldOpen = swipeDeltaX.value <= -cancelActionWidth * 0.45
    swipeOpenId.value = shouldOpen ? item.id : 0
    swipeMovingId.value = 0
    swipeDeltaX.value = 0
    swipeStartOpen.value = false
  }

  function handleRowTap(item: StoreAccount) {
    if (swipeOpenId.value) {
      closeSwipe()
      return
    }
    openDetail(item)
  }

  return {
    swipeOpenId,
    swipeMovingId,
    swipeStartX,
    swipeStartY,
    swipeStartOpen,
    swipeDeltaX,
    cancelActionWidth,
    pxToRpx,
    closeSwipe,
    rowTranslateX,
    onRowTouchStart,
    onRowTouchMove,
    onRowTouchEnd,
    handleRowTap
  }
}
