import { normalizeErrorMessage } from '~/utils/error'
import type { SongPlan, SongStatus } from '~/types/audio'

const VERSION = '2026-12-24b'

export type AudioCacheEntry = {
  url: string
  base64?: string
  mediaType?: string
}

export const useAudioStore = defineStore('audio', () => {
  const version = ref(VERSION)
  syncStoreVersion(VERSION, 'pinia:audio')

  const audioApi = useAudioApi()

  const cache = ref<Record<string, AudioCacheEntry>>({})
  // 读取历史记录后指向 /api/blob/records/<id>/song.mp3，供歌曲创作页播放已保存的歌曲
  const savedSongUrl = ref<string | null>(null)

  // 歌曲创作状态与计时收敛在 store：切换页面导致组件卸载后，请求与计时仍继续，返回即可恢复显示
  const songStatus = ref<SongStatus>('idle')
  const songBusy = computed(() => songStatus.value === 'planning' || songStatus.value === 'generating')
  const songPlan = ref<SongPlan | null>(null)
  const songUrl = ref<string | null>(null)
  const songDurationMs = ref<number | null>(null)
  const songGeneratingMs = ref(0)
  // 对话策划阶段失败时 useAudioApi 不会弹提示，交给页面在返回后展示
  const songError = ref<string | null>(null)
  const playableSongUrl = computed(() => songUrl.value ?? savedSongUrl.value)

  let songStartedAt = 0
  let songTimer: ReturnType<typeof setInterval> | null = null

  function stopSongTimer() {
    if (songTimer) {
      clearInterval(songTimer)
      songTimer = null
    }
  }

  function startSongTimer(): number {
    stopSongTimer()
    songStartedAt = Date.now()
    songGeneratingMs.value = 0
    songTimer = setInterval(() => {
      songGeneratingMs.value = Date.now() - songStartedAt
    }, 250)
    return songStartedAt
  }

  // 语音合成与歌曲创作共用 synthesizeStatus，流程条的「生成中」以此为准
  const status = computed(() => audioApi.synthesizeStatus.value)
  const audioUrl = computed(() => audioApi.audioUrl.value)
  const songBase64 = computed(() => audioApi.songBase64.value)
  const synthesizeStatus = status

  function setSavedSongUrl(url: string | null) {
    savedSongUrl.value = url
  }

  function clearSongError() {
    songError.value = null
  }

  function isLocalComfyUI(): boolean {
    const model = useModelStore().activeModels.audio
    return model?.provider === 'Custom' && String(model?.name ?? '').trim().toLowerCase() === 'comfyui'
  }

  async function generateSong(brief: string) {
    if (songBusy.value || !brief || !isLocalComfyUI()) return
    audioApi.stop()
    stopSongTimer()
    songPlan.value = null
    songUrl.value = null
    songDurationMs.value = null
    songGeneratingMs.value = 0
    songError.value = null
    savedSongUrl.value = null
    songStatus.value = 'planning'
    try {
      // 一次对话调用同时得到 caption 与 lyrics
      const plan = await audioApi.generateSongPlan(brief)
      songPlan.value = plan
      songStatus.value = 'generating'
      const startedAt = startSongTimer()
      const result = await audioApi.createSong({
        model: useModelStore().activeModels.audio as Model,
        caption: plan.caption,
        lyrics: plan.lyrics,
      })
      const elapsed = Date.now() - startedAt
      stopSongTimer()
      if (!result) {
        songStatus.value = 'idle'
        return
      }
      songDurationMs.value = elapsed
      songUrl.value = result.url
      songStatus.value = 'idle'
    } catch (err: any) {
      stopSongTimer()
      songDurationMs.value = null
      songGeneratingMs.value = 0
      if (err?.name === 'AbortError') {
        songStatus.value = 'idle'
        return
      }
      songStatus.value = 'error'
      // 歌曲模型调用失败已由 useAudioApi 提示，这里仅记录对话策划阶段失败
      if (!songPlan.value) {
        songError.value = normalizeErrorMessage(err)
      }
    }
  }

  async function regenerateSong() {
    if (songBusy.value || !songPlan.value || !isLocalComfyUI()) return
    stopSongTimer()
    songUrl.value = null
    songDurationMs.value = null
    songGeneratingMs.value = 0
    songError.value = null
    savedSongUrl.value = null
    songStatus.value = 'generating'
    try {
      const startedAt = startSongTimer()
      const result = await audioApi.createSong({
        model: useModelStore().activeModels.audio as Model,
        caption: songPlan.value.caption,
        lyrics: songPlan.value.lyrics,
      })
      const elapsed = Date.now() - startedAt
      stopSongTimer()
      if (!result) {
        songStatus.value = 'idle'
        return
      }
      songDurationMs.value = elapsed
      songUrl.value = result.url
      songStatus.value = 'idle'
    } catch (err: any) {
      stopSongTimer()
      songDurationMs.value = null
      songGeneratingMs.value = 0
      if (err?.name === 'AbortError') {
        songStatus.value = 'idle'
        return
      }
      songStatus.value = 'error'
    }
  }

  function stopSong() {
    audioApi.stop()
    stopSongTimer()
    songStatus.value = 'idle'
    songGeneratingMs.value = 0
    songDurationMs.value = null
    songError.value = null
  }

  function reset() {
    stopSong()
    cache.value = {}
    savedSongUrl.value = null
    songPlan.value = null
    songUrl.value = null
    audioApi.reset()
  }

  async function synthesize(text: string): Promise<AudioCacheEntry> {
    if (cache.value[text]) {
      return cache.value[text]
    }
    const model = useModelStore().activeModels.audio
    const result = await audioApi.synthesize(text, model)
    cache.value[text] = result
    return result
  }

  function clearCache() {
    cache.value = {}
  }

  function removeFromCache(text: string) {
    delete cache.value[text]
  }

  return {
    version,
    cache,
    audioUrl,
    songBase64,
    savedSongUrl,
    songStatus,
    songBusy,
    songPlan,
    songUrl,
    songDurationMs,
    songGeneratingMs,
    songError,
    playableSongUrl,
    setSavedSongUrl,
    clearSongError,
    isLocalComfyUI,
    generateSong,
    regenerateSong,
    stopSong,
    synthesizeStatus,
    reset,
    synthesize,
    clearCache,
    removeFromCache,
    status,
  }
},
{
  // 歌曲创作运行时状态与 data URL 不持久化，避免刷新后残留假生成中或撑爆本地存储
  unstorage: {
    omit: ['songStatus', 'songPlan', 'songUrl', 'songDurationMs', 'songGeneratingMs', 'songError'],
  },
})

