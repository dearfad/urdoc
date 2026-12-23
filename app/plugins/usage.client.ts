// 客户端使用统计插件：上报页面访问
// 流程：路由变化 → 归一化路径（去语言前缀、docs 动态页归并）→ 白名单过滤 →
//       内存缓冲 → 达批量阈值或定时 flush；页面隐藏/卸载时用 sendBeacon 补发。
// 批量合并多次访问为一次请求，降低 Cloud Functions 调用次数（免费版 100 万/月）。
import { USAGE_PAGES } from '~/types/usage'

// 批量阈值：缓冲事件达到该条数立即 flush；不足则依赖定时 flush
const REPORT_BATCH_LIMIT = 10
// 定时 flush 间隔：避免低流量站点长时间不触发批量阈值而漏报
const FLUSH_INTERVAL_MS = 30_000

// 语言前缀（prefix_except_default：默认语言 zh 无前缀）
const LOCALE_PREFIX_RE = /^\/(zh|en)(?=\/|$)/

interface UsageEvent {
  key: string
  delta: number
}

// 内存缓冲与定时器（模块级单例，随页面生命周期存在）
let buffer: UsageEvent[] = []
let flushTimer: ReturnType<typeof setInterval> | undefined

// 将路由路径归一化为白名单规范形式：去语言前缀与首尾斜杠；docs 动态页统一归并为 docs；首页保留 '/'
function normalizePath(pathname: string): string {
  let path = pathname.replace(LOCALE_PREFIX_RE, '')
  if (path === '') path = '/'
  if (path === '/docs' || path.startsWith('/docs/')) return 'docs'
  const stripped = path.replace(/^\/+/, '').replace(/\/+$/, '')
  return stripped === '' ? '/' : stripped
}

// 路由映射为使用 key；不在白名单内返回 null（不上报）
function toUsageKey(pathname: string): string | null {
  const normalized = normalizePath(pathname)
  return USAGE_PAGES.includes(normalized) ? `page:${normalized}` : null
}

// 上报缓冲事件：useBeacon 为 true 时用 sendBeacon（不受页面卸载影响），否则用 $fetch
function flush(useBeacon = false): void {
  if (buffer.length === 0) return
  const events = buffer
  buffer = []
  if (flushTimer) {
    clearInterval(flushTimer)
    flushTimer = undefined
  }
  if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
    const payload = JSON.stringify({ events })
    navigator.sendBeacon('/api/usage', new Blob([payload], { type: 'application/json' }))
    return
  }
  $fetch('/api/usage', { method: 'POST', body: { events } }).catch(() => {})
}

// 确保存在定时 flush 定时器（惰性启动，空闲时不空转）
function scheduleFlush(): void {
  if (flushTimer) return
  flushTimer = setInterval(() => flush(), FLUSH_INTERVAL_MS)
}

// 记录一次页面访问：缓冲内相邻重复 key 合并增量，减少批次体积
function reportPageView(pathname: string): void {
  const key = toUsageKey(pathname)
  if (!key) return
  const last = buffer[buffer.length - 1]
  if (last && last.key === key) {
    last.delta += 1
  } else {
    buffer.push({ key, delta: 1 })
  }
  if (buffer.length >= REPORT_BATCH_LIMIT) flush()
  else scheduleFlush()
}

export default defineNuxtPlugin(() => {
  const router = useRouter()
  const route = useRoute()

  // 首个页面：插件执行时路由已由 SSR/水合解析完成，直接上报
  reportPageView(route.path)
  // 后续应用内导航：每次路由变化上报一次
  router.afterEach((to) => {
    reportPageView(to.path)
  })

  // 页面隐藏/卸载时用 sendBeacon 冲走缓冲，避免统计丢失
  const handleHide = () => flush(true)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') handleHide()
  })
  window.addEventListener('pagehide', handleHide)
})