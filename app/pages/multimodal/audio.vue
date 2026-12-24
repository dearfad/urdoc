<template>
  <UDashboardPanel id="pages-multimodal-audio">
    <template #header>
      <UDashboardNavbar :title="t('sidebar.audioSynthesis')">
        <template #leading>
          <UTooltip :text="t('common.sidebar')">
            <UDashboardSidebarCollapse />
          </UTooltip>
        </template>
        <template #right>
          <AppHeader />
        </template>
      </UDashboardNavbar>
      <UDashboardToolbar>
        <UBreadcrumb :items="items" />
      </UDashboardToolbar>
    </template>
    <template #body>
      <RecordFlow />
      <div class="flex min-h-0 flex-1 flex-col">
        <div class="border-default bg-elevated/60 flex items-center gap-1 overflow-x-auto border-b px-2 py-2 sm:px-4">
          <UButton
            v-for="tab in tabs"
            :key="tab.value"
            :icon="tab.icon"
            :variant="activeTab === tab.value ? 'solid' : 'ghost'"
            :color="activeTab === tab.value ? 'primary' : 'neutral'"
            size="md"
            class="shrink-0 rounded-full transition-all duration-200"
            @click="activeTab = tab.value"
          >
            {{ tab.label }}
          </UButton>
          <div class="ms-auto flex shrink-0 items-center">
            <UTooltip :text="settingsVisible ? t('common.hideSettings') : t('common.showSettings')">
              <UButton
                :icon="settingsVisible ? 'i-lucide-panel-right-close' : 'i-lucide-panel-right-open'"
                variant="ghost"
                size="md"
                @click="toggleSettings"
              />
            </UTooltip>
          </div>
        </div>

        <div class="m-1 flex min-h-0 flex-1 flex-col gap-2 overflow-hidden sm:m-2 md:flex-row">
          <div v-show="isDesktop || !settingsVisible" class="flex min-h-0 flex-1 flex-col md:min-w-0">
            <!-- 语音合成：先依据病历与故事生成患者开场陈述，再送入 TTS 模型合成 -->
            <UCard
              v-if="activeTab === 'speech'"
              :ui="{
                root: 'border border-default flex flex-col overflow-hidden',
                header: 'bg-elevated flex items-center py-2',
                body: 'p-0 sm:p-0 flex-1 overflow-y-auto',
              }"
            >
              <template #header>
                <UButton icon="i-lucide-file-volume" variant="ghost" :to="localePath('/multimodal/audio')" />
                <span class="font-bold">{{ t('audioTabs.speech') }}</span>
                <div class="ms-auto flex flex-wrap items-center gap-2">
                  <UButton
                    v-if="speechBusy"
                    :label="t('audio.speechStop')"
                    icon="i-lucide-square"
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    @click="stopSpeech"
                  />
                  <UButton
                    v-if="openingStatement && !speechBusy"
                    :label="t('audio.speechRegenerate')"
                    icon="i-lucide-refresh-cw"
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    @click="handleRegenerateSpeech"
                  />
                  <UButton
                    :label="t('audio.speechGenerate')"
                    icon="i-lucide-sparkles"
                    :loading="speechBusy"
                    :disabled="speechBusy || !patientBrief"
                    size="sm"
                    @click="handleGenerateSpeech"
                  />
                </div>
              </template>

              <template #default>
                <div class="space-y-5 p-4 sm:p-6">
                  <div v-if="!patientBrief" class="rounded-lg border border-dashed border-default p-4 text-sm text-muted">
                    {{ t('audio.speechNeedContent') }}
                  </div>

                  <div v-if="speechBusy" class="flex items-center gap-2 text-sm text-primary">
                    <UIcon name="i-lucide-loader-2" class="size-4 animate-spin" />
                    <span>{{ speechStatus === 'planning' ? t('audio.speechPlanning') : t('audio.speechSynthesizing') }}</span>
                  </div>

                  <div class="rounded-xl border border-default">
                    <div v-if="speechUrl" class="p-5 sm:p-6">
                      <div class="flex items-center gap-2">
                        <UIcon name="i-lucide-audio-lines" class="size-4 shrink-0 text-muted" />
                        <span class="text-sm font-medium">{{ t('audio.speechResult') }}</span>
                      </div>
                      <audio ref="speechPlayer" :src="speechUrl" controls class="mt-3 w-full" />
                    </div>

                    <div :class="speechUrl ? 'border-t border-default p-5 sm:p-6' : 'p-5 sm:p-6'">
                      <div class="flex items-center gap-2">
                        <UIcon name="i-lucide-message-square-text" class="size-4 shrink-0 text-muted" />
                        <span class="text-sm font-medium">{{ t('audio.speechStatementTitle') }}</span>
                        <UBadge
                          v-if="openingStatement"
                          :label="t('audio.speechStatementReady')"
                          color="success"
                          variant="subtle"
                          size="sm"
                        />
                        <UButton
                          v-if="openingStatement"
                          icon="i-lucide-copy"
                          :aria-label="t('audio.speechCopy')"
                          color="neutral"
                          variant="ghost"
                          size="sm"
                          class="ms-auto"
                          @click="copyOpeningStatement"
                        />
                      </div>
                      <p v-if="openingStatement" class="mt-4 whitespace-pre-wrap text-base leading-[1.7] wrap-break-word">
                        {{ openingStatement }}
                      </p>
                      <p v-else class="mt-4 text-sm text-muted">{{ t('audio.speechStatementEmpty') }}</p>
                    </div>
                  </div>
                </div>
              </template>
            </UCard>

            <!-- 歌曲创作：单次对话生成 caption + lyrics，再调用本机歌曲工作流 -->
            <UCard
              v-else
              :ui="{
                root: 'border border-default flex flex-col overflow-hidden',
                header: 'bg-elevated flex items-center py-2',
                body: 'p-0 sm:p-0 flex-1 overflow-y-auto',
              }"
            >
              <template #header>
                <UIcon name="i-lucide-music" class="ms-2 me-2 size-4 shrink-0" />
                <span class="font-bold">{{ t('audioTabs.song') }}</span>
                <div class="ms-auto flex flex-wrap items-center gap-2">
                  <UButton
                    v-if="songBusy"
                    :label="t('audio.songStop')"
                    icon="i-lucide-square"
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    @click="stopSong"
                  />
                  <UButton
                    v-if="songPlan && !songBusy && isLocalComfyUI"
                    :label="t('audio.songRegenerate')"
                    icon="i-lucide-refresh-cw"
                    color="neutral"
                    variant="subtle"
                    size="sm"
                    @click="handleRegenerateSong"
                  />
                  <UButton
                    :label="t('audio.songGenerate')"
                    icon="i-lucide-sparkles"
                    :loading="songBusy"
                    :disabled="songBusy || !caseStoryBrief"
                    size="sm"
                    @click="handleGenerateSong"
                  />
                </div>
              </template>

              <template #default>
                <div class="space-y-5 p-4 sm:p-6">
                  <UAlert
                    v-if="!isLocalComfyUI"
                    :title="t('audio.songNeedComfy')"
                    :description="t('audio.songNeedComfyHint')"
                    color="warning"
                    variant="soft"
                  >
                    <template #actions>
                      <UButton
                        :label="t('audio.songSwitchComfy')"
                        size="sm"
                        variant="solid"
                        color="warning"
                        @click="switchToLocalComfy"
                      />
                    </template>
                  </UAlert>

                  <div v-if="!caseStoryBrief" class="rounded-lg border border-dashed border-default p-4 text-sm text-muted">
                    {{ t('audio.songNeedContent') }}
                  </div>

                  <div v-if="songBusy" class="flex flex-wrap items-center gap-2 text-sm text-primary">
                    <UIcon name="i-lucide-loader-2" class="size-4 animate-spin" />
                    <span>{{ songStatus === 'planning' ? t('audio.songPlanning') : t('audio.songGenerating') }}</span>
                    <UBadge
                      v-if="songGeneratingText"
                      :label="t('audio.songElapsedRunning', { duration: songGeneratingText })"
                      color="primary"
                      variant="subtle"
                      size="sm"
                    />
                  </div>

                  <div class="rounded-xl border border-default">
                    <div v-if="playableSongUrl" class="p-5 sm:p-6">
                      <div class="flex flex-wrap items-center gap-2">
                        <UIcon name="i-lucide-audio-lines" class="size-4 shrink-0 text-muted" />
                        <span class="text-sm font-medium">
                          {{ songUrl ? t('audio.songResult') : t('audio.songSavedResult') }}
                        </span>
                        <UBadge
                          v-if="songDurationText"
                          :label="t('audio.songElapsed', { duration: songDurationText })"
                          color="primary"
                          variant="subtle"
                          size="sm"
                        />
                      </div>
                      <audio :src="playableSongUrl" controls class="mt-3 w-full" />
                    </div>

                    <div :class="playableSongUrl ? 'border-t border-default p-5 sm:p-6' : 'p-5 sm:p-6'">
                      <div class="flex items-center gap-2">
                        <UIcon name="i-lucide-file-text" class="size-4 shrink-0 text-muted" />
                        <span class="text-sm font-medium">{{ t('audio.songPromptTitle') }}</span>
                        <UBadge v-if="songPlan" :label="t('audio.songPromptReady')" color="success" variant="subtle" size="sm" />
                        <UButton
                          v-if="songPlan"
                          icon="i-lucide-copy"
                          :aria-label="t('audio.songCopy')"
                          color="neutral"
                          variant="ghost"
                          size="sm"
                          class="ms-auto"
                          @click="copySongPrompt"
                        />
                      </div>
                      <div v-if="songPlan" class="@container song-prompt-scroll mt-4 max-h-100 overflow-y-auto">
                        <div class="grid grid-cols-1 @min-[640px]:grid-cols-2">
                          <section class="min-w-0 pb-4 @min-[640px]:pb-0 @min-[640px]:pe-6">
                            <h3 class="mb-2 text-xs font-medium text-muted">{{ t('audio.songCaptionLabel') }}</h3>
                            <p class="whitespace-pre-wrap text-base leading-[1.7] wrap-break-word">{{ songPlan.caption }}</p>
                          </section>
                          <section
                            class="min-w-0 border-t border-default pt-4 @min-[640px]:border-s @min-[640px]:border-t-0 @min-[640px]:ps-6 @min-[640px]:pt-0"
                          >
                            <h3 class="mb-2 text-xs font-medium text-muted">{{ t('audio.songLyricsLabel') }}</h3>
                            <p class="whitespace-pre-wrap text-base leading-[1.7] wrap-break-word">{{ songPlan.lyrics || '—' }}</p>
                          </section>
                        </div>
                      </div>
                      <p v-else class="mt-4 text-sm text-muted">{{ t('audio.songPromptEmpty') }}</p>
                    </div>
                  </div>
                </div>
              </template>
            </UCard>
          </div>

          <div v-show="settingsVisible" class="h-full w-full md:w-96 md:max-w-96 md:shrink-0 md:basis-96">
            <UCard
              :ui="{
                root: 'border border-default',
                header: 'bg-elevated flex items-center py-2',
                body: 'p-4 space-y-3',
              }"
            >
              <template #header>
                <UIcon name="i-lucide-settings-2" class="mr-2 size-4" />
                <span class="font-bold">{{ t('audio.settingsTitle') }}</span>
              </template>
              <div class="space-y-3">
                <div>
                  <p class="mb-1 text-xs text-muted">{{ t('common.model') }}</p>
                  <SelectModel scene="audio" />
                </div>
                <div v-if="showComfyTemplate" class="space-y-3 rounded-lg border border-default p-3">
                  <div class="text-sm font-medium">{{ t('settingsPage.comfyTemplatesTitle') }}</div>
                  <UFormField
                    :label="t('settingsPage.t2mTemplateTitle')"
                    :description="t('settingsPage.t2mTemplateHint')"
                  >
                    <USelect v-model="t2mTemplate" :items="AUDIO_T2M_OPTIONS" variant="soft" size="lg" class="w-full" />
                  </UFormField>
                </div>
                <div v-if="activeTab === 'speech'" class="rounded-lg bg-elevated/60 p-3 text-xs leading-relaxed text-muted">
                  {{ t('audio.speechChatHint') }}
                </div>
                <div v-if="activeTab === 'song'" class="rounded-lg bg-elevated/60 p-3 text-xs leading-relaxed text-muted">
                  {{ t('audio.songChatHint') }}
                </div>
                <hr class="border-t border-default" />
                <div class="flex items-center justify-between gap-2">
                  <span class="text-sm">{{ t('audio.currentModel') }}</span>
                  <span class="text-sm text-muted break-all text-right">{{ modelName }}</span>
                </div>
              </div>
            </UCard>
          </div>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'
