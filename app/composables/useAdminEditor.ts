import type { MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'

/**
 * 从 $fetch 错误中提取服务端 message，避免把堆栈或原始对象展示给用户。
 * 列表页与编辑页共用，保证错误文案处理一致。
 */
export function getAdminErrorMessage(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = (error as { data?: { message?: string } }).data
    if (data?.message) return data.message
  }
  return undefined
}

/**
 * 未保存更改守卫：离开路由或关闭页面前，若表单相对基准值发生变化则提示确认。
 * 保存成功后调用 markSaved() 重置基准，避免正常离开被误拦截。
 */
export function useUnsavedChangesGuard(snapshot: () => string, confirmMessage: MaybeRefOrGetter<string>) {
  let baseline = snapshot()
  const isDirty = () => snapshot() !== baseline

  function markSaved() {
    baseline = snapshot()
  }

  onBeforeRouteLeave(() => {
    if (!isDirty()) return true
    return window.confirm(toValue(confirmMessage))
  })

  if (import.meta.client) {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirty()) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    onScopeDispose(() => window.removeEventListener('beforeunload', onBeforeUnload))
  }

  return { isDirty, markSaved }
}
