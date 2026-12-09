import {
  BLOB_CACHE_CONTROL,
  contentTypeFromKey,
  isLegacyAvatarKey,
  isValidBlobKey,
  readBlobBytes,
} from '../../utils/avatar-blob'

// Blob SDK 不提供公开直链，这里把对象以同源 URL 暴露，供 data 与页面引用
export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'path') ?? ''
  if (!isValidBlobKey(key) && !isLegacyAvatarKey(key)) {
    throw createError({ statusCode: 400, statusMessage: '非法资源地址' })
  }

  let bytes: ArrayBuffer | null
  try {
    bytes = await readBlobBytes(key)
  } catch (error: any) {
    throw createError({
      statusCode: 503,
      statusMessage: error?.message || 'Blob 存储不可用，请检查 EDGEONE_PROJECT_ID 与 EDGEONE_API_TOKEN',
    })
  }
  if (!bytes) {
    throw createError({
      statusCode: 404,
      statusMessage: isLegacyAvatarKey(key) ? '历史头像已失效，请重新生成' : '资源不存在',
    })
  }

  setHeader(event, 'Content-Type', contentTypeFromKey(key))
  setHeader(event, 'Cache-Control', BLOB_CACHE_CONTROL)
  return Buffer.from(bytes)
})
