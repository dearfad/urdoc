<template>
  <UDashboardPanel id="pages-admin-record-edit">
    <template #header>
      <UDashboardNavbar :title="formTitle">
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
      <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <ClientOnly>
          <template #fallback>
            <div class="flex min-h-60 items-center justify-center">
              <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-6 animate-spin" />
            </div>
          </template>

          <UAlert
            v-if="invalidId"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.records.notFound')"
            class="mb-6"
          >
            <template #actions>
              <UButton :label="t('admin.records.backToList')" color="error" variant="outline" size="sm" @click="goBack" />
            </template>
          </UAlert>

          <UAlert
            v-else-if="error"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.records.loadFailed')"
            :description="error?.message"
            class="mb-6"
          >
            <template #actions>
              <UButton :label="t('admin.records.backToList')" color="error" variant="outline" size="sm" @click="goBack" />
            </template>
          </UAlert>

          <div v-else-if="pending" class="flex min-h-60 items-center justify-center">
            <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-6 animate-spin" />
          </div>

          <template v-else>
            <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <h1 class="text-highlighted text-xl font-bold sm:text-2xl">{{ formTitle }}</h1>
                <p class="text-muted mt-1 text-sm">{{ formDescription }}</p>
              </div>
              <UButton
                :label="t('admin.records.backToList')"
                icon="i-lucide-arrow-left"
                color="neutral"
                variant="subtle"
                size="lg"
                class="min-h-11 shrink-0"
                @click="goBack"
              />
            </div>

            <form id="record-edit-form" class="space-y-5" @submit.prevent="onSubmit">
              <UCard :ui="{ body: 'p-4 sm:p-6' }">
                <div class="grid grid-cols-1 gap-6">
                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-file-text" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.caseSection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.caseSectionHint') }}</p>
                    <JsonEditorVue v-model="caseText" mode="text" class="min-h-48 w-full" :read-only="saving" />
                  </section>

                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-book-open" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.storySection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.storySectionHint') }}</p>
                    <UTextarea
                      v-model="storyText"
                      :placeholder="t('admin.records.storyPlaceholder')"
                      size="lg"
                      autoresize
                      :maxrows="12"
                      class="w-full"
                      :disabled="saving"
                    />
                  </section>

                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-list-checks" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.testSection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.testSectionHint') }}</p>
                    <JsonEditorVue v-model="testText" mode="text" class="min-h-48 w-full" :read-only="saving" />
                  </section>

                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-image" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.imageSection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.imageSectionHint') }}</p>
                    <div class="border-default rounded-lg border p-4">
                      <USwitch
                        v-model="avatarOn"
                        :label="t('admin.records.avatarFlag')"
                        :description="t('admin.records.avatarFlagHint')"
                        size="lg"
                        :disabled="saving"
                      />
                    </div>
                  </section>

                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-music" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.audioSection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.audioSectionHint') }}</p>
                    <div class="border-default rounded-lg border p-4">
                      <USwitch
                        v-model="songOn"
                        :label="t('admin.records.songFlag')"
                        :description="t('admin.records.songFlagHint')"
                        size="lg"
                        :disabled="saving"
                      />
                    </div>
                  </section>

                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-globe" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.publicSection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.publicSectionHint') }}</p>
                    <div class="border-default rounded-lg border p-4">
                      <USwitch
                        v-model="publicOn"
                        :label="t('admin.records.publicFlag')"
                        :description="t('admin.records.publicFlagHint')"
                        size="lg"
                        :disabled="saving"
                      />
                    </div>
                  </section>

                  <section class="space-y-3">
                    <div class="flex items-center gap-2">
                      <span class="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                        <Icon name="i-lucide-languages" class="size-4" />
                      </span>
                      <h2 class="text-highlighted font-semibold">{{ t('admin.records.languageSection') }}</h2>
                    </div>
                    <p class="text-muted text-xs">{{ t('admin.records.languageSectionHint') }}</p>
                    <div class="border-default rounded-lg border p-4">
                      <div class="flex flex-wrap items-center gap-3">
                        <RecordLanguageSelect
                          :record-id="Number(id) || 0"
                          :language="languageOn"
                          size="lg"
                          :disabled="isCreate || saving"
                          @updated="(language) => (languageOn = language)"
                        />
                        <p v-if="isCreate" class="text-muted text-xs">{{ t('admin.records.languageCreateHint') }}</p>
                      </div>
                    </div>
                  </section>
                </div>
              </UCard>

              <UCard :ui="{ body: 'p-4 sm:p-6' }">
                <button
                  type="button"
                  class="flex w-full items-center justify-between gap-3 text-left"
                  :aria-expanded="showJsonSource"
                  @click="toggleJsonSource"
                >
                  <span class="min-w-0">
                    <span class="text-highlighted block font-semibold">{{ t('admin.records.jsonSource') }}</span>
                    <span class="text-muted mt-0.5 block text-xs">{{ t('admin.records.jsonSourceHint') }}</span>
                  </span>
                  <Icon
                    name="i-lucide-chevron-down"
                    class="text-muted size-5 shrink-0 transition-transform"
                    :class="showJsonSource && 'rotate-180'"
                  />
                </button>
                <div v-if="showJsonSource" class="mt-4 space-y-3">
                  <JsonEditorVue v-model="sourceText" mode="text" class="min-h-72 w-full" :read-only="saving" />
                  <div class="flex flex-wrap items-center gap-3">
                    <UButton
                      :label="t('admin.records.applySource')"
                      icon="i-lucide-check"
                      color="primary"
                      variant="subtle"
                      size="sm"
                      :disabled="saving"
                      @click="applySource"
                    />
                    <p class="text-muted text-xs">{{ t('admin.records.jsonSourceSyncHint') }}</p>
                  </div>
                </div>
              </UCard>

              <div class="border-default flex flex-col-reverse gap-3 border-t pt-2 sm:flex-row sm:justify-end">
                <UButton
                  :label="t('common.cancel')"
                  color="neutral"
                  variant="ghost"
                  size="lg"
                  class="min-h-11"
                  :disabled="saving"
                  @click="goBack"
                />
                <UButton
                  type="submit"
                  form="record-edit-form"
                  :label="t('admin.records.save')"
                  color="primary"
                  size="lg"
                  class="min-h-11"
                  :loading="saving"
                />
              </div>
            </form>
          </template>
        </ClientOnly>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script lang="ts" setup>
