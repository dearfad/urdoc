import { randomUUID } from 'node:crypto'
import { getStore } from '@edgeone/pages-blob'
import type { H3Event } from 'h3'
import { assertSafeRemoteUrl } from './remote-url'

const STORE_NAME = 'records'
const LEGACY_STORE_NAME = 'urdoc-record-avatars'
const LEGACY_BLOB_PREFIX = 'avatars/'
const BLOB_PATH = '/api/blob/'
// 确定性 key 会被覆盖，不能使用 immutable 长缓存，否则重新生成后仍读旧头像
export const BLOB_CACHE_CONTROL = 'public, max-age=3600'
const MAX_AVATAR_BYTES = 12 * 1024 * 1024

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
// 一级目录是记录 id 或未保存记录的临时 id，二级是固定语义文件名
const BLOB_KEY_RE = new RegExp(`^(?:\\d+|tmp-[\\w-]+)/(?:avatar(?:-\\d+)?|illustration|video|audio)\\.${MEDIA_EXTS}$`, 'i')
const LEGACY_KEY_RE = new RegExp(`^${LEGACY_BLOB_PREFIX}[\\w-]+\\.${IMAGE_EXTS}$`, 'i')

function createStore(name: string) {
  const projectId = process.env.EDGEONE_PROJECT_ID
  const token = process.env.EDGEONE_API_TOKEN
  return projectId && token ? getStore({ name, projectId, token }) : getStore(name)
}

// 线上在 Makers Cloud Function 内自动鉴权；本地开发用项目凭证走外部访问模式
export function getAvatarStore() {
  return createStore(STORE_NAME)
}

// 历史 store 只读兼容：数据可能已随 store 改迁到 records，也可能仍在旧 store
export function getLegacyAvatarStore() {
  return createStore(LEGACY_STORE_NAME)
}

// 是否允许转存失败时退回 provider 原始链接。默认关闭：记录只允许保存 /api/blob 链接，
// 否则外部临时链接过期后，另一台电脑读取记录必然看不到头像。仅本地无凭证开发时显式开启。
function canFallbackToOriginalUrl(): boolean {
  return process.env.BLOB_ALLOW_FALLBACK === 'true' || process.env.BLOB_ALLOW_FALLBACK === '1'
}

export function avatarUrl(key: string): string {
  return `${BLOB_PATH}${key}`
}

export function isValidBlobKey(key: string): boolean {
  return BLOB_KEY_RE.test(key)
}

export function isLegacyAvatarKey(key: string): boolean {
  return LEGACY_KEY_RE.test(key)
}

export function isImageBlobKey(key: string): boolean {
  return new RegExp(`\\.${IMAGE_EXTS}$`, 'i').test(key)
}

