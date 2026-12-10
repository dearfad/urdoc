// 图片工具（仅客户端）：服务端统一返回 base64，这里转成浏览器可直接显示的 Blob URL。
// 使用原始二进制而非 base64 字符串，省内存、可直接放进 <img>，且不受 localStorage 配额限制。

export function base64ToObjectUrl(base64: string, mediaType: string): string {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes], { type: mediaType }))
}

// 把 Blob 转成不含 data: 前缀的纯 base64，供 JSON 接口安全传输二进制。
// 上传二进制不要用 multipart：部分运行时会按 UTF-8 文本解析文件字节，导致图片不可逆转码。
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result)
      resolve(result.includes(',') ? result.slice(result.indexOf(',') + 1) : result)
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

// 后端解析参考图只认 data URL / 远程链接，blob: URL 需先在客户端转一次
export async function blobUrlToDataUrl(url: string): Promise<string> {
  if (!url.startsWith('blob:')) return url
  const blob = await fetch(url).then((res) => res.blob())
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function revokeObjectUrl(url: string): void {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url)
}
