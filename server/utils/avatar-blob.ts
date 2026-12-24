import { randomUUID } from 'node:crypto'
import { getStore } from '@edgeone/pages-blob'

const STORE_NAME = 'records'
// 路由位于 /api/blob/records/，URL 与存储 key 通过它衔接
const BLOB_PATH = '/api/blob/records/'
// 固定 key 会被覆盖，不能用长缓存；否则重新保存后浏览器/CDN 仍返回旧头像（甚至旧的 404）
export const BLOB_CACHE_CONTROL = 'public, max-age=0, must-revalidate'
const MAX_AVATAR_BYTES = 12 * 1024 * 1024
const MAX_SONG_BYTES = 40 * 1024 * 1024

const EXT_BY_MEDIA_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}
const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
}

const IMAGE_EXTS = '(?:png|jpe?g|webp|gif)'
const MEDIA_EXTS = '(?:png|jpe?g|webp|gif|mp4|webm|mp3|wav|ogg|m4a)'
// 一级目录是记录 id（临时对象是 tmp-<id>），二级是固定语义文件名
const BLOB_KEY_RE = new RegExp(
  `^(?:\\d+|tmp-[\\w-]+)/(?:avatar(?:-\\d+)?|illustration|video|audio|song)\\.${MEDIA_EXTS}$`,
  'i',
)

function createStore(name: string) {
  const projectId = process.env.EDGEONE_PROJECT_ID
  const token = process.env.EDGEONE_API_TOKEN
  return projectId && token ? getStore({ name, projectId, token }) : getStore(name)
}

// 线上在 Makers Cloud Function 内自动鉴权；本地开发用项目凭证走外部访问模式
export function getAvatarStore() {
  return createStore(STORE_NAME)
}

function avatarUrl(key: string): string {
  return `${BLOB_PATH}${key}`
}

export function isValidBlobKey(key: string): boolean {
  return BLOB_KEY_RE.test(key)
}

// 记录头像统一 key：<id>/avatar.jpg，对外链接由 BLOB_PATH 补上 /api/blob/records/
export function recordAvatarKey(id: number | string): string {
  return `${id}/avatar.jpg`
}

// 歌曲创作产物统一 key：<id>/song.mp3，与头像一同在点击保存时写入
export function recordSongKey(id: number | string): string {
  return `${id}/song.mp3`
}

export function isImageBlobKey(key: string): boolean {
  return new RegExp(`\\.${IMAGE_EXTS}$`, 'i').test(key)
}

// 读操作强制 strong：SDK 默认 eventual 走 CDN 缓存域，刚写入的对象可能读不到
const READ_OPTIONS = { type: 'arrayBuffer', consistency: 'strong' } as const

// 严格按 key 读取，不做任何路径回退
export async function readBlobBytes(key: string): Promise<ArrayBuffer | null> {
  return getAvatarStore().get(key, READ_OPTIONS)
}

export function contentTypeFromKey(key: string): string {
  const subtype = key.split('.').pop()?.toLowerCase() ?? ''
  return CONTENT_TYPE_BY_EXT[subtype] ?? 'application/octet-stream'
}

// 按文件头识别图片，避免把已经被文本化的损坏字节当成图片写入 Blob。
// 典型损坏特征：原始 0x89 变成 UTF-8 替换字符 EF BF BD，PNG 签名不再完整。
export function detectImageMediaType(buffer: Buffer): string | null {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer.toString('ascii', 1, 4) === 'PNG' &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp'
  }
  if (
    buffer.length >= 6 &&
    (buffer.toString('ascii', 0, 6) === 'GIF87a' || buffer.toString('ascii', 0, 6) === 'GIF89a')
  ) {
    return 'image/gif'
  }
  return null
}

// 媒体类型变化时旧扩展名对象不再被引用，顺手删除
async function removeOtherExtensions(key: string): Promise<void> {
  const base = key.replace(/\.(png|jpe?g|webp|gif)$/i, '')
  for (const ext of Object.values(EXT_BY_MEDIA_TYPE)) {
    const variant = `${base}.${ext}`
    if (variant === key) continue
    try {
      await getAvatarStore().delete(variant)
    } catch (error) {
      console.warn('[avatar-blob] 清理扩展名变体失败：', variant, error)
    }
  }
}

async function writeBlobBuffer(key: string, buffer: Buffer): Promise<string> {
  const body = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
  try {
    await getAvatarStore().set(key, body, { cacheControl: BLOB_CACHE_CONTROL })
  } catch (error) {
    // SDK 的凭证错误是不带状态码的英文堆栈，本地开发容易误判为代码问题，这里转成可操作的中文提示
    const detail = error instanceof Error ? error.message : String(error)
    if (/credential exchange failed|Invalid project/i.test(detail)) {
      throw createError({
        statusCode: 502,
        statusMessage:
          'EdgeOne Blob 凭证无效：请确认 .env 的 EDGEONE_PROJECT_ID 与 EDGEONE_API_TOKEN 来自同一个 Pages 项目，' +
          '且 token 是 https://pages.edgeone.ai/document/api-token 生成的 Pages API Token。详情：' +
          detail,
      })
    }
    throw error
  }
  return avatarUrl(key)
}

export async function putAvatarBuffer(buffer: Buffer, keyOverride?: string): Promise<string> {
  if (!buffer.length) throw createError({ statusCode: 502, statusMessage: '头像内容为空' })
  if (buffer.length > MAX_AVATAR_BYTES) {
    throw createError({ statusCode: 413, statusMessage: '头像超过 12MB 限制' })
  }
  const detected = detectImageMediaType(buffer)
  if (!detected) {
    console.warn('[avatar-blob] 拒绝写入损坏或未知格式的图片，文件头：', buffer.subarray(0, 16).toString('hex'))
    throw createError({ statusCode: 400, statusMessage: '头像图片数据已损坏或格式不受支持，请重新生成' })
  }
  const ext = EXT_BY_MEDIA_TYPE[detected] ?? 'png'
  const key = keyOverride ?? `tmp-${randomUUID()}/avatar.${ext}`
  const url = await writeBlobBuffer(key, buffer)
  if (keyOverride) await removeOtherExtensions(keyOverride)
  return url
}

// 按文件头识别 MP3（ID3 标签或 MPEG 帧同步），避免把损坏字节写入 Blob
export function isMp3Buffer(buffer: Buffer): boolean {
  if (buffer.length >= 3 && buffer.toString('ascii', 0, 3) === 'ID3') return true
  return buffer.length >= 4 && buffer[0] === 0xff && (buffer[1]! & 0xe0) === 0xe0
}

export async function putSongBuffer(buffer: Buffer, key: string): Promise<string> {
  if (!buffer.length) throw createError({ statusCode: 502, statusMessage: '歌曲内容为空' })
  if (buffer.length > MAX_SONG_BYTES) {
    throw createError({ statusCode: 413, statusMessage: '歌曲超过 40MB 限制' })
  }
  if (!isMp3Buffer(buffer)) {
    console.warn('[avatar-blob] 拒绝写入损坏或未知格式的歌曲，文件头：', buffer.subarray(0, 16).toString('hex'))
    throw createError({ statusCode: 400, statusMessage: '歌曲音频数据已损坏或不是有效的 MP3，请重新生成' })
  }
  return writeBlobBuffer(key, buffer)
}
