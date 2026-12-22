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

// Data API 在部分形态下会把 jsonb 列返回为字符串，读取时统一解析，避免上游字段取不到
export function parseJsonb<T = unknown>(value: unknown): T | null {
  if (value == null) return null
  if (typeof value !== 'string') return value as T
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

// Data API 在部分形态下会把 boolean 列返回为 't'/'f'、1/0 或 'true'/'false'
export function parseRecordPublic(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 't' || value === 'true'
}
