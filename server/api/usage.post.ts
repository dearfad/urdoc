import { usageReportSchema } from '~/types/usage'
import { incrementUsage } from '../utils/usage'

// 客户端页面上报：匿名可写，key 经白名单过滤，批量条数与单条增量受限
// incrementUsage 内部已吞掉写入失败并记录日志，不影响客户端浏览；成功返回 204
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = usageReportSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: '上报参数不正确' })
  }

  // 批内逐条累加：同一 key 可能出现多次，顺序处理保证累加正确
  for (const { key, delta } of parsed.data.events) {
    await incrementUsage(key, delta)
  }

  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })
})