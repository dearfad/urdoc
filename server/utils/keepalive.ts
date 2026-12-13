import type { DbKeepalivePingResult } from '../../app/types/admin'
import { createPgClient } from './pg'

type KeepaliveRow = {
  id: number
  pinged_at: string
}

// 真正访问数据库并更新 pinged_at，供定时任务与管理页手动保活共用
export async function pingKeepalive(): Promise<DbKeepalivePingResult> {
  const at = new Date().toISOString()

  const { data, error } = await createPgClient()
    .from('keepalive')
    .upsert({ id: 1, pinged_at: at })
    .select('id, pinged_at')

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage:
        error.code === '42P01'
          ? '保活表 keepalive 不存在，请先在 EdgeOne 控制台执行 001_keepalive_pg.sql'
          : error.message,
    })
  }

  const rows = (data as KeepaliveRow[] | null)?.length ?? 0

  return {
    ok: true,
    at,
    pingedAt: at,
    rows,
  }
}