import type { BreadcrumbItem } from '@nuxt/ui'
import { recordDataSchema, type AdminRecord, type RecordLanguage } from '~/types/admin'
import { getAdminErrorMessage, useUnsavedChangesGuard } from '~/composables/useAdminEditor'
import RecordLanguageSelect from './RecordLanguageSelect.vue'

definePageMeta({
  title: '编辑记录',
  middleware: 'admin',
})

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const toast = useToast()

const id = computed(() => String(route.params.id ?? ''))
const isCreate = computed(() => id.value === 'new')
const invalidId = computed(() => !isCreate.value && !/^\d+$/.test(id.value))
const listPath = computed(() => localePath('/admin/records'))

const formTitle = computed(() =>
  isCreate.value ? t('admin.records.createTitle') : t('admin.records.editTitle'),
)
const formDescription = computed(() =>
  isCreate.value ? t('admin.records.createDescription') : t('admin.records.editDescription'),
)

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
  { label: t('admin.records.title'), icon: 'i-lucide-database', to: listPath.value },
  { label: formTitle.value, icon: isCreate.value ? 'i-lucide-file-plus-2' : 'i-lucide-pencil' },
])

interface RecordSection {
  content?: unknown
  [key: string]: unknown
}

interface RecordData {
  case?: RecordSection
  story?: RecordSection
  test?: RecordSection
  image?: { avatar?: unknown; [key: string]: unknown }
  audio?: { song?: unknown; [key: string]: unknown }
  [key: string]: unknown
}

// 新建模板与 /api/records 保存时写入的 data 结构保持一致
function emptyRecordData(): RecordData {
  return {
    case: { content: {} },
    story: { content: null },
    test: { content: null },
    image: { avatar: 0 },
    audio: { song: 0 },
  }
}

function sectionToText(content: unknown): string {
  if (content === null || content === undefined) return ''
  return typeof content === 'string' ? content : JSON.stringify(content, null, 2)
}

// 分区字段即编辑源；JSON 源码折叠区是快照，应用后才回流到分区，避免逐字符重写导致光标跳动
const caseText = ref('')
const storyText = ref('')
const testText = ref('')
const avatarOn = ref(false)
const songOn = ref(false)
const publicOn = ref(false)
const languageOn = ref<RecordLanguage>('zh-CN')
const sourceText = ref('')
const showJsonSource = ref(false)
const saving = ref(false)

