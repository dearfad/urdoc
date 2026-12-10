import { BLOB_CACHE_CONTROL, contentTypeFromKey, isValidBlobKey, readBlobBytes } from '../../../utils/avatar-blob'

// Blob SDK 不提供公开直链，这里把对象以同源 URL 暴露，供 data 与页面引用。
// 路由位于 /api/blob/records/，path 参数即存储 key（如 1/avatar.png）。
export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'path') ?? ''
  if (!isValidBlobKey(key)) {
    throw createError({ statusCode: 400, statusMessage: '非法资源地址' })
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