// // Voice Model
// async function getVoice(messages) {
//   const response = await $fetch(
//     `https://textreadtts.com/tts/convert?accessKey=FREE&language=chinese&speaker=speaker${stateStore.voiceId}&text=${messages}`
//   )
//   return response.audio
// }

// export const useProviderGitee = () => {
//   const FREE_API_KEY_NAME = ''
//   const USER_API_KEY_NAME = 'USER_GITEE_API_KEY'
//   const API_BASE = 'https://ai.gitee.com/v1'
//   const CHAT_COMPLETIONS = '/chat/completions'
//   const AUDIO_SPEECH = '/audio/speech'
//   const ASYNC_AUDIO_SPEECH = '/async/audio/speech'
//   const ASYNC_AUDIO_SPEECH_MODELS = [
//     'MOSS-TTSD-v0.5',
//     'VibeVoice-Large',
//     'IndexTTS-2',
//     'Spark-TTS-0.5B',
//     'AudioFly',
//   ]

//   const stateStore = useStateStore()
//   const modelStore = useModelStore()
//   const apiKeyStore = useApiKeyStore()

//   async function getResponse(modelType, modelUsage, messages) {
//     if (modelType === 'chat') return await getChatResponse(modelUsage, messages)
//     if (modelType === 'audio') return await getAudioResponse(modelUsage, messages)

//     stateStore.appInfos.push('Model Type NOT Supported')
//     return
//   }

