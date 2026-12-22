import { createPgClient, parseJsonb, parseRecordPublic } from '../../utils/pg'

// 列出记录供读取弹窗选择：已登录用户可读取全部，未登录用户仅能读取 public = true 的记录
// 传 public=true 时强制只返回公开记录（供公开病例读取按钮使用）
export default defineEventHandler(async (event) => {
  // 返回内容随会话变化，避免 CDN 把登录用户的记录列表缓存给未登录用户
  setHeader(event, 'Vary', 'Cookie')
  const { user } = await getUserSession(event)
  const onlyPublic = getQuery(event).public === 'true'

  let query = createPgClient().from('records').select('id, data, public')
  if (!user || onlyPublic) query = query.eq('public', true)
  const { data, error } = await query.order('id', { ascending: false })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage:
        error.code === '42P01'
          ? '记录表 records 不存在，请先在 EdgeOne 控制台执行 003_records_pg.sql'
          : error.message,
    })
  }

  // bigint 经 Data API 可能返回字符串，统一转为数字供前端比较
  const records = ((data ?? []) as { id: number | string; data: unknown; public?: unknown }[]).map((row) => ({
    id: Number(row.id) || 0,
    data: parseJsonb(row.data),
    public: parseRecordPublic(row.public),
  }))

  return { records }
})
