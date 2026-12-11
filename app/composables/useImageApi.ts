import { notifyError, normalizeErrorMessage } from '~/utils/error'
import { base64ToObjectUrl, blobUrlToDataUrl } from '~/utils/image'

let _status = ref<'idle' | 'streaming' | 'error'>('idle')
let _error = ref<string | null>(null)
let _abortController: AbortController | null = null

// 生成图片统一为 1:1；若想进一步压缩 Blob 体积，可改成 '768x768'
const DEFAULT_IMAGE_SIZE = '1024x1024'

export function useImageApi() {
  const modelStore = useModelStore()

  async function generate(
    prompt: string,
    options: {
      task?: string
      model: Model
      imageSize?: string
      n?: number
      image?: string
    },
  ): Promise<{ images: { url: string }[] } | null> {
    stop()
    _status.value = 'streaming'
    _error.value = null

    _abortController = new AbortController()

    const isComfyUI =
      options.model?.provider === 'Custom' &&
      String(options.model?.name ?? '').trim().toLowerCase() === 'comfyui'
    // 故事插图走图像编辑模板，其余任务走文生图模板；非本地 ComfyUI 模型传空值
    const template = isComfyUI
      ? options.task === 'illustration'
        ? (modelStore.customModels.image.editTemplate ?? 'qwen-image-2.1-turbo-edit')
        : (modelStore.customModels.image.t2iTemplate ?? 'z-image-turbo')
      : ''

    try {
      // 参考图在内存里是 blob: URL，后端只认 data URL 或远程链接，先转一次
      const image = options.image ? await blobUrlToDataUrl(options.image) : undefined
      const result: any = await $fetch('/api/image', {
        method: 'POST',
        signal: _abortController.signal,
        body: {
          prompt,
          model: options.model,
          n: options.n,
          size: options.imageSize ?? DEFAULT_IMAGE_SIZE,
          image,
          task: options.task,
          template,
        },
      })

      const images = (result.images || []).map((img: any) => ({
        url: base64ToObjectUrl(img.base64, img.mediaType),
      }))

      _status.value = 'idle'

      return { images }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        _status.value = 'idle'
        return null
      }
      _error.value = normalizeErrorMessage(err)
      notifyError(err, '图片生成失败')
      _status.value = 'error'
      return null
    }
  }

  function stop() {
    if (_abortController) {
      _abortController.abort()
      _abortController = null
    }
    if (_status.value === 'streaming') {
      _status.value = 'idle'
    }
  }

  function reset() {
    stop()
    _error.value = null
    _status.value = 'idle'
  }

  return {
    status: _status,
    error: _error,
    generate,
    stop,
    reset,
  }
}
