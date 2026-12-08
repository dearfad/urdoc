import { createClient } from '@edgeone/makers-pg'
import type { Client } from '@edgeone/makers-pg'

// 集中创建 EdgeOne PG 服务端客户端
// 使用 secret key 绕过 RLS，仅限服务端，禁止下发浏览器
export function createPgClient(): Client {
  const url = process.env.MY_PG_URL
  const secretKey = process.env.MY_PG_SECRET_KEY

  if (!url || !secretKey) {
    throw createError({
      statusCode: 503,
      statusMessage: 'PostgreSQL 环境变量未配置，请检查 MY_PG_URL 与 MY_PG_SECRET_KEY',
    })
  }

  return createClient(url, secretKey)
}
