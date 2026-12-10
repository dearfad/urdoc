import { z } from 'zod'
import {
  avatarKeyFromUrl,
  deleteAvatarByUrl,
  isBlobAvatarUrl,
  isTemporaryBlobKey,
  moveAvatarToRecord,
} from '../../utils/avatar-blob'
import { createPgClient, parseJsonb } from '../../utils/pg'

// id 为 0 表示新建；非 0 表示读取出来的记录，保存时覆盖原行
const bodySchema = z.object({
  id: z.coerce.number().int().nonnegative().default(0),
  case: z.object({
    content: z.record(z.string(), z.unknown()),
  }),
  story: z
    .object({
      content: z.string().nullable(),
    })
    .optional(),
  image: z
    .object({
      avatar: z
        .object({
          url: z.string(),
          contentType: z.string().optional(),
        })
        .nullable(),
    })
    .optional(),
})

function throwDbError(error: { message: string; code?: string }): never {
  if (error.code === '42P01') {
    throw createError({
      statusCode: 500,
      statusMessage: '记录表 records 不存在，请先在 EdgeOne 控制台执行 003_records_pg.sql',
    })
  }
  throw createError({ statusCode: 500, statusMessage: error.message })
}

export default defineEventHandler(async (event) => {
  // 服务端强制校验教师身份，不依赖前端按钮的禁用状态
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'teacher') {
    throw createError({ statusCode: 403, statusMessage: '仅教师可以保存记录' })
  }

  const parsed = bodySchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: '保存内容格式不正确，需要 id 与 case.content，story.content 与 image.avatar 可选',
    })
  }

  const { id, ...rest } = parsed.data
  // 头像必须是已转存到 Blob 的 /api/blob 链接；agnes 等 provider 外链会过期，不能写进记录
  const avatarUrl = rest.image?.avatar?.url ?? null
  if (avatarUrl && !isBlobAvatarUrl(avatarUrl)) {
    throw createError({
      statusCode: 400,
      statusMessage: '头像尚未转存到 Blob，请重新生成头像后再保存',
    })
  }
  // data 列只保存 case.content、story.content 与头像链接，不写 base64 或 id
  const payload = { data: rest }
  const db = createPgClient()

  if (id === 0) {
    const { data, error } = await db.from('records').insert(payload).select('id').maybeSingle()
    if (error) throwDbError(error)
    const newId = Number((data as { id: number | string } | null)?.id ?? 0)
    if (!newId) throw createError({ statusCode: 500, statusMessage: '新建记录未返回有效 id' })
    // 新记录拿到真实 id 后，把生成阶段的临时目录整体搬到正式目录
    const moved = await moveAvatarToRecord(avatarUrl, newId)
    const tempKey = avatarUrl ? avatarKeyFromUrl(avatarUrl) : null
    if (avatarUrl && tempKey && isTemporaryBlobKey(tempKey) && !moved) {
      // 搬运失败不能把临时 key 留在记录里，否则跨设备读取时对象可能已被回收
      if (rest.image?.avatar) rest.image.avatar.url = null
      const { error: clearError } = await db.from('records').update({ data: rest }).eq('id', newId)
      if (clearError) throwDbError(clearError)
      throw createError({ statusCode: 502, statusMessage: '头像转存到记录目录失败，请重新生成头像后保存' })
    }
    if (moved && rest.image?.avatar) {
      rest.image.avatar.url = moved
      const { error: fixError } = await db.from('records').update({ data: rest }).eq('id', newId)
      if (fixError) throwDbError(fixError)
    }
    return { id: newId }
  }

  // 若头像仍在临时目录，先整体搬到当前记录的正式目录
  const moved = await moveAvatarToRecord(avatarUrl, id)
  const tempKey = avatarUrl ? avatarKeyFromUrl(avatarUrl) : null
  if (avatarUrl && tempKey && isTemporaryBlobKey(tempKey) && !moved) {
    throw createError({ statusCode: 502, statusMessage: '头像转存到记录目录失败，请重新生成头像后保存' })
  }
  if (moved && rest.image?.avatar) rest.image.avatar.url = moved

  // 覆盖前记下原头像链接，成功后删除已不再被引用的 Blob 对象（历史 key 与扩展名残留）
  const { data: oldRow, error: oldError } = await db.from('records').select('data').eq('id', id).maybeSingle()
  if (oldError) throwDbError(oldError)
  const oldData = parseJsonb<{ image?: { avatar?: { url?: string | null } } }>(
    (oldRow as { data?: unknown } | null)?.data,
  )
  const oldAvatarUrl = oldData?.image?.avatar?.url ?? null

  const { data, error } = await db
    .from('records')
    .update(payload)
    .eq('id', id)
    .select('id')
    .maybeSingle()
  if (error) throwDbError(error)
  if (!data) {
    throw createError({ statusCode: 404, statusMessage: `记录 #${id} 不存在，无法覆盖保存` })
  }

  if (oldAvatarUrl && oldAvatarUrl !== rest.image?.avatar?.url) {
    await deleteAvatarByUrl(oldAvatarUrl)
  }

  return { id }
})
