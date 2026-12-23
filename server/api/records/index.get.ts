import { normalizeRecordLanguage } from '~/types/admin'
import { createPgClient, parseJsonb, parseRecordLanguage, parseRecordPublic, resolveRequestLanguage } from '../../utils/pg'

// 列出记录供读取弹窗选择：已登录用户可读取全部，未登录用户仅能读取 public = true 的记录
// 传 public=true 时强制只返回公开记录（供公开病例读取按钮使用）；按 language 过滤对应语言记录
export default defineEventHandler(async (event) => {
  // 返回内容随会话与语言变化，避免 CDN 把其他用户或语言的记录列表缓存出去
  setHeader(event, 'Vary', 'Cookie, Accept-Language')
  const { user } = await getUserSession(event)
  const queryParams = getQuery(event)
  const onlyPublic = queryParams.public === 'true'
  const rawLanguage = queryParams.language
  const language = rawLanguage === undefined
    ? resolveRequestLanguage(event)
    : (() => {
        const normalized = normalizeRecordLanguage(Array.isArray(rawLanguage) ? rawLanguage[0] : rawLanguage)
        if (!normalized) throw createError({ statusCode: 400, statusMessage: '记录语言参数非法' })
        return normalized
      })()

  let query = createPgClient().from('records').select('id, data, public, language')
  if (!user || onlyPublic) query = query.eq('public', true)
  query = query.eq('language', language)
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
  const records = ((data ?? []) as {
    id: number | string
    data: unknown
    public?: unknown
    language?: unknown
  }[]).map((row) => ({
    id: Number(row.id) || 0,
    data: parseJsonb(row.data),
    public: parseRecordPublic(row.public),
    language: parseRecordLanguage(row.language),
  }))

  return { records }
})
