import { BLOB_CACHE_CONTROL, contentTypeFromKey, isValidBlobKey, readBlobBytes } from '../../../utils/avatar-blob'
import { createPgClient, parseRecordPublic } from '../../../utils/pg'

// Blob SDK 不提供公开直链，这里把对象以同源 URL 暴露，供 data 与页面引用。
// 路由位于 /api/blob/records/，path 参数即存储 key（如 1/avatar.jpg）。
export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'path') ?? ''
  if (!isValidBlobKey(key)) {
    throw createError({ statusCode: 400, statusMessage: '非法资源地址' })
  }

  // 数字一级目录为 records 表记录媒体（头像 / 歌曲）：未登录只允许读取 public = true 的记录，
  // 避免通过 Blob 直链绕过 /api/records 的公开范围限制；tmp- 临时对象不涉及记录数据
  if (/^\d+\//.test(key)) {
    setHeader(event, 'Vary', 'Cookie')
    const recordId = Number(key.split('/')[0])
    const { data: row } = await createPgClient()
      .from('records')
      .select('public')
      .eq('id', recordId)
      .maybeSingle()
    const { user } = await getUserSession(event)
    if (!user && !parseRecordPublic((row as { public?: unknown } | null)?.public)) {
      throw createError({ statusCode: 403, statusMessage: '仅公开记录的头像可匿名访问' })
    }
  }

  let bytes: ArrayBuffer | null
  try {
    bytes = await readBlobBytes(key)
  } catch (error: any) {
    throw createError({
      statusCode: 503,
      statusMessage: error?.message || 'Blob 存储不可用，请检查 EdgeOne 项目绑定与 records 命名空间',
    })
  }
  if (!bytes) {
    throw createError({ statusCode: 404, statusMessage: '资源不存在' })
  }

  setHeader(event, 'Content-Type', contentTypeFromKey(key))
  setHeader(event, 'Cache-Control', BLOB_CACHE_CONTROL)
  return Buffer.from(bytes)
})
