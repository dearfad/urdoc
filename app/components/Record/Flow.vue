<template>
  <section
    class="border-default bg-elevated/40 w-full max-w-full min-w-0 shrink-0 overflow-x-clip rounded-xl border px-3 py-2.5 shadow-sm"
  >
    <div class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <div class="flex min-w-0 items-center gap-2">
        <UIcon name="i-lucide-workflow" class="text-primary size-4" />
        <h2 class="text-highlighted text-xs font-semibold tracking-wide">{{ t('flow.title') }}</h2>
        <UBadge
          :label="record.id === 0 ? t('flow.newRecordBadge') : t('flow.recordId', { id: record.id })"
          :color="record.id === 0 ? 'neutral' : 'primary'"
          variant="subtle"
          size="xs"
        />
        <span class="text-muted text-[11px] sm:hidden">{{ t('flow.hintMobile') }}</span>
        <span class="text-muted hidden text-[11px] sm:inline">{{ t('flow.hintDesktop') }}</span>
      </div>
      <div class="ms-auto flex flex-wrap items-center justify-end gap-2">
        <span v-if="staleCount" class="text-warning flex items-center gap-1 text-[11px]">
          <UIcon name="i-lucide-triangle-alert" class="size-3.5" />
          {{ t('flow.stale', { count: staleCount }) }}
        </span>
        <span :title="t('flow.newRecordHint')" class="inline-flex">
          <UButton
            icon="i-lucide-file-plus"
            :label="t('flow.newRecord')"
            size="xs"
            variant="ghost"
            color="neutral"
            @click="handleNew"
          />
        </span>
        <span :title="t('flow.readHint')" class="inline-flex">
          <UButton
            icon="i-lucide-download"
            :label="t('flow.read')"
            size="xs"
            variant="ghost"
            color="neutral"
            :loading="isReading"
            @click="handleRead"
          />
        </span>
        <span
          :title="
            !canManage
              ? t('flow.saveTeacherOnly')
              : record.id === 0
                ? t('flow.saveHint')
                : t('flow.saveOverwriteHint', { id: record.id })
          "
          class="inline-flex"
        >
          <UButton
            icon="i-lucide-save"
            :label="t('flow.save')"
            size="xs"
            variant="ghost"
            :color="canManage ? 'primary' : 'neutral'"
            :disabled="!canManage || !canSave || isGenerating"
            :loading="isSaving"
            @click="handleSave"
          />
        </span>
        <UButton
          icon="i-lucide-rotate-ccw"
          :label="t('flow.restoreDefault')"
          size="xs"
          variant="ghost"
          color="neutral"
          @click="record.restoreDefaultOrder()"
        />
        <UButton
          icon="i-lucide-trash-2"
          :label="t('flow.clearRecords')"
          size="xs"
          variant="ghost"
          color="error"
          :disabled="isGenerating"
          @click="isResetOpen = true"
        />
      </div>
    </div>

    <VueDraggable
      v-model="draggableOrder"
      :animation="180"
      ghost-class="opacity-40"
      class="flex w-full min-w-0 flex-wrap items-center gap-1.5"
    >
      <div v-for="(node, i) in record.nodes" :key="node.key" class="min-w-0 grow basis-36 sm:grow-0 sm:basis-44">
        <UTooltip :text="t('flow.tooltip', { hint: nodeHint(node) })">
          <NuxtLink
            :to="localePath(node.to)"
            :aria-label="t('flow.enterNode', { label: stepLabels[node.key] })"
            class="group flex w-full min-w-0 cursor-pointer items-center gap-1 rounded-lg border px-1.5 py-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm sm:gap-1.5 sm:px-2"
            :class="nodeClass(node)"
          >
            <UIcon
              name="i-lucide-grip-vertical"
              class="text-muted hidden size-3 shrink-0 cursor-grab active:cursor-grabbing sm:block"
            />
            <span class="text-muted shrink-0 font-mono text-[10px] tabular-nums">
              {{ String(i + 1).padStart(2, '0') }}
            </span>
            <UIcon :name="node.icon" class="size-3.5 shrink-0" />
            <span class="min-w-0 flex-1 truncate text-xs font-medium">{{ stepLabels[node.key] }}</span>
            <span class="size-1.5 shrink-0 rounded-full" :class="dotClass(node)" />
            <UIcon v-if="node.needsRegenerate" name="i-lucide-refresh-cw" class="text-warning size-3 shrink-0" />
            <UIcon
              name="i-lucide-arrow-up-right"
              class="text-muted group-hover:text-primary size-3.5 shrink-0 transition-colors"
            />
          </NuxtLink>
        </UTooltip>
      </div>
    </VueDraggable>
  </section>

  <UModal
    v-model:open="isReadOpen"
    :title="t('flow.readTitle')"
    :description="t('flow.readDescription')"
    :ui="{ footer: 'justify-end' }"
  >
    <template #body>
      <div v-if="records.length" class="max-h-72 space-y-1 overflow-y-auto">
        <button
          v-for="row in records"
          :key="row.id"
          type="button"
          class="border-default hover:bg-elevated flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors"
          :class="
            selectedRecordId === row.id
              ? 'border-primary bg-primary/5 ring-primary/30 ring-1'
              : 'bg-default'
          "
          @click="selectedRecordId = row.id"
        >
          <UIcon name="i-lucide-file-text" class="text-muted size-4 shrink-0" />
          <span class="min-w-0 flex-1">
            <span class="text-highlighted block truncate text-xs font-medium">
              {{ t('flow.recordId', { id: row.id }) }}
            </span>
            <span class="text-muted block truncate text-[11px]">{{ recordPreview(row) }}</span>
          </span>
          <UIcon
            v-if="selectedRecordId === row.id"
            name="i-lucide-circle-check"
            class="text-primary size-4 shrink-0"
          />
        </button>
      </div>
      <p v-else class="text-muted text-sm">{{ t('flow.readEmpty') }}</p>
    </template>
    <template #footer="{ close }">
      <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="close" />
      <UButton
        :label="t('flow.readConfirm')"
        icon="i-lucide-download"
        color="primary"
        :disabled="selectedRecordId === null"
        @click="handleConfirmRead(close)"
      />
    </template>
  </UModal>

  <UModal
    v-model:open="isResetOpen"
    :title="t('flow.clearTitle')"
    :description="t('flow.clearDescription')"
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer="{ close }">
      <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="close" />
      <UButton :label="t('flow.confirmClear')" icon="i-lucide-trash-2" color="error" @click="handleReset" />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { VueDraggable } from 'vue-draggable-plus'
