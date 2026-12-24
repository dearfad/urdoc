import type { H3Event } from 'h3'
import type { z } from 'zod'
import type { AdminRecord } from '~/types/admin'
import { getAvatarStore, recordAvatarKey, recordSongKey } from './avatar-blob'
import { parseJsonb, parseRecordLanguage, parseRecordPublic } from './pg'

// records 表原始行：数据接口可能把 bigint 返回为数字或字符串，jsonb 可能返回字符串，boolean 可能是布尔或文本
export interface RecordRow {
  id: number | string
  data: unknown
  public?: unknown
  language?: unknown
}

// 管理页记录接口统一的管理员身份校验，不信任前端传入的角色字段
export async function requireRecordAdmin(event: H3Event) {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, message: '仅管理员可以管理保存记录' })
  }
  return user
}

// 解析路由中的记录 id，必须是正整数
export function parseRecordId(event: H3Event): number {
  const raw = getRouterParam(event, 'id')
  const id = Number(raw)
  if (!raw || !Number.isSafeInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: '记录 id 非法' })
  }
  return id
}

// 用 zod schema 校验请求体，失败时抛出首个校验错误
export function parseRecordBody<S extends z.ZodType>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: parsed.error.issues[0]?.message || '请求参数不正确' })
  }
  return parsed.data
}

// 数据库行转换为前端 DTO：bigint id 统一为 number，jsonb 统一解析为对象，public 统一为 boolean，language 归一为 zh-CN/en-US
export function toAdminRecord(row: RecordRow): AdminRecord {
  const data = parseJsonb<Record<string, unknown>>(row.data)
  return {
    id: Number(row.id) || 0,
    data: data && typeof data === 'object' && !Array.isArray(data) ? data : {},
    public: parseRecordPublic(row.public),
    language: parseRecordLanguage(row.language),
  }
}

// 把数据接口错误转换为可读业务错误：缺表、其他
export function throwRecordsDbError(error: { message: string; code?: string }): never {
  if (error.code === '42P01') {
    throw createError({
      statusCode: 500,
      message: '记录表 records 不存在，请先在 EdgeOne 控制台执行 003_records_pg.sql',
    })
  }
  throw createError({ statusCode: 500, message: error.message })
}

// 删除记录时清理固定 key 的头像与歌曲对象；失败仅记录日志，另有 Blob 清理接口兜底
export async function removeRecordBlobs(id: number): Promise<void> {
  for (const key of [recordAvatarKey(id), recordSongKey(id)]) {
    try {
      await getAvatarStore().delete(key)
    } catch (error) {
      console.warn('[admin-records] 清理记录媒体失败：', key, error)
    }
  }
}
