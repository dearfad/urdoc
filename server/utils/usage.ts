import { USAGE_PAGES, USAGE_FEATURES } from '~/types/usage'
import { createPgClient } from './pg'

// 使用计数白名单：page:<route> 与 feature:<name>，由 ~/types/usage 的共享白名单构建
// 服务端统一按此白名单过滤，防止写入非法 key 撑大计数表
const ALLOWED_USAGE_KEYS = new Set<string>([
  ...USAGE_PAGES.map((page) => `page:${page}`),
  ...USAGE_FEATURES.map((feature) => `feature:${feature}`),
])

// key 是否在白名单内
export function isAllowedUsageKey(key: unknown): boolean {
  return typeof key === 'string' && ALLOWED_USAGE_KEYS.has(key)
}

// 北京时间自然日（YYYY-MM-DD），与 increment_usage 函数的 day 口径保持一致
function beijingDay(): string {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10)
}

// 累加兜底：当 Data API 的 .rpc() 不可用时改用读-改-写 + upsert
// 并发读-改-写可能覆盖计数，教学场景并发低可接受；正常优先走 increment_usage 原子函数
// usage 表为 (day, key) 复合主键，读写均需带上当日日期
async function incrementUsageByReadModifyWrite(key: string, delta: number): Promise<void> {
  const db = createPgClient()
  const day = beijingDay()
  const { data, error } = await db
    .from('usage')
    .select('count')
    .eq('day', day)
    .eq('key', key)
    .maybeSingle()
  if (error) {
    console.warn('[usage] 读取计数失败：', key, error.message)
    return
  }
  const row = data as { count: number | string } | null
  const next = (Number(row?.count) || 0) + delta
  const { error: upsertError } = await db.from('usage').upsert({
    day,
    key,
    count: next,
    updated_at: new Date().toISOString(),
  })
  if (upsertError) console.warn('[usage] 写入计数失败：', key, upsertError.message)
}

// 累加使用次数：fire-and-forget，失败仅记录日志，绝不影响主流程
// 优先调用 increment_usage 函数（单语句 INSERT ... ON CONFLICT DO UPDATE）原子累加；失败时退化为读-改-写
export async function incrementUsage(key: string, delta = 1): Promise<void> {
  if (!isAllowedUsageKey(key) || !Number.isInteger(delta) || delta <= 0) return
  try {
    const { error } = await createPgClient().rpc('increment_usage', { p_key: key, p_delta: delta })
    if (error) await incrementUsageByReadModifyWrite(key, delta)
  } catch (error) {
    console.warn('[usage] 累加计数异常：', key, error)
  }
}