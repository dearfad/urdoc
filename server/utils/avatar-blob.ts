import { randomUUID } from 'node:crypto'
import { getStore } from '@edgeone/pages-blob'
import type { H3Event } from 'h3'
import { assertSafeRemoteUrl } from './remote-url'

const STORE_NAME = 'urdoc-record-avatars'
export const AVATAR_BLOB_PREFIX = 'avatars/'
const BLOB_PATH = '/api/blob/'
const MAX_AVATAR_BYTES = 12 * 1024 * 1024
const EXT_BY_MEDIA_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
}

// 线上在 Makers Cloud Function 内自动鉴权；本地开发用项目凭证走外部访问模式
export function getAvatarStore() {
  const projectId = process.env.EDGEONE_PROJECT_ID
  const token = process.env.EDGEONE_API_TOKEN
  return projectId && token ? getStore({ name: STORE_NAME, projectId, token }) : getStore(STORE_NAME)
}

function hasBlobCredentials(): boolean {
  return (
    !!(process.env.EDGEONE_PROJECT_ID && process.env.EDGEONE_API_TOKEN) ||
    !!process.env.PAGES_BLOB_DEPLOY_CREDENTIAL
  )
}

export function avatarUrl(key: string): string {
  return `${BLOB_PATH}${key}`
}

export function avatarKeyFromUrl(url: string): string | null {
  const prefix = avatarUrl(AVATAR_BLOB_PREFIX)
  return url.startsWith(prefix) ? url.slice(prefix.length) : null
}

// 删除旧头像对象；失败只记录日志，不能影响保存主流程
export async function deleteAvatarByUrl(url: string | null | undefined): Promise<boolean> {
  if (!url) return false
  const key = avatarKeyFromUrl(url)
  if (!key || !/^avatars\/[\w-]+\.(png|jpe?g|webp|gif)$/.test(key)) return false
  try {
    await getAvatarStore().delete(key)
    return true
  } catch (error) {
    console.warn('[avatar-blob] 删除旧头像失败：', error)
    return false
  }
}

export function contentTypeFromKey(key: string): string {
  const subtype = key.split('.').pop()?.toLowerCase()
  if (subtype === 'jpg' || subtype === 'jpeg') return 'image/jpeg'
  if (subtype === 'webp') return 'image/webp'
  if (subtype === 'gif') return 'image/gif'
  return 'image/png'
}

// 已入库记录用 record-<id>，未保存记录用 tmp-<tempId>；两者都是可覆盖的确定性 key
function normalizedAvatarKey(avatarKey: unknown, ext: string): string {
  const raw = String(avatarKey ?? '').replace(/[^\w-]/g, '')
  const id = /^\d+$/.test(raw) ? Number(raw) : 0
  if (id > 0) return `${AVATAR_BLOB_PREFIX}record-${id}.${ext}`
  return `${AVATAR_BLOB_PREFIX}tmp-${raw || randomUUID()}.${ext}`
}