export function avatarKeyFromUrl(url: string): string | null {
  if (!url.startsWith(BLOB_PATH)) return null
  const key = url.slice(BLOB_PATH.length).split(/[?#]/)[0]
  return isValidBlobKey(key) || isLegacyAvatarKey(key) ? key : null
}

// 记录中的头像链接必须是合法的 /api/blob 地址，避免把 provider 临时外链写进数据库
export function isBlobAvatarUrl(url: unknown): url is string {
  return typeof url === 'string' && !!avatarKeyFromUrl(url)
}

// 临时目录的 key 必须在保存记录时转成 <记录 id>/ 目录，否则 cleanup 会把它当垃圾回收
export function isTemporaryBlobKey(key: string): boolean {
  return /^tmp-[\w-]+\//.test(key)
}

// 递归收集 data 中所有 /api/blob/ 链接，新增媒体字段时无需再改清理逻辑
export function collectReferencedBlobKeys(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === 'string') {
    const key = avatarKeyFromUrl(value)
    if (key) out.add(key)
  } else if (Array.isArray(value)) {
    for (const item of value) collectReferencedBlobKeys(item, out)
  } else if (value && typeof value === 'object') {
    for (const item of Object.values(value)) collectReferencedBlobKeys(item, out)
  }
  return out
}

// 历史 avatars/ key 先在新 store 找（store 改名场景），再回退旧 store（新 store 场景）
export async function readBlobBytes(key: string): Promise<ArrayBuffer | null> {
  if (isLegacyAvatarKey(key)) {
    try {
      const bytes = await getAvatarStore().get(key, { type: 'arrayBuffer' })
      if (bytes) return bytes
    } catch {
      // 新 store 里没有历史对象，回退旧 store
    }
    return getLegacyAvatarStore().get(key, { type: 'arrayBuffer' })
  }
  return getAvatarStore().get(key, { type: 'arrayBuffer' })
}

async function deleteBlobObject(key: string): Promise<boolean> {
  const stores = isLegacyAvatarKey(key) ? [getAvatarStore(), getLegacyAvatarStore()] : [getAvatarStore()]
  let deleted = false
  for (const store of stores) {
    try {
      await store.delete(key)
      deleted = true
    } catch (error) {
      console.warn('[avatar-blob] 删除对象失败：', key, error)
    }
  }
  return deleted
}

// 删除旧头像对象；失败只记录日志，不能影响保存主流程
export async function deleteAvatarByUrl(url: string | null | undefined): Promise<boolean> {
  if (!url) return false
  const key = avatarKeyFromUrl(url)
  if (!key) return false
  return deleteBlobObject(key)
}

export function contentTypeFromKey(key: string): string {
  const subtype = key.split('.').pop()?.toLowerCase() ?? ''
  return CONTENT_TYPE_BY_EXT[subtype] ?? 'application/octet-stream'
}

// 已入库记录用 <id>，未保存记录用 tmp-<tempId>；两者都是可覆盖的确定性 key
function normalizedAvatarKey(avatarKey: unknown, ext: string, index: number, count: number): string {
  const raw = String(avatarKey ?? '').replace(/[^\w-]/g, '')
  const id = /^\d+$/.test(raw) ? Number(raw) : 0
  const dir = id > 0 ? String(id) : `tmp-${raw || randomUUID()}`
  const file = count > 1 ? `avatar-${index}.${ext}` : `avatar.${ext}`
  return `${dir}/${file}`
}

// 媒体类型变化时旧扩展名对象不再被引用，顺手删除，避免确定性 key 也留下残留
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
  const key = keyOverride ?? `tmp-${randomUUID()}/avatar.${ext}`
  const body = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer
  await getAvatarStore().set(key, body, { cacheControl: BLOB_CACHE_CONTROL })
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
// 转存失败默认必须报错：若把 agnes 直链写进记录，链接过期或被防盗链拦截后跨设备必然不显示。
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
      saved = await putAvatarBuffer(buffer, mediaType, normalizedAvatarKey(avatarKey, ext, i, result.originalUrls.length))
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      if (!canFallbackToOriginalUrl()) {
        throw createError({
          statusCode: 502,
          statusMessage: `头像转存 Blob 失败（命名空间 ${STORE_NAME}）：${detail}`,
        })
      }
      console.warn('[avatar-blob] 已按 BLOB_ALLOW_FALLBACK 配置保留 provider 原链接：', error)
    }
    urls.push(saved)
  }
  return urls
}

// 新记录拿到真实 id 后，把临时头像搬到正式 key，同目录其它资产尽力一起搬移；失败时保留原链接不阻断保存
export async function moveAvatarToRecord(url: string | null | undefined, recordId: number): Promise<string | null> {
  if (!url || !Number.isInteger(recordId) || recordId <= 0) return null
  const key = avatarKeyFromUrl(url)
  if (!key) return null
  try {
    // 历史 avatars/tmp-xxx.ext 只有头像一个对象，直接转成 <id>/avatar.ext
    if (isLegacyAvatarKey(key)) {
      const ext = key.split('.').pop() ?? 'png'
      const bytes = await readBlobBytes(key)
      if (!bytes) return null
      const targetKey = `${recordId}/avatar.${ext}`
      await getAvatarStore().set(targetKey, bytes, { cacheControl: BLOB_CACHE_CONTROL })
      await removeOtherExtensions(targetKey)
      await deleteBlobObject(key)
      return avatarUrl(targetKey)
    }

    const [dir, name] = key.split('/')
    if (!/^tmp-[\w-]+$/.test(dir) || !name) return null
    const store = getAvatarStore()
    // 主头像按完整 key 直接读取：list 默认最终一致性，刚写入的对象可能列举不到，
    // 不能让整目录列举结果决定头像链接能否转正
    const bytes = await store.get(key, { type: 'arrayBuffer', consistency: 'strong' })
    if (!bytes) {
      console.warn('[avatar-blob] 临时头像尚未写入 Blob：', key)
      return null
    }
    const targetKey = `${recordId}/${name}`
    await store.set(targetKey, bytes, { cacheControl: BLOB_CACHE_CONTROL })
    await removeOtherExtensions(targetKey)
    await store.delete(key)

    // 同目录其它资产尽力搬移，失败不影响头像链接保存
    try {
      const listed = await store.list({ prefix: `${dir}/`, paginate: true, consistency: 'strong' })
      for (const blob of listed.blobs) {
        const fileName = blob.key.slice(dir.length + 1)
        if (!fileName || !isValidBlobKey(`${dir}/${fileName}`)) continue
        const extra = await store.get(blob.key, { type: 'arrayBuffer' })
        if (!extra) continue
        await store.set(`${recordId}/${fileName}`, extra, { cacheControl: BLOB_CACHE_CONTROL })
        await store.delete(blob.key)
      }
    } catch (error) {
      console.warn('[avatar-blob] 同目录资源搬运跳过：', dir, error)
    }

    return avatarUrl(targetKey)
  } catch (error) {
    console.warn('[avatar-blob] 临时资源搬运失败：', error)
    return null
  }
}