const { data, error, pending } = useFetch<{ record: AdminRecord }>(() => `/api/admin/records/${id.value}`, {
  key: `admin-record-${id.value}`,
  server: false,
  lazy: true,
  immediate: !isCreate.value && !invalidId.value,
})

const { markSaved } = useUnsavedChangesGuard(
  () =>
    JSON.stringify({
      caseText: caseText.value,
      storyText: storyText.value,
      testText: testText.value,
      avatarOn: avatarOn.value,
      songOn: songOn.value,
      publicOn: publicOn.value,
    }),
  () => t('admin.records.unsavedConfirm'),
)

function applyDataToSections(raw: RecordData) {
  caseText.value = sectionToText(raw.case?.content)
  // 故事为纯文本，尾部换行多为生成时残留，去掉后 autoresize 才不会撑出大片空白
  storyText.value = sectionToText(raw.story?.content).trimEnd()
  testText.value = sectionToText(raw.test?.content)
  avatarOn.value = Number(raw.image?.avatar) === 1
  songOn.value = Number(raw.audio?.song) === 1
  sourceText.value = JSON.stringify(raw, null, 2)
}

function parseSource(text: string): RecordData | null {
  try {
    const value = JSON.parse(text) as unknown
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as RecordData) : null
  } catch {
    return null
  }
}

// 分区内容可能是对象，也可能是历史遗留的字符串；解析失败时按纯文本保留，避免丢数据
function parseSectionValue(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

// 仅在详情加载完成后填充表单，并以加载结果作为未保存检测的基准
watch(
  () => data.value?.record,
  (record) => {
    applyDataToSections((record?.data ?? emptyRecordData()) as RecordData)
    publicOn.value = Boolean(record?.public)
    languageOn.value = record?.language ?? 'zh-CN'
    markSaved()
  },
  { immediate: true },
)

function toggleJsonSource() {
  if (!showJsonSource.value) {
    // 展开时刷新源码快照，确保与当前分区一致
    sourceText.value = JSON.stringify(buildData(), null, 2)
  }
  showJsonSource.value = !showJsonSource.value
}

function applySource() {
  const parsed = parseSource(sourceText.value)
  if (!parsed) {
    toast.add({ title: t('admin.records.invalidJson'), color: 'error', icon: 'i-lucide-alert-circle' })
    return
  }
  applyDataToSections(parsed)
}

// 由分区字段组装最终 data；保留源码中未展示的额外字段
function buildData(): RecordData {
  const base = parseSource(sourceText.value) ?? {}
  const caseContent = caseText.value.trim() ? parseSectionValue(caseText.value) : {}
  const testContent = testText.value.trim() ? parseSectionValue(testText.value) : null
  return {
    ...base,
    case: { ...(base.case ?? {}), content: caseContent },
    story: { ...(base.story ?? {}), content: storyText.value },
    test: { ...(base.test ?? {}), content: testContent },
    image: { ...(base.image ?? {}), avatar: avatarOn.value ? 1 : 0 },
    audio: { ...(base.audio ?? {}), song: songOn.value ? 1 : 0 },
  }
}

function goBack() {
  return navigateTo({ path: listPath.value, query: route.query })
}

async function onSubmit() {
  if (saving.value) return
  const data = buildData()
  const parsed = recordDataSchema.safeParse(data)
  if (!parsed.success) {
    toast.add({ title: t('admin.records.invalidJson'), color: 'error', icon: 'i-lucide-alert-circle' })
    return
  }

  saving.value = true
  try {
    const payload = { data: parsed.data, public: publicOn.value }
    if (isCreate.value) {
      const result = await $fetch<{ record: AdminRecord }>('/api/admin/records', { method: 'POST', body: payload })
      toast.add({
        title: t('admin.records.createSuccess', { id: result.record.id }),
        color: 'success',
        icon: 'i-lucide-circle-check',
      })
    } else {
      const result = await $fetch<{ record: AdminRecord }>(`/api/admin/records/${id.value}`, {
        method: 'PATCH',
        body: payload,
      })
      toast.add({
        title: t('admin.records.updateSuccess', { id: result.record.id }),
        color: 'success',
        icon: 'i-lucide-circle-check',
      })
    }
    markSaved()
    await goBack()
  } catch (error) {
    toast.add({
      title: t('admin.records.saveFailed'),
      description: getAdminErrorMessage(error),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    saving.value = false
  }
}
</script>