import { blobToJpegBase64, revokeObjectUrl } from '~/utils/image'
import { orderCaseContent } from '~/types/case'
import type { CaseContent } from '~/types/case'
import type { RecordFlowNode, RecordStepKey } from '~/types/record'
import type { Test } from '~/types/test'

type SavedRecord = {
  id: number
  data: {
    case?: { content?: CaseContent | null }
    story?: { content?: string | null }
    test?: { content?: Test['content'] }
    image?: { avatar?: number }
  } | null
}

const { t } = useI18n()
const localePath = useLocalePath()
const toast = useToast()

const record = useRecordStore()
const route = useRoute()
const caseStore = useCaseStore()
const storyStore = useStoryStore()
const testStore = useTestStore()
const imageStore = useImageStore()
const { session, loggedIn } = useUserSession()

// 教师与管理员均拥有保存记录的权限
const canManage = computed(() => {
  const role = session.value?.user?.role
  return loggedIn.value && (role === 'teacher' || role === 'admin')
})
const hasCaseContent = computed(() => {
  const content = caseStore.case.content
  return !!content && Object.keys(content).length > 0
})
const hasStoryContent = computed(() => !!storyStore.story.content?.trim())
const hasTestContent = computed(() => {
  const content = testStore.test.content
  if (!content) return false
  return typeof content === 'string' ? !!content.trim() : Object.keys(content).length > 0
})
const hasAvatar = computed(() => !!imageStore.faceImages[0]?.url)
const canSave = computed(() => hasCaseContent.value || hasStoryContent.value || hasTestContent.value || hasAvatar.value)
const isReading = ref(false)
const isSaving = ref(false)
const isReadOpen = ref(false)
const records = ref<SavedRecord[]>([])
const selectedRecordId = ref<number | null>(null)

