import { createPgClient } from '../../utils/pg'

type KeepaliveRow = {
  id: number
  pinged_at: string
}

export default defineEventHandler(async () => {
  const db = createPgClient()

  const at = new Date().toISOString()

  // 真正访问数据库，单纯返回 200 的健康检查不算数据库请求
  // 同时把 pinged_at 更新为本次访问时间，作为最后一次保活记录
  const { data, error } = await db.from('keepalive').upsert({ id: 1, pinged_at: at }).select('id, pinged_at')

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  const rows = (data as KeepaliveRow[] | null)?.length ?? 0

  return {
    ok: true,
    at,
    pingedAt: at,
    rows,
  }
})
