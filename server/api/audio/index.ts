import { handle as xiaomi } from './providers/xiaomi'
import { handle as gitee } from './providers/gitee'
import { handle as comfyui } from './providers/comfyui'
import { incrementUsage } from '../../utils/usage'

const handlers: Record<string, (body: any) => any> = {
  xiaomi,
  gitee,
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const provider = body?.model?.provider?.toLowerCase()
  // 音频场景的 Custom 模型需命名为 ComfyUI 才走本机 ComfyUI 文本转歌曲工作流
  const isComfyUI = provider === 'custom' && String(body?.model?.name ?? '').trim().toLowerCase() === 'comfyui'
  const handler = isComfyUI ? comfyui : provider ? handlers[provider] : undefined
  if (!handler) {
    throw createError({
      statusCode: 400,
      statusMessage: `不支持的 provider: ${provider}`,
    })
  }
  // 使用统计：派发时计数，waitUntil 不阻塞响应
  event.waitUntil(incrementUsage('feature:audio'))
  return handler(body)
})
