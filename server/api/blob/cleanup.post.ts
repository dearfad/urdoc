import { getAvatarStore, recordAvatarKey, recordSongKey } from '../../utils/avatar-blob'
import { createPgClient, parseJsonb } from '../../utils/pg'

// 回收不再被记录引用的头像与歌曲对象。data.image.avatar / data.audio.song 只存 1/0，
// 因此按记录 id 拼固定 key，而不是从 data 里扫描 URL。
export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'teacher' && user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: '仅教师或管理员可以清理头像' })
  }

  const { data: rows, error } = await createPgClient().from('records').select('id, data')
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const referenced = new Set<string>()
  for (const row of (rows ?? []) as { id: number | string; data?: unknown }[]) {
    const data = parseJsonb<{ image?: { avatar?: unknown }; audio?: { song?: unknown } }>(row.data)
    if (Number(data?.image?.avatar) === 1) referenced.add(recordAvatarKey(row.id))
    if (Number(data?.audio?.song) === 1) referenced.add(recordSongKey(row.id))
  }

  const store = getAvatarStore()
  let blobs: { key: string }[]
  try {
    const result = await store.list({ paginate: true })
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
