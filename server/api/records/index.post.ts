import { getAvatarStore, putAvatarBuffer } from '../../utils/avatar-blob'
import { createPgClient } from '../../utils/pg'

function throwDbError(error: { message: string; code?: string }): never {
  if (error.code === '42P01') {
    throw createError({
      statusCode: 500,
      statusMessage: '记录表 records 不存在，请先在 EdgeOne 控制台执行 003_records_pg.sql',
    })
  }
  throw createError({ statusCode: 500, statusMessage: error.message })
}

// 表单里的 case / story 用 JSON 字符串传输，避免把结构化数据拆成多个字段
function parseJsonField(value: FormDataEntryValue | null, fallback: unknown): unknown {
  if (typeof value !== 'string' || !value.trim()) return fallback
  try {
    return JSON.parse(value)
  } catch {
    throw createError({ statusCode: 400, statusMessage: '保存内容格式不正确' })
  }
}

export default defineEventHandler(async (event) => {
  // 服务端强制校验教师身份，不依赖前端按钮的禁用状态
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'teacher') {
    throw createError({ statusCode: 403, statusMessage: '仅教师可以保存记录' })
  }

  const form = await readFormData(event)
  const id = Number(form.get('id') || 0) || 0
  if (!Number.isInteger(id) || id < 0) {
    throw createError({ statusCode: 400, statusMessage: '记录 id 非法' })
  }
  const caseContent = parseJsonField(form.get('case'), {})
  const storyContent = parseJsonField(form.get('story'), null)
  const avatar = form.get('avatar')
  const hasAvatar = avatar instanceof File && avatar.size > 0

  // data 列只存内容与头像标记（1 有 / 0 无），图片本体在 Blob 的 <id>/avatar.png
  const payload = {
    data: {
      case: { content: caseContent },
      story: { content: storyContent },
      image: { avatar: hasAvatar ? 1 : 0 },
    },
  }
  const db = createPgClient()
  let recordId = id

  if (id === 0) {
    const { data, error } = await db.from('records').insert(payload).select('id').maybeSingle()
    if (error) throwDbError(error)
    recordId = Number((data as { id: number | string } | null)?.id ?? 0)
    if (!recordId) throw createError({ statusCode: 500, statusMessage: '新建记录未返回有效 id' })
  }

  // 固定 key：按记录 id 覆盖写入；没有头像时清掉旧对象，保持 Blob 与标记一致
  const avatarKey = `${recordId}/avatar.png`
  if (hasAvatar) {
    const buffer = Buffer.from(await avatar.arrayBuffer())
    await putAvatarBuffer(buffer, avatar.type || 'image/png', avatarKey)
  } else {
    try {
      await getAvatarStore().delete(avatarKey)
    } catch (error) {
      console.warn('[records] 清理旧头像失败：', avatarKey, error)
    }
  }

  if (id !== 0) {
    const { data, error } = await db
      .from('records')
      .update(payload)
      .eq('id', id)
      .select('id')
      .maybeSingle()
    if (error) throwDbError(error)
    if (!data) throw createError({ statusCode: 404, statusMessage: `记录 #${id} 不存在，无法覆盖保存` })
  }

  return { id: recordId }
})