function errorMessage(error: any, fallback: string): string {
  return error?.data?.statusMessage || error?.data?.message || error?.statusMessage || fallback
}

// 列表摘要优先展示病例主诉，其次故事开头，最后退回字段名
function recordPreview(row: SavedRecord): string {
  const content = row.data?.case?.content
  if (content && typeof content === 'object') {
    const summary = content['主诉'] ?? content['姓名']
    if (typeof summary === 'string' && summary.trim()) return summary.slice(0, 60)
    const keys = Object.keys(content)
    if (keys.length) return keys.slice(0, 5).join('、')
  }
  const story = row.data?.story?.content
  if (typeof story === 'string' && story.trim()) return story.slice(0, 60)
  return t('flow.recordNoPreview')
}

async function handleRead() {
  isReading.value = true
  try {
    const response = await $fetch<{ records: SavedRecord[] }>('/api/records')
    records.value = response.records
    selectedRecordId.value = null
    isReadOpen.value = true
  } catch (error: any) {
    toast.add({
      title: errorMessage(error, t('flow.readFailed')),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    isReading.value = false
  }
}

function handleConfirmRead(close: () => void) {
  const row = records.value.find((item) => item.id === selectedRecordId.value)
  if (!row) {
    toast.add({ title: t('flow.readEmpty'), color: 'warning', icon: 'i-lucide-info' })
    return
  }
  const caseContent = row.data?.case?.content
  const storyContent = row.data?.story?.content
  const testContent = row.data?.test?.content
  const hasCase = !!caseContent && typeof caseContent === 'object' && Object.keys(caseContent).length > 0
  const hasStory = typeof storyContent === 'string' && storyContent.trim().length > 0
  const hasTest =
    !!testContent &&
    (typeof testContent === 'string' ? testContent.trim().length > 0 : Object.keys(testContent).length > 0)
  // 头像只存 1/0 标记；Data API 可能把 jsonb 里的数字转成字符串，统一按数字比较
  const hasSavedAvatar = Number(row.data?.image?.avatar) === 1
  if (!hasCase && !hasStory && !hasTest && !hasSavedAvatar) {
    toast.add({ title: t('flow.readEmpty'), color: 'warning', icon: 'i-lucide-info' })
    return
  }
  caseStore.case.content = hasCase ? orderCaseContent(caseContent) : null
  storyStore.story.content = hasStory ? (storyContent as string) : null
  testStore.test.content = hasTest ? testContent : null
  // 先释放当前内存里的 blob: URL，再写入历史头像链接
  imageStore.faceOriginalUrls.forEach(revokeObjectUrl)
  imageStore.faceOriginalUrls = hasSavedAvatar ? [`/api/blob/records/${row.id}/avatar.jpg`] : []
  record.setId(row.id)
  close()
  toast.add({ title: t('flow.readSuccess', { id: row.id }), color: 'success', icon: 'i-lucide-circle-check' })
}

function handleNew() {
  record.setId(0)
  toast.add({ title: t('flow.newRecordSuccess'), color: 'success', icon: 'i-lucide-file-plus' })
}

async function handleSave() {
  if (!canManage.value || !canSave.value) return
  const avatarUrl = imageStore.faceImages[0]?.url ?? null
  const content = caseStore.case.content ?? {}
  const storyContent = storyStore.story.content
  const testContent = testStore.test.content ?? null
  isSaving.value = true
  try {
    // 头像二进制统一转成纯 base64 走 JSON：multipart 的部分运行时会按 UTF-8 文本解析文件字节，
    // 把 0xFF 等非法字节替换成 U+FFFD，存进 Blob 后图片就永久损坏了。
    let avatarBase64: string | null = null
    if (avatarUrl) {
      const res = await fetch(avatarUrl)
      if (!res.ok) throw new Error('头像读取失败，请重新生成')
      avatarBase64 = await blobToJpegBase64(await res.blob())
    }
    const response = await $fetch<{ id: number }>('/api/records', {
      method: 'POST',
      body: {
        id: record.id,
        case: content,
        story: storyContent ?? null,
        test: testContent,
        avatar: avatarBase64,
      },
    })
    record.setId(response.id)
    toast.add({ title: t('flow.saveSuccess', { id: response.id }), color: 'success', icon: 'i-lucide-circle-check' })
  } catch (error: any) {
    toast.add({
      title: errorMessage(error, t('flow.saveFailed')),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    isSaving.value = false
  }
}

// 节点文案来自共享的步骤元数据（中文），仅在显示层按当前语言映射
const stepLabels = computed<Record<RecordStepKey, string>>(() => ({
  case: t('sidebar.generateCase'),
  story: t('sidebar.writeStory'),
  test: t('sidebar.testTheory'),
  act: t('sidebar.interactivePractice'),
  rate: t('sidebar.evaluateAbility'),
  image: t('sidebar.imageCreation'),
  video: t('sidebar.videoRendering'),
  audio: t('sidebar.audioSynthesis'),
}))

const stepDescriptions = computed<Record<RecordStepKey, string>>(() => ({
  case: t('flow.descCase'),
  story: t('flow.descStory'),
  test: t('flow.descTest'),
  act: t('flow.descAct'),
  rate: t('flow.descRate'),
  image: t('flow.descImage'),
  video: t('flow.descVideo'),
  audio: t('flow.descAudio'),
}))

// 拖拽结果写回全局顺序；store 内部校验八项完整后才接受
const draggableOrder = computed({
  get: () => [...record.order],
  set: (next: RecordStepKey[]) => record.setOrder(next),
})

const staleCount = computed(() => record.nodes.filter((node) => node.needsRegenerate).length)

// 生成中禁止清空，避免流式结果在清空后继续写回
const isGenerating = computed(() => record.nodes.some((node) => node.isGenerating))
const isResetOpen = ref(false)

function handleReset() {
  record.reset({ clearInputs: true })
  isResetOpen.value = false
}

function nodeClass(node: RecordFlowNode): string {
  const classes: string[] = []
  if (node.needsRegenerate) classes.push('border-warning/60 bg-warning/10')
  else if (node.isGenerating) classes.push('border-info/50 bg-info/5')
  else if (node.hasContent) classes.push('border-success/40 bg-success/5')
  else classes.push('border-default bg-default')
  if (route.path === localePath(node.to)) classes.push('ring-2 ring-primary/40 shadow-sm')
  return classes.join(' ')
}

function dotClass(node: RecordFlowNode): string {
  if (node.needsRegenerate) return 'bg-warning'
  if (node.isGenerating) return 'bg-info animate-pulse'
  if (node.hasContent) return 'bg-success'
  return 'bg-accented'
}

function nodeHint(node: RecordFlowNode): string {
  const label = stepLabels.value[node.key]
  if (node.needsRegenerate) return t('flow.hintStale', { label })
  if (node.isGenerating) return t('flow.hintGenerating', { label })
  if (node.hasContent) return t('flow.hintDone', { label, description: stepDescriptions.value[node.key] })
  return t('flow.hintEmpty', { label })
}
</script>