import { AUDIO_T2M_OPTIONS, DEFAULT_AUDIO_T2M_TEMPLATE } from '~/utils/comfyTemplates'
import { normalizeErrorMessage } from '~/utils/error'
import { resolveRecordLanguage } from '~/utils/locale'
import { SECTION_LIMIT, buildPatientStatementBrief, readStepSections } from '~/utils/recordContent'

definePageMeta({
  title: '音频合成',
})

const { t, locale } = useI18n()
const localePath = useLocalePath()
const toast = useToast()

const settingsVisible = ref(true)
const isDesktop = ref(true)
const activeTab = ref<'speech' | 'song'>('speech')

const tabs = computed(() => [
  { label: t('audioTabs.speech'), value: 'speech', icon: 'i-lucide-audio-lines' },
  { label: t('audioTabs.song'), value: 'song', icon: 'i-lucide-music' },
] as const)

onMounted(() => {
  const mq = window.matchMedia('(min-width: 768px)')
  isDesktop.value = mq.matches
  settingsVisible.value = mq.matches
  mq.addEventListener('change', (e) => {
    isDesktop.value = e.matches
  })
  // 返回页面时补报切页期间发生的策划失败
  if (audioStore.songError) showSongError(audioStore.songError)
})

function toggleSettings() {
  settingsVisible.value = !settingsVisible.value
}

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('sidebar.multimodal'), icon: 'i-lucide-file-stack' },
  { label: t('sidebar.audioSynthesis'), icon: 'i-lucide-mic', to: localePath('/multimodal/audio') },
])
// 患者自述只读取症状、体征、检查结果与患者故事，剔除诊断 / 治疗 / 手术 / 病理
const patientBrief = computed(() => buildPatientStatementBrief())

