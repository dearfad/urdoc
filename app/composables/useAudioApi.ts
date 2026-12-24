import { DefaultChatTransport, type UIMessage } from 'ai'
import { Chat } from '@ai-sdk/vue'
import type { ComputedRef } from 'vue'
import { notifyError, normalizeErrorMessage } from '~/utils/error'
import { DEFAULT_AUDIO_T2M_TEMPLATE } from '~/utils/comfyTemplates'
import { safeParseJson } from '~/utils/json'
import { SongPlanSchema, type SongPlan } from '~/types/audio'

let _synthesizeStatus = ref<'idle' | 'loading' | 'error'>('idle')
let _audioUrl = ref<string | null>(null)
// 歌曲创作生成的纯 base64（不含 data: 前缀），供点击保存时随记录写入 Blob
let _songBase64 = ref<string | null>(null)
let _error = ref<string | null>(null)
let _abortController: AbortController | null = null
let _pollTimer: ReturnType<typeof setTimeout> | null = null
let _taskId: string | null = null

let chat: Chat<UIMessage> | null = null
let _chatStatus: ComputedRef<string>

export function useAudioApi() {
  if (!chat) {
    chat = new Chat({
      transport: new DefaultChatTransport({ api: '/api/chat' }),
      onError: (error) => notifyError(error, '生成失败'),
    })
    _chatStatus = computed(() => chat!.status)
  }

  async function synthesize(text: string, model: any): Promise<{ url: string; base64?: string; mediaType?: string }> {
    if (_synthesizeStatus.value === 'loading') return null as any
    _synthesizeStatus.value = 'loading'
    _audioUrl.value = null
    _error.value = null

    _abortController = new AbortController()

    const modelStore = useModelStore()
    const isComfyUI =
      model?.provider === 'Custom' && String(model?.name ?? '').trim().toLowerCase() === 'comfyui'
    // 与图像/视频侧一致：模型名称为 ComfyUI 时携带本地文本转歌曲模板 ID，其余模型传空值
    const template = isComfyUI
      ? (modelStore.customModels.audio.t2mTemplate ?? DEFAULT_AUDIO_T2M_TEMPLATE)
      : ''

    try {
      const data: any = await $fetch('/api/audio', {
        method: 'POST',
        signal: _abortController.signal,
        body: { model, text, template },
      })

      if (data.base64) {
        const url = `data:${data.mediaType};base64,${data.base64}`
        _audioUrl.value = url
        return { url, base64: data.base64, mediaType: data.mediaType }
      }

      if (data.taskId) {
        _taskId = data.taskId
        const url = await pollAudio(data.taskId, model)
        _audioUrl.value = url
        return { url }
      }

      throw new Error('不支持的响应格式')
    } catch (err: any) {
      if (err.name === 'AbortError') return null as any
      _error.value = normalizeErrorMessage(err)
      notifyError(err, '语音合成失败')
      _synthesizeStatus.value = 'error'
      throw err
    } finally {
      if (_synthesizeStatus.value === 'loading') {
        _synthesizeStatus.value = 'idle'
      }
    }
  }

  // 单次对话调用生成歌曲风格 caption 与歌词 lyrics，严格按 SongPlanSchema 校验
  async function generateSongPlan(brief: string): Promise<SongPlan> {
    _abortController = new AbortController()
    const modelStore = useModelStore()
    const chatModel = modelStore.activeModels.chat
    // 仅取当前语言对应的歌曲策划模板（song-plan.md / song-plan.en.md）：
    // 不追加通用的「JSON 键名与值随记录语言」约束，以免覆盖 caption/lyrics 固定键名
    const instructions = await usePromptStore().getTemplate('audio', 'song-plan')
    const { result } = (await $fetch('/api/chat', {
      method: 'POST',
      signal: _abortController.signal,
      body: {
        messages: [{ role: 'user', content: `<input>\n${brief.trim()}\n</input>` }],
        instructions,
        model: chatModel,
        stream: false,
        template: getChatTemplate(chatModel),
      },
    })) as { result: string }

    let raw: any = null
    const cleaned = String(result ?? '').trim().replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '')
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start !== -1 && end > start) {
      try {
        raw = JSON.parse(cleaned.slice(start, end + 1))
      } catch {
        raw = safeParseJson(cleaned.slice(start))
      }
    }
    const parsed = SongPlanSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error('对话模型未返回有效的 caption 与 lyrics，请重试或调整歌曲描述')
    }
    return parsed.data
  }

  // 依据病历与故事生成患者初次见到医生时的开场陈述（纯文本，供 TTS 直接合成）
  async function generateOpeningStatement(brief: string): Promise<string> {
    _abortController = new AbortController()
    const modelStore = useModelStore()
    const chatModel = modelStore.activeModels.chat
    // 与歌曲策划模板一致：只取当前语言对应的开场陈述模板，不追加通用 JSON 键名语言约束
    const instructions = await usePromptStore().getTemplate('audio', 'opening-statement')
    const { result } = (await $fetch('/api/chat', {
      method: 'POST',
      signal: _abortController.signal,
      body: {
        messages: [{ role: 'user', content: `<input>\n${brief.trim()}\n</input>` }],
        instructions,
        model: chatModel,
        stream: false,
        template: getChatTemplate(chatModel),
      },
    })) as { result: string }

    const statement = String(result ?? '')
      .trim()
      .replace(/^```(?:text|markdown)?\s*\n?/i, '')
      .replace(/\n?```\s*$/, '')
      .replace(/^["'「『]|["'」』]$/g, '')
      .trim()
    // 与 opening-statement 模板一致：按正常语速不超过 3 分钟（中文 ≤700 字 / 英文 ≤450 词）
    const maxLength = resolveRecordLanguage() === 'en-US' ? 2800 : 700
    if (!statement || statement.length > maxLength) {
      throw new Error('对话模型未返回有效的开场陈述或超出 3 分钟朗读时长，请重试')
    }
    return statement
  }

  // 把对话模型产出的 caption / lyrics 直接送入本机 ComfyUI 歌曲工作流
  async function createSong(options: {
    model: Model
    caption: string
    lyrics: string
  }): Promise<{ url: string; base64?: string; mediaType?: string }> {
    if (_synthesizeStatus.value === 'loading') return null as any
    _synthesizeStatus.value = 'loading'
    _audioUrl.value = null
    _songBase64.value = null
    _error.value = null
    _abortController = new AbortController()

    const modelStore = useModelStore()
    const { model, caption, lyrics } = options
    const isComfyUI =
      model?.provider === 'Custom' && String(model?.name ?? '').trim().toLowerCase() === 'comfyui'
    const template = isComfyUI
      ? (modelStore.customModels.audio.t2mTemplate ?? DEFAULT_AUDIO_T2M_TEMPLATE)
      : ''

    try {
      const data: any = await $fetch('/api/audio', {
        method: 'POST',
        signal: _abortController.signal,
        body: { model, text: caption, caption, lyrics, template },
      })
      if (!data.base64) throw new Error('不支持的响应格式')
      const url = `data:${data.mediaType};base64,${data.base64}`
      _audioUrl.value = url
      _songBase64.value = data.base64
      return { url, base64: data.base64, mediaType: data.mediaType }
    } catch (err: any) {
      if (err.name === 'AbortError') return null as any
      _error.value = normalizeErrorMessage(err)
      notifyError(err, '歌曲创作失败')
      _synthesizeStatus.value = 'error'
      throw err
    } finally {
      if (_synthesizeStatus.value === 'loading') {
        _synthesizeStatus.value = 'idle'
      }
    }
  }

  async function pollAudio(taskId: string, model: any): Promise<string> {
    const timeout = 60000
    const start = Date.now()

    while (true) {
      if (Date.now() - start > timeout) {
        throw new Error('语音合成超时')
      }

      const res: any = await $fetch('/api/audio', {
        method: 'POST',
        signal: _abortController!.signal,
        body: { task: 'query', taskId, model },
      })

      if (res.status === 'success') {
        return res.file_url
      }
      if (res.status === 'failure') {
        throw new Error('语音合成任务失败')
      }

      await new Promise((resolve) => {
        _pollTimer = setTimeout(resolve, 3000)
      })
    }
  }

  function sendGenerate(text: string, options: { type: string; task: string; [key: string]: any }) {
    if (chat!.status === 'error') chat!.clearError()
    chat!.stop()
    chat!.sendMessage({ text }, { body: { ...options, template: getChatTemplate(options.model) } })
  }

  function stopGenerate() { chat?.stop() }
  function clearGenerateError() { if (chat?.status === 'error') chat?.clearError() }

  function stop() {
    if (_pollTimer) {
      clearTimeout(_pollTimer)
      _pollTimer = null
    }
    if (_abortController) {
      _abortController.abort()
      _abortController = null
    }
    _taskId = null
    _songBase64.value = null
    if (_synthesizeStatus.value === 'loading') {
      _synthesizeStatus.value = 'idle'
    }
  }

  function reset() {
    stop()
    _audioUrl.value = null
    _songBase64.value = null
    _error.value = null
    _synthesizeStatus.value = 'idle'
  }

  return {
    synthesizeStatus: _synthesizeStatus,
    audioUrl: _audioUrl,
    songBase64: _songBase64,
    error: _error,
    chatStatus: _chatStatus,
    synthesize,
    generateSongPlan,
    generateOpeningStatement,
    createSong,
    sendGenerate,
    stopGenerate,
    clearGenerateError,
    stop,
    reset,
  }
}
