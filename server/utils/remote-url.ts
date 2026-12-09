// 远程图片 URL 的 SSRF 防护：与 /api/image/proxy.get.ts 共用同一套规则
export function assertSafeRemoteUrl(raw: string): URL {
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'url 格式非法' })
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw createError({ statusCode: 400, statusMessage: '仅支持 http/https' })
  }

  const host = parsed.hostname.toLowerCase()
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '[::1]' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === '::1'
  ) {
    throw createError({ statusCode: 400, statusMessage: '禁止访问内网地址' })
  }

  return parsed
}
