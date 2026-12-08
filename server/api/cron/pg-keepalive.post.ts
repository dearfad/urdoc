import { createClient } from '@edgeone/makers-pg'

export default defineEventHandler(async () => {
  const url = process.env.MY_PG_URL
  const secretKey = process.env.MY_PG_SECRET_KEY

  if (!url || !secretKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'PostgreSQL 环境变量未配置',
    })
  }

  const db = createClient(url, secretKey)

  // 真正访问数据库，单纯返回 200 的健康检查不算数据库请求
  const { data, error } = await db.from('db_keepalive').select('id').limit(1)

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  return {
    ok: true,
    at: new Date().toISOString(),
    rows: data.length,
  }
})
