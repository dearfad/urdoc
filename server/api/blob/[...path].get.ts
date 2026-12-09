import { contentTypeFromKey, getAvatarStore } from '../../utils/avatar-blob'

// Blob SDK 不提供公开直链，这里把对象以同源 URL 暴露，供 data 与页面图片引用
export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'path') ?? ''
  if (!/^avatars\/[\w-]+\.(png|jpe?g|webp|gif)$/.test(key)) {
    throw createError({ statusCode: 400, statusMessage: '非法图片地址' })
  }

  let bytes: ArrayBuffer | null
  try {
    bytes = await getAvatarStore().get(key, { type: 'arrayBuffer' })
  } catch (error: any) {
    throw createError({
      statusCode: 503,
      statusMessage: error?.message || 'Blob 存储不可用，请检查 EDGEONE_PROJECT_ID 与 EDGEONE_API_TOKEN',
    })
  }
  if (!bytes) {
    throw createError({ statusCode: 404, statusMessage: '图片不存在' })
  }

  setHeader(event, 'Content-Type', contentTypeFromKey(key))
  setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
  return Buffer.from(bytes)
})
