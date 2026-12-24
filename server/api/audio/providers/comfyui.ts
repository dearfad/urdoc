import {
  comfyFetch,
  formatExecutionError,
  normalizeComfyBase,
  submitPrompt,
} from '../../image/providers/comfyui'
import { resolveAudioTemplate } from './templates'

// 本机 ComfyUI 文本转歌曲 provider：复用图像侧的 ComfyUI HTTP 工具（本机地址校验、/prompt 提交），
// 但由本模块负责音频工作流参数注入、/history 轮询与音频字节回收，返回 /api/audio 的 base64 契约。

const POLL_INTERVAL_MS = 1000
const POLL_TIMEOUT_MS = 10 * 60 * 1000
const LYRICS_MARKER = /\[(?:intro|verse|chorus|bridge|outro|pre-chorus|final chorus)\]/i

const AUDIO_MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  flac: 'audio/flac',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
}

interface AudioComfyBody {
  model: { provider?: string; name?: string; apiKey?: string; baseURL?: string }
  text?: string
  prompt?: string
  // 歌曲创作流程由对话模型一次性生成的风格描述与歌词
  caption?: string
  lyrics?: string
  template?: string
  seed?: number
}

interface ComfyAudio {
  filename: string
  subfolder: string
  type: string
}

function mediaTypeOf(filename: string, header?: string | null): string {
  if (header?.startsWith('audio/')) return header
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  return AUDIO_MIME[ext] ?? 'audio/mpeg'
}

// 歌曲创作流程直接写入对话模型产出的 caption 与 lyrics；
// 兼容仅传 text 的调用：默认作为曲风/主题描述并清空模板示例歌词，
// 若自带 [Verse] 等标签则写入 lyrics 并保留模板曲风描述。
function applyAudioParams(
  workflow: Record<string, any>,
  options: { caption?: string; lyrics?: string; text: string; seed: number },
): void {
  const { caption, lyrics, text, seed } = options
  const hasPlan = typeof caption === 'string' && caption.trim().length > 0
  const resolvedCaption = hasPlan ? caption!.trim() : text
  const resolvedLyrics = hasPlan ? String(lyrics ?? '') : null
  const lyricsMode = resolvedLyrics === null && LYRICS_MARKER.test(resolvedCaption)
  let injected = 0

  for (const node of Object.values(workflow) as any[]) {
    const inputs = node?.inputs
    if (!inputs || typeof inputs !== 'object') continue
    const classType = String(node.class_type ?? '')
    const title = String(node?._meta?.title ?? '')
    const isPrimitive = classType === 'PrimitiveStringMultiline'

    const descriptionKey = typeof inputs.caption === 'string'
      ? 'caption'
      : typeof inputs.style === 'string'
        ? 'style'
        : isPrimitive && /caption|style/i.test(title) && typeof inputs.value === 'string'
          ? 'value'
          : null
    const lyricsKey = typeof inputs.lyrics === 'string'
      ? 'lyrics'
      : isPrimitive && /lyrics/i.test(title) && typeof inputs.value === 'string'
        ? 'value'
        : null

    if (descriptionKey && !lyricsMode) {
      inputs[descriptionKey] = resolvedCaption
      injected++
    }
    if (lyricsKey) {
      inputs[lyricsKey] = resolvedLyrics ?? (lyricsMode ? resolvedCaption : '')
      if (lyricsMode) injected++
    }

    for (const [key, value] of Object.entries(inputs) as [string, any][]) {
      const isSeedKey = key === 'seed' || key === 'noise_seed' || key.endsWith('.seed')
      if (isSeedKey && typeof value === 'number') inputs[key] = seed
    }
  }

  if (!injected) {
    throw createError({
      statusCode: 400,
      statusMessage: '工作流中未找到可写入的 caption / style / lyrics 节点，请检查模板',
    })
  }
}

function collectAudios(outputs: any, workflow: Record<string, any>): ComfyAudio[] {
  const audios: ComfyAudio[] = []
  const seen = new Set<string>()
  for (const [nodeId, node] of Object.entries(outputs ?? {}) as [string, any][]) {
    // 只收集保存节点的输出，避免 PreviewAny 等 UI 节点被误收
    if (!String(workflow[nodeId]?.class_type ?? '').startsWith('SaveAudio')) continue
    for (const item of (node?.audio ?? []) as any[]) {
      const filename = String(item?.filename ?? '')
      if (!filename) continue
      const subfolder = String(item?.subfolder ?? '')
      const type = String(item?.type ?? 'output')
      const id = `${type}/${subfolder}/${filename}`
      if (seen.has(id)) continue
      seen.add(id)
      audios.push({ filename, subfolder, type })
    }
  }
  return audios
}

async function waitForAudio(
  base: string,
  promptId: string,
  workflow: Record<string, any>,
): Promise<ComfyAudio> {
  const deadline = Date.now() + POLL_TIMEOUT_MS
  while (Date.now() < deadline) {
    const res = await comfyFetch(base, `/history/${encodeURIComponent(promptId)}`)
    const history: any = await res.json()
    const item = history?.[promptId]
    if (item?.status?.status_str === 'error') {
      throw createError({ statusCode: 502, statusMessage: formatExecutionError(item) })
    }
    const audios = collectAudios(item?.outputs, workflow)
    if (audios.length) return audios[0]!
    if (item?.status?.completed) {
      throw createError({
        statusCode: 502,
        statusMessage: 'ComfyUI 已完成执行但未返回音频，请检查工作流的 SaveAudio 输出节点',
      })
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS))
  }
  throw createError({ statusCode: 504, statusMessage: 'ComfyUI 歌曲生成超时（10 分钟），请检查队列与显存状态' })
}

async function downloadAudioBytes(
  base: string,
  audio: ComfyAudio,
): Promise<{ base64: string; mediaType: string }> {
  const params = new URLSearchParams({
    filename: audio.filename,
    subfolder: audio.subfolder,
    type: audio.type,
  })
  const res = await comfyFetch(base, `/view?${params.toString()}`)
  const header = res.headers.get('content-type')
  return {
    base64: Buffer.from(await res.arrayBuffer()).toString('base64'),
    mediaType: mediaTypeOf(audio.filename, header),
  }
}

export async function handle(body: AudioComfyBody) {
  const caption = String(body.caption ?? '').trim()
  const text = String(body.text ?? body.prompt ?? '').trim()
  if (!caption && !text) {
    throw createError({ statusCode: 400, statusMessage: 'text（歌曲描述或歌词）不能为空' })
  }

  const base = normalizeComfyBase(String(body.model?.baseURL ?? ''))
  const workflow = resolveAudioTemplate(body.template)
  const seed = Number.isFinite(body.seed)
    ? Math.floor(Number(body.seed))
    : Math.floor(Math.random() * 2 ** 31)
  applyAudioParams(workflow, { caption, lyrics: body.lyrics, text, seed })

  const promptId = await submitPrompt(base, workflow)
  const audio = await waitForAudio(base, promptId, workflow)
  return downloadAudioBytes(base, audio)
}