// 歌曲创作直接以当前病例与故事背景为输入，不再提供自定义文本入口
const caseStoryBrief = computed(() => {
  const language = resolveRecordLanguage()
  return [
    ...readStepSections('case', SECTION_LIMIT, language),
    ...readStepSections('story', SECTION_LIMIT, language),
  ]
    .map((section) => `## ${section.title}\n${section.content}`)
    .join('\n\n')
    .trim()
})

const modelStore = useModelStore()
const audioStore = useAudioStore()
const audioApi = useAudioApi()
const modelName = computed(() => {
  const m = modelStore.activeModels.audio
  return m?.name ? `${m.provider} / ${m.name}` : t('common.notSelected')
})

// 与调用侧一致：当前音频模型为本地 ComfyUI 时展示模板选择
const isLocalComfyUI = computed(() => audioStore.isLocalComfyUI())
const showComfyTemplate = isLocalComfyUI

// 直接读写生成调用侧使用的同一份模板配置
const t2mTemplate = computed({
  get: () => modelStore.customModels.audio.t2mTemplate ?? DEFAULT_AUDIO_T2M_TEMPLATE,
  set: (val: string) => {
    modelStore.customModels.audio.t2mTemplate = val
  },
})

const speechStatus = ref<'idle' | 'planning' | 'synthesizing' | 'error'>('idle')
const speechBusy = computed(() => speechStatus.value === 'planning' || speechStatus.value === 'synthesizing')
const openingStatement = ref<string | null>(null)
const speechUrl = ref<string | null>(null)
const speechPlayer = ref<HTMLAudioElement | null>(null)

