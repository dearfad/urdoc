<template>
  <UCard
    id="component-story-index"
    :ui="{
      root: 'border border-default flex min-h-0 flex-col',
      header: 'bg-elevated flex items-center py-2 ',
      body: 'py-0 sm:py-2 flex-1 overflow-y-auto min-h-0',
      footer: 'p-0 sm:p-0',
    }"
  >
    <template v-if="props.showHeader" #header>
      <UButton icon="i-mdi-alpha-s-circle" variant="ghost" to="/cstar/story" />
      <span class="font-bold">{{ t('tabs.story') }}</span>
      <UBadge
        v-if="verifyBadge"
        v-bind="verifyBadge.attrs"
        :ui="verifyBadge.ui"
        size="sm"
        class="ml-1.5"
      >
        {{ verifyBadge.label }}
      </UBadge>
      <div v-if="props.showActions" class="ms-auto flex items-center gap-2">
        <div v-if="viewMode === 'content'" class="flex items-center">
          <UTooltip :text="t('verifySection.markdownFormat')">
            <UButton
              icon="i-mdi-language-markdown"
              :variant="contentMode === 'markdown' ? 'soft' : 'ghost'"
              @click="contentMode = 'markdown'"
              class="rounded-r-none"
            />
          </UTooltip>
          <UTooltip :text="t('verifySection.plainTextFormat')">
            <UButton
              icon="i-mdi-alpha-t-box-outline"
              :variant="contentMode === 'text' ? 'soft' : 'ghost'"
              @click="contentMode = 'text'"
              class="rounded-l-none"
            />
          </UTooltip>
        </div>
        <div class="bg-border mx-0.5 h-5 w-0.5" />
        <StoryToolbar
          v-if="viewMode !== 'verify'"
          :is-generating="isGenerating"
          :has-content="!!storyStore.story.content"
          :markdown="storyStore.story.content ?? ''"
          capture-id="component-story-index"
          v-model:editing="isEditing"
          @generate="storyStore.generate()"
          @toggle-settings="$emit('toggleSettings')"
          @verify="handleVerify"
        />
        <template v-if="viewMode === 'verify'">
          <UTooltip :text="t('verifySection.closeVerify')">
            <UButton
              icon="i-lucide-x"
              variant="ghost"
              size="sm"
              @click="viewMode = 'content'"
            />
          </UTooltip>
          <UTooltip :text="t('verifySection.verifyAgain')">
            <UButton
              icon="i-lucide-rotate-ccw"
              variant="ghost"
              size="sm"
              :loading="isVerifying"
              @click="handleReverify"
            />
          </UTooltip>
          <UTooltip v-if="!isVerifyPassed" :text="t('verifySection.autoFix')">
            <UButton
              icon="i-lucide-wand-sparkles"
              variant="ghost"
              color="primary"
              size="sm"
              :loading="storyStore.currentType === 'story-fix'"
              :disabled="storyStore.currentType === 'story-fix'"
              @click="handleAutoFix"
            />
          </UTooltip>
          <UTooltip :text="t('verifySection.manualFix')">
            <UButton
              icon="i-lucide-pencil"
              variant="ghost"
              size="sm"
              @click="handleEdit"
            />
          </UTooltip>
        </template>
      </div>
    </template>

    <template #default>
      <ClientOnly>
        <div
          v-if="!storyStore.story.content && storyStore.status === 'ready'"
          class="flex min-h-full flex-col items-center justify-center gap-6 px-4 py-16"
        >
          <div class="bg-muted rounded-full p-5">
            <UIcon name="i-lucide-book-open" class="text-muted size-10" />
          </div>
          <p class="text-muted text-center">
            {{ t('verifySection.emptyHint', { title: t('tabs.story') }) }}
          </p>
          <ButtonGenerate type="story" task="generate" :label="t('storySection.generate')" />
        </div>
        <div v-else>
          <EditorText
            v-if="isEditing && storyStore.story.content"
            v-model="storyStore.story.content"
          />
          <div v-else-if="viewMode === 'verify'">
            <div
              v-if="!storyStore.verifyResult"
              class="text-muted flex items-center justify-center gap-2 py-8"
            >
              <UIcon
                v-if="isVerifying"
                name="i-lucide-loader-circle"
                class="size-5 animate-spin"
              />
              <span>{{
                isVerifying ? t('verifySection.verifying') : t('verifySection.readyToVerify')
              }}</span>
            </div>
            <template v-else>
              <UChatReasoning
                v-if="storyStore.verifyReasoning"
                :text="storyStore.verifyReasoning ?? undefined"
                defaultOpen
                :ui="{ body: 'max-h-none pt-2' }"
                class="pt-2"
              >
                <Markdown
                  :value="storyStore.verifyReasoning"
                  class="*:first:mt-0 *:last:mb-0"
                />
              </UChatReasoning>

              <div class="space-y-6 px-1 sm:px-2 pb-4 pt-3">
                <template
                  v-for="section in parsedVerifySections"
                  :key="section.heading"
                >
                  <div class="border-b border-default pb-1.5">
                    <span class="text-muted text-base font-semibold tracking-wider">{{
                      cleanHeading(section.heading)
                    }}</span>
                  </div>
                  <template v-if="section.type === 'conclusion'">
                    <div
                      v-if="getConclusionText(section)"
                      class="rounded-md border border-default border-l-4 px-4 py-3"
                      :class="conclusionBorder(section)"
                    >
                      <div class="flex items-center justify-between">
                        <span class="text-muted text-base font-medium">{{
                          t('verifySection.conclusion')
                        }}</span>
                        <span
                          class="text-base font-semibold"
                          :class="conclusionTextClass(section)"
                        >{{ getConclusionText(section) }}</span>
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <Markdown
                      :value="section.content"
                      class="*:first:mt-0 *:last:mb-0"
                    />
                  </template>
                </template>
              </div>
            </template>
          </div>
          <div v-else>
            <UChatReasoning
              v-if="stateStore.story.isReasoning"
              :text="storyStore.story.reasoning ?? undefined"
              defaultOpen
              :ui="{ body: 'max-h-none pt-2' }"
              class="pt-2"
            >
              <Markdown
                :value="storyStore.story.reasoning"
                class="*:first:mt-0 *:last:mb-0"
              />
            </UChatReasoning>
            <div
              v-if="contentMode === 'text'"
              class="whitespace-pre-wrap leading-relaxed"
            >
              {{ storyStore.story.content }}
            </div>
            <Markdown v-else :value="storyStore.story.content" />
          </div>
        </div>
      </ClientOnly>
    </template>

    <template #footer>
      <div
        v-if="isFooterVisible"
        class="mx-4 my-2 flex min-h-7 flex-wrap gap-2"
      >
        <UBadge
          v-for="custom in storyStore.story.custom"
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

