/** 弹窗遮罩等场景的空 touchmove 处理，配合 .stop 阻止滚动穿透 */
export function noopTouchMove() {}

/** input / picker / switch 等值变更事件 */
export type ValueChangeEvent<T = string> = { detail: { value: T } }

/** touchstart / touchmove 事件（按左滑手势实际访问字段定义） */
export type TouchPointEvent = {
  touches?: Array<{ pageX?: number; pageY?: number }>
  stopPropagation?: () => void
}