// 媒体类型变化时旧扩展名对象不再被引用，顺手删除，避免确定性 key 也留下残留
async function removeOtherExtensions(key: string): Promise<void> {
  const base = key.replace(/\.(png|jpe?g|webp|gif)$/, '')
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

export async function putAvatarBuffer(
  buffer: Buffer,
  mediaType: string,
  keyOverride?: string,
): Promise<string> {
  if (!buffer.length) throw createError({ statusCode: 502, statusMessage: '头像内容为空' })
  if (buffer.length > MAX_AVATAR_BYTES) {
    throw createError({ statusCode: 413, statusMessage: '头像超过 12MB 限制' })
  }
  const ext = EXT_BY_MEDIA_TYPE[mediaType.split(';')[0].trim().toLowerCase()] ?? 'png'
  const key = keyOverride ?? `${AVATAR_BLOB_PREFIX}${randomUUID()}.${ext}`
  const body = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
  await getAvatarStore().set(key, body, { cacheControl: 'public, max-age=31536000, immutable' })
  if (keyOverride) await removeOtherExtensions(keyOverride)
  return avatarUrl(key)
}

// 相对短链（如 /api/image/comfy/view?...）指向本站路由，仅本站自己解析；绝对地址走 SSRF 白名单
export async function fetchAvatarBuffer(
  event: H3Event,
  source: string,
): Promise<{ buffer: Buffer; mediaType: string }> {
  // 仅本站单斜杠短链走内部解析；//evil.com 这类协议相对地址必须走 SSRF 白名单
  const url =
    source.startsWith('/') && !source.startsWith('//')
      ? new URL(source, getRequestURL(event).origin).href
      : assertSafeRemoteUrl(source).href
  const res = await fetch(url, { redirect: 'follow' })
  if (!res.ok) {
    throw createError({ statusCode: 502, statusMessage: `头像下载失败（上游返回 ${res.status}）` })
  }
  return {
    buffer: Buffer.from(await res.arrayBuffer()),
    mediaType: res.headers.get('content-type') || 'image/png',
  }
}

type ImageResult = { images?: { base64: string; mediaType: string }[]; originalUrls: string[] }

// 生成阶段把图片字节转存到 Blob，并用可覆盖的持久 URL 替换 provider 返回的临时链接。
// Blob 不可用时保留原链接，避免本地开发或额度耗尽时生图整体失败。
export async function persistFaceImages(
  event: H3Event,
  result: ImageResult,
  avatarKey?: unknown,
): Promise<string[]> {
  const urls: string[] = []
  for (let i = 0; i < result.originalUrls.length; i++) {
    const original = result.originalUrls[i]
    let saved = original
    try {
      const image = result.images?.[i]
      let buffer: Buffer
      let mediaType: string
      if (image?.base64) {
        buffer = Buffer.from(image.base64, 'base64')
        mediaType = image.mediaType
      } else {
        const source = await fetchAvatarBuffer(event, original)
        buffer = source.buffer
        mediaType = source.mediaType
      }
      const ext = EXT_BY_MEDIA_TYPE[mediaType.split(';')[0].trim().toLowerCase()] ?? 'png'
      // 一次生成多张时按序号区分，仍然可覆盖
      const keyBase = result.originalUrls.length > 1 ? `${String(avatarKey ?? '')}-${i}` : avatarKey
      saved = await putAvatarBuffer(buffer, mediaType, normalizedAvatarKey(keyBase, ext))
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      // 配了凭证却失败说明配置有误，必须让用户看到；只有完全未配置时才降级保留原链接
      if (hasBlobCredentials()) {
        throw createError({ statusCode: 502, statusMessage: `头像转存 Blob 失败：${detail}` })
      }
      console.warn('[avatar-blob] 未配置 Blob 凭证，保留原链接：', error)
    }
    urls.push(saved)
  }
  return urls
}

// 新记录保存后拿到真实 id，把临时 key 搬运到正式 key；失败时保留原链接不阻断保存
export async function moveAvatarToRecord(url: string | null | undefined, recordId: number): Promise<string | null> {
  if (!url || !Number.isInteger(recordId) || recordId <= 0) return null
  const key = avatarKeyFromUrl(url)
  if (!key || !/^avatars\/tmp-[\w-]+\.(png|jpe?g|webp|gif)$/.test(key)) return null
  const ext = key.split('.').pop() ?? 'png'
  const targetKey = `${AVATAR_BLOB_PREFIX}record-${recordId}.${ext}`
  try {
    const store = getAvatarStore()
    const bytes = await store.get(key, { type: 'arrayBuffer' })
    if (!bytes) return null
    await store.set(targetKey, bytes, { cacheControl: 'public, max-age=31536000, immutable' })
    await removeOtherExtensions(targetKey)
    await store.delete(key)
    return avatarUrl(targetKey)
  } catch (error) {
    console.warn('[avatar-blob] 临时头像搬运失败：', error)
    return null
  }
}
