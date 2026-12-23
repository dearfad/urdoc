<template>
  <div class="flex flex-col gap-2 md:flex-row">
    <UCard
      id="component-act-index"
      :ui="{
        root: 'border border-default overflow-auto flex min-h-0 flex-1 flex-col',
        header: 'bg-elevated flex items-center py-2',
        body: 'py-0 sm:py-2 flex-1 flex flex-col min-h-0 overflow-y-auto',
      }"
      class="w-full md:flex-2"
    >
      <template #header>
        <UButton icon="i-mdi-alpha-a-circle" variant="ghost" to="/cstar/act" />
        <span class="font-bold">{{ t('actSection.title') }}</span>
        <div class="ms-auto flex items-center gap-2">
          <UPopover v-model:open="isMenuOpen" :dismissible="true" class="md:hidden" :ui="{ content: 'bg-default shadow-2xl rounded-xl ring border border-default' }">
            <UButton icon="i-lucide-ellipsis-vertical" variant="ghost" size="sm" />
            <template #content>
              <div class="flex flex-col gap-1 p-1" @click="isMenuOpen = false">
                <UButton
                  :icon="settingsVisible ? 'i-lucide-panel-right-close' : 'i-lucide-panel-right-open'"
                  variant="ghost"
                  @click="$emit('toggleSettings')"
                >
                  {{ settingsVisible ? t('common.close') : t('common.settings') }}
                </UButton>
                <ButtonCapture capture-id="component-act-index" :label="t('common.capture')" />
                <ButtonAudio :text="dialogueText" :label="t('common.readAloud')" />
              </div>
            </template>
          </UPopover>
          <div class="hidden md:flex items-center gap-2">
            <UTooltip :text="settingsVisible ? t('common.close') : t('common.settings')">
              <UButton
                :icon="settingsVisible ? 'i-lucide-panel-right-close' : 'i-lucide-panel-right-open'"
                variant="ghost"
                :color="settingsVisible ? 'neutral' : 'default'"
                @click="$emit('toggleSettings')"
              />
            </UTooltip>
            <ButtonCapture capture-id="component-act-index" />
            <ButtonAudio :text="dialogueText" />
          </div>
        </div>
      </template>

      <template #default>
        <ClientOnly>
          <!-- 自由生成顺序下不再要求先生成病例，任何已有内容都可作为问诊背景 -->
          <template v-if="true">
            <template v-if="phase === 'chatting' || phase === 'generating-quiz'">
              <UChatPalette
                :ui="{
                  root: 'flex flex-col min-h-0 flex-1',
                  content: 'flex-1 min-h-0 overflow-auto',
                }"
                :class="{ 'opacity-70': phase !== 'chatting' }"
              >
                <UChatMessages
                  :messages="chatMessages"
                  :status="chat.status"
                  :user="{ side: 'right', variant: 'soft' }"
                  :assistant="{ side: 'left', variant: 'naked' }"
                >
                  <template #indicator>
                    <div class="flex items-center gap-2 px-3 py-2 text-sm">
                      <UIcon name="i-lucide-loader-2" class="animate-spin" />
                      <span>{{ t('actSection.patientThinking') }}</span>
                    </div>
                  </template>
                </UChatMessages>
                <template #prompt>
                  <div v-if="phase === 'chatting'" class="flex items-center gap-2 p-2">
                    <UChatPrompt
                      v-model="userInput"
                      :placeholder="t('actSection.inputPlaceholder')"
                      :disabled="chat.status === 'streaming' || consultationEnded"
                      class="flex-1"
                      @submit="sendMessage"
                    />
                    <UChatPromptSubmit
                      :status="chat.status"
                      streaming-color="success"
                      @click="sendMessage"
                      @stop="chat.stop()"
                      @reload="chat.regenerate()"
                    />
                    <UButton
                      color="error"
                      variant="soft"
                      icon="i-lucide-circle-stop"
                      @click="endConsultation"
                    >
                      {{ t('actSection.endConsultation') }}
                    </UButton>
                  </div>
                  <div v-else-if="phase === 'generating-quiz'" class="flex items-center justify-center gap-2 p-4 text-sm">
                    <UIcon name="i-lucide-loader-2" class="animate-spin" />
                    <span>{{ t('actSection.generatingQuiz') }}</span>
                  </div>
                </template>
              </UChatPalette>
            </template>
            <ActQuiz
              v-else-if="phase === 'answering' || phase === 'submitted'"
              :phase="phase"
              :quiz-loading="quizLoading"
              @submit="handleSubmitQuiz"
              @regenerate="regenerateQuiz"
              @reset="resetConsultation"
            />
          </template>
        </ClientOnly>
      </template>
    </UCard>
  </div>
