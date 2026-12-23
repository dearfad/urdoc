import { handle as xiaomi } from './providers/xiaomi'
import { handle as gitee } from './providers/gitee'
import { incrementUsage } from '../../utils/usage'

const handlers: Record<string, (body: any) => any> = {
  xiaomi,
  gitee,
}

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const provider = body?.model?.provider?.toLowerCase()
  if (!provider || !handlers[provider]) {
    throw createError({
      statusCode: 400,
      statusMessage: `不支持的 provider: ${provider}`,
    })
  }
  // 使用统计：派发时计数，waitUntil 不阻塞响应
  event.waitUntil(incrementUsage('feature:audio'))
  return handlers[provider](body)
})