<script setup lang="ts">
import { getCustomLabel } from '~/utils/customLabels'

const props = defineProps({
  settingsVisible: { type: Boolean, default: true },
  showFooter: { type: Boolean, default: undefined },
  showActions: { type: Boolean, default: true },
  showHeader: { type: Boolean, default: true },
  mode: { type: String, default: 'markdown' },
})
defineEmits(['toggleSettings'])

const { t, locale } = useI18n()

const storyStore = useStoryStore()
const stateStore = useStateStore()

const isFooterVisible = computed(() => {
  return props.showFooter !== undefined ? props.showFooter : true
})

const isGenerating = computed(() => storyStore.status === 'submitted' || storyStore.status === 'streaming')

const isVerifying = computed(() => {
  return (
    storyStore.currentType === 'story-verify' &&
    (storyStore.status === 'submitted' || storyStore.status === 'streaming')
  )
})

const isFixing = computed(() => {
  return (
    storyStore.currentType === 'story-fix' &&
    (storyStore.status === 'submitted' || storyStore.status === 'streaming')
  )
})

const isEditing = ref(false)
const contentMode = ref(props.mode)
const viewMode = ref('content')

const verifyBadge = computed(() => {
  const ct = storyStore.currentType
  const busy = storyStore.status === 'submitted' || storyStore.status === 'streaming'
  const spin = { icon: 'i-lucide-loader-circle', color: 'info' as const, variant: 'soft' as const }

  if (ct === 'story' && busy) {
    return { label: t('verifySection.generating'), attrs: { ...spin }, ui: { leadingIcon: 'animate-spin' } }
  }
  if (ct === 'story-verify' && busy) {
    return { label: t('verifySection.verifyingBadge'), attrs: { ...spin }, ui: { leadingIcon: 'animate-spin' } }
  }
  if (ct === 'story-fix' && busy) {
    return { label: t('verifySection.fixing'), attrs: { ...spin }, ui: { leadingIcon: 'animate-spin' } }
  }

  if (!storyStore.story.content) return null

  if (!storyStore.verifyResult) {
    return { label: t('verifySection.notVerified'), attrs: { color: 'neutral' as const, variant: 'soft' as const } }
  }
  if (isVerifyPassed.value) {
    return { label: t('verifySection.verified'), attrs: { color: 'success' as const, variant: 'soft' as const } }
  }
  return { label: t('verifySection.notPassed'), attrs: { color: 'warning' as const, variant: 'soft' as const } }
})