</template>

<script setup>
const { t } = useI18n()

defineProps({
  settingsVisible: { type: Boolean, default: true },
})
defineEmits(['toggleSettings'])
const isMenuOpen = ref(false)
import { DefaultChatTransport, isReasoningUIPart, isTextUIPart } from 'ai'
import { Chat } from '@ai-sdk/vue'
import { getTestFields } from '~/types/test'
import { resolveRecordLanguage } from '~/utils/locale'
import { safeParseJson } from '~/utils/json'
import { getContextLabels } from '~/utils/recordContent'

const actStore = useActStore()
const stateStore = useStateStore()
const modelStore = useModelStore()

const userInput = ref('')
const consultationEnded = ref(false)
const phase = ref('chatting')
const quizLoading = ref(false)

const chat = shallowRef(
  new Chat({
    transport: new DefaultChatTransport({
      api: stateStore.apiBaseUrl,
      body: {
        type: 'act',
        task: 'prompt',
      },
    }),
  }),
)

const quizChat = shallowRef(
  new Chat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  }),
)

const chatMessages = computed(() => {
  return actStore.act.content.map((msg, idx) => {
    const hasContent = msg.content && msg.content.trim().length > 0
    return {
      id: `msg-${idx}`,
      role: msg.role,
      content: msg.content,
      parts: hasContent ? [{ type: 'text', text: msg.content }] : [],
    }
  })
})

const dialogueText = computed(() => {
  return actStore.act.content
    .filter((m) => m.content)
    .map((m) => {
      const role = m.role === 'user' ? t('actSection.doctor') : t('actSection.patient')
      return `${role}：${m.content}`
    })
    .join('\n')
})

async function buildSystemPrompt() {
  const context = await buildGenerationContext({
    type: 'act',
    task: 'prompt',
    target: null,
    excludeTitles: [getContextLabels(resolveRecordLanguage()).act],
  })
  return context.instructions
}

async function sendMessage() {
  if (!userInput.value.trim() || chat.value.status === 'streaming' || phase.value !== 'chatting') return
  const text = userInput.value
  userInput.value = ''
  actStore.act.content.push({ role: 'user', content: text })
  actStore.act.content.push({ role: 'assistant', content: '' })
  const model = modelStore.activeModels.chat
  const reasoning = stateStore.act?.reasoning ?? false
  chat.value.sendMessage(
    { text },
    {
      body: {
        model,
        reasoning,
        instructions: await buildSystemPrompt(),
        providerOptions: useProviderStore().getProviderOptions(model?.provider, reasoning),
        template: getChatTemplate(model),
      },
    },
  )
}

watch(
  () => chat.value?.lastMessage?.parts,
  (parts) => {
    if (!parts) return
    for (const part of parts.slice(1)) {
      if (isReasoningUIPart(part)) actStore.act.reasoning = part.text
      if (isTextUIPart(part)) {
        if (part.text && part.text.trim().length > 0) {
          const lastMsg = actStore.act.content[actStore.act.content.length - 1]
          if (lastMsg && lastMsg.role === 'assistant') {
            lastMsg.content = part.text
          }
        }
      }
    }
  },
  { deep: true },
)

