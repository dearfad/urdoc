import { avatarKeyFromUrl, getAvatarStore } from '../../utils/avatar-blob'
import { createPgClient } from '../../utils/pg'

// 回收多次重新生成头像后、从未写入 records.data 的中间对象
export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'teacher') {
    throw createError({ statusCode: 403, statusMessage: '仅教师可以清理头像' })
  }

  const { data: rows, error } = await createPgClient().from('records').select('data')
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const referenced = new Set<string>()
  for (const row of (rows ?? []) as { data?: { image?: { avatar?: { url?: string | null } } } }[]) {
    const key = avatarKeyFromUrl(row.data?.image?.avatar?.url ?? '')
    if (key) referenced.add(key)
  }

  const store = getAvatarStore()
  let blobs: { key: string }[]
  try {
    const result = await store.list({ prefix: 'avatars/', paginate: true })
    blobs = result.blobs
  } catch (error: any) {
    throw createError({ statusCode: 503, statusMessage: error?.message || 'Blob 存储不可用' })
  }

  let deleted = 0
  let failed = 0
  for (const blob of blobs) {
    if (referenced.has(blob.key)) continue
    try {
      await store.delete(blob.key)
      deleted++
    } catch (error) {
      failed++
      console.warn('[avatar-blob] 清理失败：', blob.key, error)
    }
  }

  return { scanned: blobs.length, referenced: referenced.size, deleted, failed }
})