interface VerifySection {
  heading: string
  content: string
  type: 'analysis' | 'issues' | 'conclusion'
}

function detectSectionType(heading: string): VerifySection['type'] {
  if (/逐项分析/.test(heading)) return 'analysis'
  if (/问题汇总/.test(heading)) return 'issues'
  if (/校验结论/.test(heading)) return 'conclusion'
  return 'analysis'
}

function parseVerifySections(markdown: string): VerifySection[] {
  const sections: VerifySection[] = []
  const lines = markdown.split('\n')
  let currentHeading = ''
  let currentLines: string[] = []

  for (const line of lines) {
    if (line.startsWith('### ')) {
      if (currentHeading) {
        sections.push({
          heading: currentHeading,
          content: currentLines.join('\n').trim(),
          type: detectSectionType(currentHeading),
        })
      }
      currentHeading = line.slice(4).trim()
      currentLines = []
    } else {
      currentLines.push(line)
    }
  }

  if (currentHeading) {
    sections.push({
      heading: currentHeading,
      content: currentLines.join('\n').trim(),
      type: detectSectionType(currentHeading),
    })
  }

  for (const section of sections) {
    section.content = section.content.replace(/^---\s*[\n\r]/, '').replace(/[\n\r]---\s*$/, '')
  }

  return sections
}

const parsedVerifySections = computed(() => {
  return parseVerifySections(storyStore.verifyResult || '')
})

function cleanHeading(heading: string): string {
  const text = heading.replace(/[\u{1F000}-\u{1FFFF}]/gu, '').trim()
  if (/^[一二三]、/.test(text)) return text
  const labels: Record<string, string> = {
    analysis: t('verifySection.headingAnalysis'),
    issues: t('verifySection.headingIssues'),
    conclusion: t('verifySection.headingConclusion'),
  }
  return labels[detectSectionType(text)] || text
}

function getConclusionText(section: VerifySection): string {
  const match = section.content.match(/\*\*(.+?)\*\*/)
  return match?.[1]?.trim() ?? ''
}

function conclusionBorder(section: VerifySection): string {
  const text = getConclusionText(section)
  if (text === '通过') return 'border-l-success'
  if (text === '需修改') return 'border-l-warning'
  if (text === '不通过') return 'border-l-error'
  return 'border-l-default'
}

function conclusionTextClass(section: VerifySection): string {
  const text = getConclusionText(section)
  if (text === '通过') return 'text-success'
  if (text === '需修改') return 'text-warning'
  if (text === '不通过') return 'text-error'
  return 'text-default'
}

const isVerifyPassed = computed(() => {
  const conclusionSection = parsedVerifySections.value.find(s => s.type === 'conclusion')
  if (!conclusionSection) return false
  return getConclusionText(conclusionSection) === '通过'
})

watch(
  () => storyStore.currentType,
  (type) => {
    if (type === 'story') {
      viewMode.value = 'content'
    }
    if (type === 'story-fix') {
      storyStore.verifyResult = null
      storyStore.verifyReasoning = null
    }
  },
)

function handleVerify() {
  if (viewMode.value === 'verify') {
    viewMode.value = 'content'
  } else if (storyStore.verifyResult) {
    viewMode.value = 'verify'
  } else {
    viewMode.value = 'verify'
    storyStore.verify()
  }
}

function handleReverify() {
  storyStore.verifyResult = null
  storyStore.verifyReasoning = null
  storyStore.verify()
}

function handleAutoFix() {
  viewMode.value = 'content'
  contentMode.value = 'markdown'
  storyStore.fix()
}

function handleEdit() {
  viewMode.value = 'content'
  isEditing.value = true
}
</script>

<style scoped>
:deep(.comark-content p) {
  text-indent: 2em;
}
</style>