watch(
  () => chat.value?.status,
  (status) => {
    if (status === 'error') {
      const lastMsg = actStore.act.content[actStore.act.content.length - 1]
      if (lastMsg && lastMsg.role === 'assistant' && !lastMsg.content) {
        actStore.act.content.pop()
      }
    }
  },
)

async function endConsultation() {
  consultationEnded.value = true
  chat.value.stop()

  if (actStore.act.quiz && actStore.act.quiz.length > 0) {
    actStore.act.userAnswers = {}
    actStore.act.quizSubmitted = false
    actStore.act.quizScore = null
    phase.value = 'answering'
    return
  }

  phase.value = 'generating-quiz'

  const context = await buildGenerationContext({
    type: 'act',
    task: 'end',
    target: null,
    excludeTitles: [getContextLabels(resolveRecordLanguage()).act],
    extra: [{ title: '本次问诊对话', content: dialogueText.value }],
  })

  const model = modelStore.activeModels.chat
  const reasoning = stateStore.act?.reasoning ?? false
  quizChat.value.sendMessage(
    { text: context.text },
    {
      body: {
        model,
        type: 'act',
        task: 'end',
        instructions: context.instructions,
        providerOptions: useProviderStore().getProviderOptions(model?.provider, reasoning),
        template: getChatTemplate(model),
      },
    },
  )
}

async function regenerateQuiz() {
  if (quizLoading.value) return
  quizLoading.value = true
  actStore.act.quiz = null
  actStore.act.userAnswers = {}
  actStore.act.quizSubmitted = false
  actStore.act.quizScore = null
  phase.value = 'generating-quiz'

  const context = await buildGenerationContext({
    type: 'act',
    task: 'end',
    target: null,
    excludeTitles: [getContextLabels(resolveRecordLanguage()).act],
    extra: [{ title: '本次问诊对话', content: dialogueText.value }],
  })

  const model = modelStore.activeModels.chat
  const reasoning = stateStore.act?.reasoning ?? false
  quizChat.value.sendMessage(
    { text: context.text },
    {
      body: {
        model,
        type: 'act',
        task: 'end',
        instructions: context.instructions,
        providerOptions: useProviderStore().getProviderOptions(model?.provider, reasoning),
        template: getChatTemplate(model),
      },
    },
  )
}

watch(
  () => quizChat.value?.status,
  (status) => {
    if (phase.value !== 'generating-quiz') return
    quizLoading.value = false
    if (status === 'ready') {
      const parts = quizChat.value?.lastMessage?.parts
      if (!parts) return
      const text = parts
        .filter((p) => isTextUIPart(p))
        .map((p) => p.text)
        .join('')
      if (!text.trim()) return
      try {
        const parsed = safeParseJson(text)
        if (parsed && typeof parsed === 'object') {
          const fields = getTestFields(resolveRecordLanguage())
          const quiz = Object.entries(parsed)
            .filter((entry) => {
              const v = entry[1]
              return v && v[fields.question] && v[fields.options] && v[fields.answer]
            })
            .map((entry) => {
              const v = entry[1]
              return {
                question: v[fields.question],
                options: v[fields.options],
                answer: v[fields.answer],
              }
            })
          if (quiz.length > 0) {
            actStore.act.quiz = quiz
            actStore.act.userAnswers = {}
            actStore.act.quizSubmitted = false
            actStore.act.quizScore = null
            phase.value = 'answering'
          }
        }
      } catch (e) {
        console.error('解析考题 JSON 失败:', e)
      }
    } else if (status === 'error') {
      phase.value = 'chatting'
      consultationEnded.value = false
    }
  },
)

function handleSubmitQuiz() {
  actStore.submitQuiz()
  phase.value = 'submitted'
}

function resetConsultation() {
  consultationEnded.value = false
  phase.value = 'chatting'
  actStore.reset()
  chat.value = new Chat({
    transport: new DefaultChatTransport({
      api: stateStore.apiBaseUrl,
      body: {
        type: 'act',
        task: 'prompt',
      },
    }),
  })
  quizChat.value = new Chat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  })
}
</script>
