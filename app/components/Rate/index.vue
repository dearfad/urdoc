<template>
  <UCard
    id="component-rate-index"
    :ui="{
      root: 'border border-default overflow-auto flex min-h-0 flex-1 flex-col',
      header: 'bg-elevated flex items-center py-2 ',
      body: 'py-0 sm:py-2 flex-1',
      footer: 'p-0 sm:p-0',
    }"
  >
    <!-- 
      <v-btn
        :icon="isReasoningContentShow ? mdiHeadCogOutline : mdiHeadMinusOutline"
        @click="isReasoningContentShowSwitches = !isReasoningContentShowSwitches"
      />
      <CommonAudioButton audio-type="case" />
      <CommonCaptureButton capture-id="case-card" /> 
    -->

    <template #header>
      <UButton icon="i-mdi-alpha-r-circle" variant="ghost" to="/cstar/story" />
      <span class="font-bold">{{ t('rateSection.title') }}</span>
      <div class="ms-auto flex items-center gap-2">
        <ButtonGenerate type="rate" task="generate" :label="t('rateSection.generate')" />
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
              <ButtonCapture capture-id="component-rate-index" :label="t('common.capture')" />
              <ButtonClipboard :text="rateStore.rate.content" :label="t('common.copy')" />
              <ButtonAudio :text="rateStore.rate.content" :label="t('common.readAloud')" />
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
          <ButtonCapture capture-id="component-rate-index" />
          <ButtonClipboard :text="rateStore.rate.content" />
          <ButtonAudio :text="rateStore.rate.content" />
        </div>
      </div>
    </template>

    <template #default>
      <!-- <MDC :value="content" :key="content" cache-key="case-chat-content-show" /> -->
      <!-- <MarkdownRender :content="content" custom-id="case-content" /> -->
      <ClientOnly>
        <UChatReasoning
          v-if="stateStore.rate.isReasoning"
          :text="rateStore.rate.reasoning"
          defaultOpen
          :ui="{ body: 'max-h-none pt-2' }"
          class="pt-2"
        >
          <Markdown :value="rateStore.rate.reasoning" class="*:first:mt-0 *:last:mb-0" />
        </UChatReasoning>
        <Markdown :value="rateStore.rate.content" />
      </ClientOnly>

      <!-- 
        <v-card-text>
          <div v-if="isReasoningContentShow" class="reasoning my-4">
            <details open>
              <summary class="font-weight-bold">思考过程</summary>
              <v-divider class="my-2" />
              <MarkdownRender :content="reasoningContent" />
              <v-divider class="my-2" />
            </details>
          </div>
          <div v-if="stateStore.isModelResponseShow.case" class="case">
            <MarkdownRender :content="streamChatContentMarkdown" />
          </div>
          <div v-else class="case">
            <MarkdownRender :content="recordStore.view.case.markdown" />
          </div>
        </v-card-text> 
      -->
    </template>

    <template #footer>
      <div class="mx-4 my-2 flex flex-wrap gap-2" v-if="rateStore.rate.custom && rateStore.rate.custom.length > 0">
        <UBadge
          v-for="custom in rateStore.rate.custom"
          :key="custom"
          variant="soft"
          color="neutral"
          size="lg"
          icon="i-lucide-pencil"
        >
          {{ getCustomLabel(custom, locale) }}
        </UBadge>
      </div>
    </template>
  </UCard>
</template>

<script setup>
import { getCustomLabel } from '~/utils/customLabels'

const { t, locale } = useI18n()
defineProps({
  settingsVisible: { type: Boolean, default: true },
})
defineEmits(['toggleSettings'])
const isMenuOpen = ref(false)
const rateStore = useRateStore()
const stateStore = useStateStore()
// import { mdiAlphaCCircle, mdiHeadCogOutline, mdiHeadMinusOutline } from '@mdi/js'

// const recordStore = useRecordStore()
// const stateStore = useStateStore()
// const modelStore = useModelStore()

// 是否显示思考过程
// const isReasoningContentShowSwitches = ref(true)
// const isReasoningContentShow = computed(
//   () =>
//     (stateStore.isModelResponseShow.case && modelStore.modelResponse.chat.reasoning_content) ||
//     (isReasoningContentShowSwitches.value && recordStore.record.reasoning.case),
// )

// 思考内容
// const reasoningContent = computed(
//   () => recordStore.record.reasoning.case || modelStore.modelResponse.chat.reasoning_content,
// )

// 是否显示流式内容
// const streamChatContentMarkdown = computed(() => {
//   return Object.entries(modelStore.modelResponse.chat.content)
//     .map(([key, value]) => `**${key}**：${value}`)
//     .join('\n\n')
// })
</script>

<style scoped>
:deep(.comark-content p) {
  text-indent: 2em;
}
</style>
