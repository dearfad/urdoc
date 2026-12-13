import type { H3Event } from 'h3'
import type { z } from 'zod'
import type { AdminStudent } from '~/types/admin'
import { parseJsonb } from './pg'

// students 表原始行：数据接口可能把 bigint 返回为数字或字符串，jsonb 可能返回字符串
export interface StudentRow {
  id: number | string
  name: string
  student_number: string
  data: unknown
}

// 管理页学生接口统一的管理员身份校验，不信任前端传入的角色字段
export async function requireAdmin(event: H3Event) {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, message: '仅管理员可以管理学生列表' })
  }
  return user
}

// 解析路由中的学生 id，必须是正整数
export function parseStudentId(event: H3Event): number {
  const raw = getRouterParam(event, 'id')
  const id = Number(raw)
  if (!raw || !Number.isSafeInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: '学生 id 非法' })
  }
  return id
}

// 用 zod schema 校验请求体，失败时抛出首个校验错误
export function parseStudentBody<S extends z.ZodType>(schema: S, body: unknown): z.infer<S> {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, message: parsed.error.issues[0]?.message || '请求参数不正确' })
  }
  return parsed.data
}

// 数据库行转换为前端 DTO：bigint id 统一为 number，jsonb 统一解析为对象
export function toAdminStudent(row: StudentRow): AdminStudent {
  const data = parseJsonb<Record<string, unknown>>(row.data)
  return {
    id: Number(row.id) || 0,
    name: row.name,
    studentNumber: row.student_number,
    data: data && typeof data === 'object' && !Array.isArray(data) ? data : {},
  }
}

// 把数据接口错误转换为可读业务错误：缺表、学号重复、其他
export function throwStudentsDbError(error: { message: string; code?: string }): never {
  if (error.code === '42P01') {
    throw createError({
      statusCode: 500,
      message: '学生表 students 不存在，请先在 EdgeOne 控制台执行 002_students_pg.sql',
    })
  }
  if (error.code === '23505') {
    throw createError({ statusCode: 409, message: '学号已存在，请更换后重试' })
  }
  throw createError({ statusCode: 500, message: error.message })
}