//   async function getStreamContent(modelUsage, response) {
//     const { parse } = await import('partial-json')
//     const modelResponseStream = {
//       content: '',
//       reasoning_content: '',
//     }
//     const reader = response.body.getReader()
//     const decoder = new TextDecoder('utf-8')
//     let buffer = ''
//     while (true) {
//       const { done, value } = await reader.read()
//       if (done) break
//       buffer += decoder.decode(value, { stream: true })
//       const lines = buffer.split('\n\n')
//       buffer = lines.pop() || ''
//       let data = ''
//       for (const line of lines) {
//         if (line.startsWith('data: [DONE]')) break
//         if (line.startsWith('data: ')) {
//           data = line.slice(6)
//         } else {
//           continue
//         }
//         try {
//           const message = JSON.parse(data)
//           const choice = message.choices[0]
//           modelResponseStream.content += choice.delta.content ? choice.delta.content : ''
//           modelResponseStream.reasoning_content += choice.delta.reasoning_content
//             ? choice.delta.reasoning_content
//             : ''
//           if (['case', 'test'].includes(modelUsage)) {
//             modelStore.modelResponse.chat.reasoning_content = modelResponseStream.reasoning_content
//               ? modelResponseStream.reasoning_content
//               : ''
//             modelStore.modelResponse.chat.content = modelResponseStream.content.trim()
//               ? parse(modelResponseStream.content)
//               : ''
//           } else {
//             modelStore.modelResponse.chat.reasoning_content = modelResponseStream.reasoning_content
//             modelStore.modelResponse.chat.content = modelResponseStream.content
//           }
//         } catch (error) {
//           console.log('error: ', error.message)
//           continue
//         }
//       }
//     }

//     return modelStore.modelResponse
//   }

//   async function getChatResponse(modelUsage, messages) {
//     modelStore.modelResponse.chat.content = ''
//     modelStore.modelResponse.chat.reasoning_content = ''
//     const chatModel =
//       modelStore.activeModels.chat[modelUsage] || modelStore.activeModels.chat.default
//     const payload = {
//       url: `${API_BASE}${CHAT_COMPLETIONS}`,
//       apiKey: chatModel.source === 'free' ? '' : apiKeyStore.apiKeys[USER_API_KEY_NAME]?.apiKey,
//       apiKeyName:
//         chatModel.source === 'free'
//           ? FREE_API_KEY_NAME
//           : apiKeyStore.apiKeys[USER_API_KEY_NAME]?.apiKeyName,
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       method: 'POST',
//       body: {
//         model: chatModel.model,
//         messages: messages,
//         stream: true,
//         response_format: ['case', 'test'].includes(modelUsage)
//           ? { type: 'json_object' }
//           : { type: 'text' },
//       },
//     }
//     if (chatModel.thinking) {
//       payload.body.thinking = {
//         type: stateStore.isModelThinking ? 'enabled' : 'disabled',
//       }
//     }

//     const url = `${stateStore.apiBaseUrl}/model/proxy`
//     const response = await fetch(url, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       body: JSON.stringify(payload),
//     })

//     if (response.status !== 200) {
//       const errorFromModel = await response.json()
//       stateStore.appInfos.push(errorFromModel.error.message)
//       return
//     }

//     await getStreamContent(modelUsage, response)
//   }

//   async function getAudioResponse(modelUsage, messages) {
//     modelStore.modelResponse.audio.url = ''
//     const audioModel =
//       modelStore.activeModels.audio[modelUsage] || modelStore.activeModels.audio.default
//     const payload = {
//       url: ASYNC_AUDIO_SPEECH_MODELS.includes(audioModel.model)
//         ? `${API_BASE}${ASYNC_AUDIO_SPEECH}`
//         : `${API_BASE}${AUDIO_SPEECH}`,
//       apiKey: audioModel.source === 'free' ? '' : apiKeyStore.apiKeys[USER_API_KEY_NAME]?.apiKey,
//       apiKeyName:
//         audioModel.source === 'free'
//           ? FREE_API_KEY_NAME
//           : apiKeyStore.apiKeys[USER_API_KEY_NAME]?.apiKeyName,
//       headers: {
//         'Content-Type': 'application/json',
//         // IndexTTS-2
//         'X-Failover-Enabled': true,
//       },
//       method: 'POST',
//       body: {
//         // MOSS-TTSD-v0.5
//         // model: audioModel.model,
//         // audio_mode: 'Single',
//         // prompt_audio_single_url: 'https://gitee.com/cryusxin/test/raw/master/single_reference.wav',
//         // prompt_text_single:
//         //   '[S1]我意思是说通用计算机是指我们所有人都能用的这种普通计算机的意思啊？[S2]不是，不是。现在通用计算机就，比如说现在买了一台电脑嘛。[S1]嗯。[S2]电脑里面你可以装各种各样的软件，对吧？你可以用来聊微信，你可以用来-[S1]明白，可以做会计用的发票机啊-[S2]对对对对 [S1]...连接各种设备啊什么的。[S2]你只要放不同的软件，[S1]嗯。[S2]它都可以去完成那个软件所定义的相对应的工作。',
//         // use_normalize: true,
//         // inputs: replaceDialogueSpeakers(messages),

