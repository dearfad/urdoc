import type { UsageCounterItem, UsageStatus } from '~/types/usage'
import { createPgClient } from '../../utils/pg'

// 管理页使用统计读取：汇总 usage 表，服务端强制校验管理员身份
export default defineEventHandler(async (event): Promise<UsageStatus> => {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: '仅管理员可以查看使用统计' })
  }

  // 响应随会话变化，避免 CDN 缓存给其他用户
  setHeader(event, 'Cache-Control', 'no-store')

  const db = createPgClient()

  // 优先调用服务端聚合函数 get_usage_totals：只返回 key 数量级的行，
  // 不受 Data API 默认行数限制影响，累计口径也集中在数据库侧
  const { data: totalRows, error: totalError } = await db.rpc('get_usage_totals')

  let items: UsageCounterItem[]
  if (!totalError && totalRows) {
    // bigint count 经 Data API 可能返回字符串，统一转为 number
    items = (totalRows as { key: string; count: number | string; last_used_at: string }[]).map((row) => ({
      key: row.key,
      count: Number(row.count) || 0,
      updatedAt: row.last_used_at,
    }))
  } else {
    // 兜底：函数不可用（如迁移未执行完整）时读每日明细在 JS 侧汇总
    const { data, error } = await db.from('usage').select('key, count, updated_at')
    if (error) {
      throw createError({
        statusCode: 500,
        statusMessage:
          error.code === '42P01'
            ? 'usage 表不存在，请先在 EdgeOne 控制台执行 004_usage_pg.sql'
            : error.message,
      })
    }
    // usage 表按 (day, key) 存储每日计数：count 求和、updatedAt 取最新一次累加时间
    const rows = (data ?? []) as { key: string; count: number | string; updated_at: string }[]
    const totals = new Map<string, { count: number; updatedAt: string }>()
    for (const row of rows) {
      const count = Number(row.count) || 0
      const prev = totals.get(row.key)
      if (prev) {
        prev.count += count
        if (row.updated_at > prev.updatedAt) prev.updatedAt = row.updated_at
      } else {
        totals.set(row.key, { count, updatedAt: row.updated_at })
      }
    }
    items = [...totals.entries()]
      .map(([key, value]) => ({ key, count: value.count, updatedAt: value.updatedAt }))
      .sort((a, b) => b.count - a.count)
  }

  return { items, checkedAt: new Date().toISOString() }
})