async function playSpeech(url: string) {
  speechUrl.value = url
  await nextTick()
  speechPlayer.value?.play().catch(() => {})
}

async function handleGenerateSpeech() {
  if (speechBusy.value) return
  const brief = patientBrief.value
  if (!brief) return

  audioApi.stop()
  openingStatement.value = null
  speechUrl.value = null
  speechStatus.value = 'planning'
  try {
    const statement = await audioApi.generateOpeningStatement(brief)
    openingStatement.value = statement
    speechStatus.value = 'synthesizing'
    const result = await audioStore.synthesize(statement)
    await playSpeech(result.url)
    speechStatus.value = 'idle'
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      speechStatus.value = 'idle'
      return
    }
    const stage = speechStatus.value
    speechStatus.value = 'error'
    // TTS 失败已由 useAudioApi 提示，这里仅补充开场陈述生成失败提示
    if (stage === 'planning') {
      toast.add({ title: t('audio.speechFailed'), description: normalizeErrorMessage(err), color: 'error' })
    }
  }
}

async function handleRegenerateSpeech() {
  if (speechBusy.value || !openingStatement.value) return

  audioApi.stop()
  speechUrl.value = null
  speechStatus.value = 'synthesizing'
  try {
    const result = await audioStore.synthesize(openingStatement.value)
    await playSpeech(result.url)
    speechStatus.value = 'idle'
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      speechStatus.value = 'idle'
      return
    }
    speechStatus.value = 'error'
  }
}

