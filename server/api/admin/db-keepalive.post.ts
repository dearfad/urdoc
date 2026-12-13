import type { DbKeepalivePingResult } from '../../../app/types/admin'
import { pingKeepalive } from '../../utils/keepalive'

// 管理页手动数据库保活：服务端强制校验管理员身份后写入 keepalive.pinged_at
export default defineEventHandler(async (event): Promise<DbKeepalivePingResult> => {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: '仅管理员可以执行数据库保活' })
  }

  return pingKeepalive()
})
