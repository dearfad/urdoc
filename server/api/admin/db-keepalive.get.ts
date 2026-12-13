import type { DbKeepaliveStatus } from '../../../app/types/admin'
import { createPgClient } from '../../utils/pg'

// 管理页数据库保活状态：读取 keepalive 表最后一次写入时间，服务端强制校验管理员身份
export default defineEventHandler(async (event): Promise<DbKeepaliveStatus> => {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: '仅管理员可以查看数据库保活状态' })
  }

  const { data, error } = await createPgClient()
    .from('keepalive')
    .select('pinged_at')
    .eq('id', 1)
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage:
        error.code === '42P01'
          ? '保活表 keepalive 不存在，请先在 EdgeOne 控制台执行 001_keepalive_pg.sql'
          : error.message,
    })
  }

  return {
    pingedAt: (data as { pinged_at: string } | null)?.pinged_at ?? null,
    checkedAt: new Date().toISOString(),
  }
})
