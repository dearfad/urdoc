import { normalizeRecordLanguage } from '~/types/admin'
import {
  getAvatarStore,
  putAvatarBuffer,
  putSongBuffer,
  recordAvatarKey,
  recordSongKey,
} from '../../utils/avatar-blob'
import { createPgClient, parseRecordLanguage, resolveRequestLanguage } from '../../utils/pg'
import { incrementUsage } from '../../utils/usage'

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
  // 服务端强制校验管理身份（教师 / 管理员），不依赖前端按钮的禁用状态
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'teacher' && user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: '仅教师或管理员可以保存记录' })
  }

  // 头像用纯 base64 字符串随 JSON 传输：二进制走 multipart 会在部分运行时被按 UTF-8 文本解析，造成不可逆转码
  const body = await readBody(event)
  const id = Number(body?.id ?? 0) || 0
  if (!Number.isInteger(id) || id < 0) {
    throw createError({ statusCode: 400, statusMessage: '记录 id 非法' })
  }
  const language = body?.language === undefined
    ? resolveRequestLanguage(event)
    : normalizeRecordLanguage(body.language)
  if (!language) {
    throw createError({ statusCode: 400, statusMessage: '记录语言参数非法' })
  }
  const caseContent = body?.case && typeof body.case === 'object' ? body.case : {}
  const storyContent = typeof body?.story === 'string' ? body.story : null
  // 故事衍生内容（对话 / 讨论 / 点评）与故事正文一同保存，供按语言读取与转换
  const conversation = typeof body?.conversation === 'string' ? body.conversation : null
  const discussion = typeof body?.discussion === 'string' ? body.discussion : null
  const comment = typeof body?.comment === 'string' ? body.comment : null
  const rawTest = body?.test
  const testContent = rawTest && typeof rawTest === 'object' ? rawTest : typeof rawTest === 'string' ? rawTest : null
  const rawAvatar = typeof body?.avatar === 'string' ? body.avatar.trim() : ''
  const avatarBase64 = rawAvatar.includes(',') ? rawAvatar.slice(rawAvatar.indexOf(',') + 1) : rawAvatar
  const hasAvatar = /^[A-Za-z0-9+/]+={0,2}$/.test(avatarBase64)
  const rawSong = typeof body?.song === 'string' ? body.song.trim() : ''
  const songBase64 = rawSong.includes(',') ? rawSong.slice(rawSong.indexOf(',') + 1) : rawSong
  const hasSong = /^[A-Za-z0-9+/]+={0,2}$/.test(songBase64)

  // data 列只存内容与媒体标记（1 有 / 0 无），图片与歌曲本体分别在 Blob 的 <id>/avatar.jpg、<id>/song.mp3
  const payload = {
    data: {
      case: { content: caseContent },
      story: { content: storyContent, conversation, discussion, comment },
      test: { content: testContent },
      image: { avatar: hasAvatar ? 1 : 0 },
      audio: { song: hasSong ? 1 : 0 },
    },
  }
  const db = createPgClient()
  let recordId = id

  if (id === 0) {
    const { data, error } = await db
      .from('records')
      .insert({ ...payload, language })
      .select('id')
      .maybeSingle()
    if (error) throwDbError(error)
    recordId = Number((data as { id: number | string } | null)?.id ?? 0)
    if (!recordId) throw createError({ statusCode: 500, statusMessage: '新建记录未返回有效 id' })
  } else {
    // 覆盖前先校验记录语言，避免把英文内容写进中文记录（或反之）；须在写头像 Blob 之前完成
    const { data: existing, error: checkError } = await db
      .from('records')
      .select('language')
      .eq('id', id)
      .maybeSingle()
    if (checkError) throwDbError(checkError)
    if (!existing) throw createError({ statusCode: 404, statusMessage: `记录 #${id} 不存在，无法覆盖保存` })
    const existingLanguage = parseRecordLanguage((existing as { language?: unknown }).language)
    if (existingLanguage !== language) {
      throw createError({
        statusCode: 409,
        statusMessage: `记录 #${id} 的语言为 ${existingLanguage}，请切换界面语言或生成 ${language} 版本后再保存`,
      })
    }
  }

  // 固定 key：按记录 id 覆盖写入；没有媒体时清掉旧对象，保持 Blob 与标记一致
  const avatarKey = recordAvatarKey(recordId)
  if (hasAvatar) {
    const buffer = Buffer.from(avatarBase64, 'base64')
    await putAvatarBuffer(buffer, avatarKey)
  } else {
    try {
      await getAvatarStore().delete(avatarKey)
    } catch (error) {
      console.warn('[records] 清理旧头像失败：', avatarKey, error)
    }
  }

  const songKey = recordSongKey(recordId)
  if (hasSong) {
    await putSongBuffer(Buffer.from(songBase64, 'base64'), songKey)
  } else {
    try {
      await getAvatarStore().delete(songKey)
    } catch (error) {
      console.warn('[records] 清理旧歌曲失败：', songKey, error)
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

  // 使用统计：保存成功后计数，waitUntil 不阻塞响应
  event.waitUntil(incrementUsage('feature:record-save'))
  return { id: recordId }
})
