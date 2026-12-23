import type { ComputedRef, Ref } from 'vue'

// 等待一次 chat 流结束，供转换翻译等串行任务使用；支持超时并释放 watcher
export function waitForChatReady(status: Ref<string> | ComputedRef<string>, timeoutMs = 180000): Promise<void> {
  if (status.value === 'ready') return Promise.resolve()
  if (status.value === 'error') return Promise.reject(new Error('生成失败'))
  return new Promise((resolve, reject) => {
    let unwatch: (() => void) | undefined
    const timer = setTimeout(() => {
      unwatch?.()
      reject(new Error('生成超时，请重试'))
    }, timeoutMs)
    unwatch = watch(status, (value) => {
      if (value !== 'ready' && value !== 'error') return
      clearTimeout(timer)
      unwatch?.()
      if (value === 'ready') resolve()
      else reject(new Error('生成失败'))
    })
  })
}