//         // IndexTTS-1.5
//         // input: messages,
//         // model: 'IndexTTS-1.5',
//         // prompt_audio_url: 'https://gitee.com/gitee-ai/moark-assets/raw/master/jay_prompt.wav',
//         // response_data_format: 'url',

//         // IndexTTS-2
//         inputs: messages,
//         model: 'IndexTTS-2',
//         prompt_audio_url: 'https://gitee.com/cryusxin/test/raw/master/single_reference.wav',
//         // prompt_text: '对我来讲是一种荣幸，但是也是压力蛮大的。不过我觉得是一种呃很好的一个挑战。',
//         // emo_audio_prompt_url:
//         //   'https://gitee.com/gitee-ai/moark-assets/raw/master/index-tts-2/emo_sad.wav',
//         // emo_alpha: 0.5,
//       },
//     }
//     const url = `${stateStore.apiBaseUrl}/model/proxy`
//     const response = await fetch(url, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       body: JSON.stringify(payload),
//     })
//     const content = await response.json()
//     // console.log('content: ', content)
//     // return content.url
//     // ========================================
//     const taskId = content.task_id || ''
//     if (!taskId) {
//       stateStore.appInfos.push(content.error.message)
//       return
//     }
//     const taskUrl = `${API_BASE}/task/${taskId}`

//     while (true) {
//       const result = await fetch(url, {
//         method: 'POST',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify({
//           url: taskUrl,
//           apiKey:
//             audioModel.source === 'free' ? '' : apiKeyStore.apiKeys[USER_API_KEY_NAME]?.apiKey,
//           apiKeyName:
//             audioModel.source === 'free'
//               ? FREE_API_KEY_NAME
//               : apiKeyStore.apiKeys[USER_API_KEY_NAME]?.apiKeyName,
//           method: 'GET',
//           headers: {},
//           body: { model: audioModel.model },
//         }),
//       })
//       const data = await result.json()

//       if (data['status'] === 'success') {
//         //   if (result.output?.file_url) {
//         modelStore.modelResponse.audio.url = data.output?.file_url
//         break
//       }

//       // if (data['task_status'] === 'FAIL') {
//       //   console.log('Image Generation Failed.')
//       //   break
//       // }

//       // if (data['error']) {
//       //   stateStore.appInfos.push(data.error.message)
//       //   break
//       // }

//       await new Promise((resolve) => setTimeout(resolve, 5000))
//     }
//     return modelStore.modelResponse.audio.url
//     // ===============================================
//   }

//   // genericDialogueReplacer.js
//   function replaceDialogueSpeakers(dialogue) {
//     // 提取所有不同的说话人
//     const speakers = new Set()
//     const lines = dialogue.split('\n')

//     // 找出所有说话人（冒号前的部分）
//     lines.forEach((line) => {
//       const colonIndex = line.indexOf('：')
//       if (colonIndex !== -1) {
//         const speaker = line.substring(0, colonIndex + 1) // 包含冒号
//         speakers.add(speaker)
//       }
//     })

//     // 将说话人转换为数组并排序以保证一致性
//     const speakerList = Array.from(speakers).sort()

//     // 创建替换映射
//     const speakerMap = {}
//     speakerList.forEach((speaker, index) => {
//       speakerMap[speaker] = `[S${index + 1}]: `
//     })

//     // 执行替换
//     let result = dialogue
//     speakerList.forEach((speaker) => {
//       // const regex = new RegExp(speaker.replace(/[()]/g, '\\$&'), 'g')
//       const regex = new RegExp(speaker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
//       result = result.replace(regex, speakerMap[speaker])
//     })

//     return result
//   }

//   return {
//     getResponse,
//   }
// }
