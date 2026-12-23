import { DefaultChatTransport, isReasoningUIPart, isTextUIPart } from 'ai'
import type { RecordLanguage } from '~/types/admin'
import { getTestFields } from '~/types/test'
import { waitForChatReady } from '~/utils/chatReady'
import { safeParseJson } from '~/utils/json'
import { Chat } from '@ai-sdk/vue'

const VERSION = '2026-05-06'

export const useTestStore = defineStore('test', () => {
  const version = ref(VERSION)
  syncStoreVersion(VERSION, 'pinia:test')

  const test = ref<Test>({
    id: 0,
    tags: [],
    custom: [],
    reasoning: null,
    content: null,
    userAnswers: null,
    submitted: false,
    score: null,
  })

  const chat = new Chat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
    onError: (error) => {
      useStateStore().toast.add({
        title: '生成失败',
        description: error.message,
        color: 'error',
        icon: 'i-lucide-alert-circle',
      })
    },
  })

  const status = computed(() => (chat.status === 'idle' ? 'ready' : chat.status))

  watch(
    () => [...(chat.lastMessage?.parts ?? [])],
    (parts) => {
      if (!parts.length) return
      if (chat.lastMessage?.role !== 'assistant') return
      for (const part of parts) {
        useStateStore().test.isReasoning = isReasoningUIPart(part)
        handlePart(part)
      }
    },
  )

  function reset() {
    test.value = {
      id: 0,
      tags: [],
      custom: [],
      reasoning: null,
      content: null,
      userAnswers: null,
      submitted: false,
      score: null,
    }
  }

  function prepare() {
    const stateStore = useStateStore()

    reset()

    test.value.custom = [...stateStore.test.custom]
    const customText = test.value.custom.join(', ')

    // 内容上下文由统一注入器按当前顺序收集，此处只保留本场景的要点设定
    const text = customText ? `要点设定：${customText}` : ''

    return {
      type: 'test',
      text,
      body: {
        model: useModelStore().activeModels.chat,
        reasoning: stateStore.test.reasoning,
      },
    }
  }

  function handlePart(part: any) {
    if (isReasoningUIPart(part)) {
      test.value.reasoning = part.text
    }
    if (isTextUIPart(part) && part.text?.trim()) {
      test.value.content = safeParseJson(part.text)
    }
  }

  async function generate() {
    const data = prepare()
    const context = await buildGenerationContext({
      type: 'test',
      task: 'generate',
      target: 'test',
      hints: [data.text],
    })
    if (chat.status === 'error') chat.clearError()
    chat.stop()
    const model = data.body.model
    chat.sendMessage(
      { text: context.text },
      {
        body: {
          ...data.body,
          type: data.type,
          task: 'generate',
          instructions: context.instructions,
          providerOptions: useProviderStore().getProviderOptions(model.provider, data.body.reasoning),
          template: getChatTemplate(model),
        },
      },
    )
  }

  function setUserAnswer(key: string, answer: string) {
    if (!test.value.userAnswers) {
      test.value.userAnswers = {}
    }
    test.value.userAnswers[key] = answer
  }

  function submitTest() {
    const content = test.value.content
    if (!content) return

    const questions = typeof content === 'string' ? safeParseJson(content) : content
    if (!questions || typeof questions !== 'object') return

    const entries = Object.entries(questions) as [string, any][]
    const answerKey = getTestFields(useRecordStore().language).answer
    let correct = 0
    const total = entries.length
    for (const [key, q] of entries) {
      const userAns = test.value.userAnswers?.[key]
      if (userAns && q[answerKey] && userAns === q[answerKey]) {
        correct++
      }
    }
    test.value.score = total > 0 ? Math.round((correct / total) * 100) : 0
    test.value.submitted = true
  }

  function resetTest() {
    test.value.userAnswers = null
    test.value.submitted = false
    test.value.score = null
  }

  // 将已有试题翻译为目标语言，流式写回 content，并清空与旧题键绑定的作答状态
  async function translate(source: unknown, target: RecordLanguage) {
    if (!source) return
    const text = typeof source === 'string' ? source : JSON.stringify(source, null, 2)
    if (!text.trim()) return
    useRecordStore().language = target
    const instructions = await usePromptStore().getEffectivePrompt('test', 'translate')
    const model = useModelStore().activeModels.chat
    const reasoning = useStateStore().test.reasoning
    if (chat.status === 'error') chat.clearError()
    chat.stop()
    chat.messages = []
    chat.sendMessage(
      { text: `<input>\n${text}\n</input>` },
      {
        body: {
          model,
          reasoning,
          type: 'test',
          task: 'translate',
          instructions,
          providerOptions: useProviderStore().getProviderOptions(model.provider, reasoning),
          template: getChatTemplate(model),
        },
      },
    )
    await waitForChatReady(status)
    resetTest()
  }

  return {
    version,
    test,
    reset,
    prepare,
    handlePart,
    status,
    generate,
    translate,
    setUserAnswer,
    submitTest,
    resetTest,
  }
})