function stopSpeech() {
  audioApi.stop()
  speechStatus.value = 'idle'
}

async function copyOpeningStatement() {
  if (!openingStatement.value) return
  try {
    await navigator.clipboard.writeText(openingStatement.value)
    toast.add({ title: t('audio.speechCopied'), color: 'success', duration: 2000 })
  } catch {
    toast.add({ title: t('audio.speechCopyFailed'), color: 'error' })
  }
}

const { songStatus, songBusy, songPlan, songUrl, playableSongUrl, songDurationMs, songGeneratingMs } =
  storeToRefs(audioStore)

function formatSongDuration(ms: number): string {
  const totalSeconds = Math.max(1, Math.round(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return locale.value === 'en'
    ? minutes
      ? `${minutes}m ${seconds}s`
      : `${seconds}s`
    : minutes
      ? `${minutes} 分 ${seconds} 秒`
      : `${seconds} 秒`
}

const songDurationText = computed(() =>
  songDurationMs.value === null ? '' : formatSongDuration(songDurationMs.value),
)
const songGeneratingText = computed(() =>
  songStatus.value === 'generating' ? formatSongDuration(songGeneratingMs.value) : '',
)

function showSongError(message: string) {
  toast.add({ title: t('audio.songFailed'), description: message, color: 'error' })
  audioStore.clearSongError()
}

watch(
  () => audioStore.songError,
  (error) => {
    if (error) showSongError(error)
  },
)

function switchToLocalComfy() {
  const custom = modelStore.models.audio.find((group) => group.provider === 'Custom')
  if (!custom?.models.length) {
    toast.add({ title: t('audio.songNeedComfy'), description: t('audio.songNeedComfyHint'), color: 'warning' })
    return
  }
  modelStore.activeModels.audio = {
    provider: custom.provider,
    name: custom.models[0] ?? 'ComfyUI',
    apiKey: custom.apiKey,
    baseURL: custom.baseURL,
  }
}

async function handleGenerateSong() {
  if (songBusy.value) return
  const brief = caseStoryBrief.value
  if (!brief) return
  if (!isLocalComfyUI.value) {
    toast.add({ title: t('audio.songNeedComfy'), description: t('audio.songNeedComfyHint'), color: 'warning' })
    return
  }
  await audioStore.generateSong(brief)
}

async function handleRegenerateSong() {
  if (songBusy.value || !songPlan.value || !isLocalComfyUI.value) return
  await audioStore.regenerateSong()
}

function stopSong() {
  audioStore.stopSong()
}

async function copySongPrompt() {
  if (!songPlan.value) return
  const text = `${t('audio.songCaptionLabel')}\n${songPlan.value.caption}\n\n${t('audio.songLyricsLabel')}\n${songPlan.value.lyrics}`
  try {
    await navigator.clipboard.writeText(text)
    toast.add({ title: t('audio.songCopied'), color: 'success', duration: 2000 })
  } catch {
    toast.add({ title: t('audio.songCopyFailed'), color: 'error' })
  }
}
</script>

<style scoped>
.song-prompt-scroll {
  scrollbar-width: thin;
  scrollbar-color: var(--ui-border-accented) transparent;
}

.song-prompt-scroll::-webkit-scrollbar {
  width: 6px;
}

.song-prompt-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.song-prompt-scroll::-webkit-scrollbar-button {
  display: none;
}

.song-prompt-scroll::-webkit-scrollbar-thumb {
  background-color: var(--ui-border-accented);
  border-radius: 9999px;
}
</style>
