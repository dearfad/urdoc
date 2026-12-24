<template>
  <UDashboardPanel id="pages-admin-records">
    <template #header>
      <UDashboardNavbar :title="t('admin.records.title')">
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
      <div class="p-4 sm:p-6 lg:p-8">
        <ClientOnly>
          <template #fallback>
            <div class="flex min-h-60 items-center justify-center">
              <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-6 animate-spin" />
            </div>
          </template>

          <UAlert
            v-if="error"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.records.loadFailed')"
            :description="error?.message"
            class="mb-6"
          />

          <template v-else>
            <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 class="text-highlighted text-xl font-bold sm:text-2xl">{{ t('admin.records.title') }}</h1>
                <p class="text-muted mt-1 text-sm">{{ t('admin.records.description') }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <UBadge
                  :label="t('admin.records.count', { count: records.length })"
                  color="primary"
                  variant="subtle"
                  size="lg"
                  icon="i-lucide-database"
                  class="w-fit shrink-0"
                />
                <UDropdownMenu :items="exportItems" :content="{ align: 'end', side: 'bottom', sideOffset: 8 }">
                  <UButton
                    :label="t('admin.records.export')"
                    :aria-label="t('admin.records.export')"
                    icon="i-lucide-download"
                    trailing-icon="i-lucide-chevron-down"
                    color="neutral"
                    variant="subtle"
                    size="lg"
                    class="min-h-11 shrink-0"
                    :disabled="!records.length"
                  />
                </UDropdownMenu>
                <UButton
                  :label="t('admin.records.add')"
                  icon="i-lucide-file-plus-2"
                  color="primary"
                  size="lg"
                  class="min-h-11 shrink-0"
                  @click="openCreate"
                />
              </div>
            </div>

            <!-- 桌面端表格 -->
            <UCard class="hidden md:block" :ui="{ body: 'p-0 sm:p-0' }">
              <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                  <thead class="bg-elevated/60 text-muted text-xs tracking-wider uppercase">
                    <tr>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.id') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.case') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.story') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.test') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.avatar') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.song') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.language') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.records.public') }}</th>
                      <th class="px-3 py-3 text-right font-medium">{{ t('admin.records.actions') }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-default divide-y">
                    <tr v-for="record in records" :key="record.id" class="hover:bg-elevated/40 transition-colors">
                      <td class="px-3 py-3 font-mono text-xs">#{{ record.id }}</td>
                      <td class="px-3 py-3">
                        <Icon
                          :name="record.hasCase ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
                          :class="record.hasCase ? 'text-success' : 'text-muted'"
                          class="size-4"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <Icon
                          :name="record.hasStory ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
                          :class="record.hasStory ? 'text-success' : 'text-muted'"
                          class="size-4"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <Icon
                          :name="record.hasTest ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
                          :class="record.hasTest ? 'text-success' : 'text-muted'"
                          class="size-4"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <UBadge
                          :label="record.hasAvatar ? t('admin.records.yes') : t('admin.records.no')"
                          :color="record.hasAvatar ? 'success' : 'neutral'"
                          variant="subtle"
                          size="xs"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <UBadge
                          :label="record.hasSong ? t('admin.records.yes') : t('admin.records.no')"
                          :color="record.hasSong ? 'success' : 'neutral'"
                          variant="subtle"
                          size="xs"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <RecordLanguageSelect
                          :record-id="record.id"
                          :language="record.language"
                          @updated="(language) => updateRecordLanguage(record.id, language)"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <USwitch
                          :model-value="record.public"
                          :aria-label="`${t('admin.records.publicFlag')} #${record.id}`"
                          :disabled="togglingIds.has(record.id)"
                          size="sm"
                          @update:model-value="(value: boolean) => togglePublic(record, value)"
                        />
                      </td>
                      <td class="px-3 py-3">
                        <div class="flex justify-end gap-1">
                          <UTooltip :text="t('admin.records.edit')">
                            <UButton
                              icon="i-lucide-pencil"
                              color="neutral"
                              variant="ghost"
                              size="sm"
                              square
                              :aria-label="t('admin.records.edit')"
                              @click="openEdit(record)"
                            />
                          </UTooltip>
                          <UTooltip :text="t('admin.records.delete')">
                            <UButton
                              icon="i-lucide-trash-2"
                              color="error"
                              variant="ghost"
                              size="sm"
                              square
                              :aria-label="t('admin.records.delete')"
                              @click="deleteTarget = record"
                            />
                          </UTooltip>
                        </div>
                      </td>
                    </tr>
                    <tr v-if="!records.length && !pending">
                      <td colspan="9" class="text-muted px-5 py-10 text-center">{{ t('admin.records.empty') }}</td>
                    </tr>
                    <tr v-if="pending">
                      <td colspan="9" class="px-5 py-10 text-center">
                        <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-5 animate-spin" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </UCard>

            <!-- 移动端卡片列表 -->
            <div class="flex flex-col gap-3 md:hidden">
              <UCard v-for="record in records" :key="record.id" :ui="{ body: 'p-4 sm:p-4' }">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-highlighted font-mono text-sm font-medium">#{{ record.id }}</span>
                  <UBadge
                    :label="record.hasAvatar ? t('admin.records.avatar') : t('admin.records.no')"
                    :color="record.hasAvatar ? 'success' : 'neutral'"
                    variant="subtle"
                    size="xs"
                  />
                </div>
                <div class="mt-3 flex flex-wrap gap-2">
                  <UBadge
                    v-for="flag in recordFlags(record)"
                    :key="flag.key"
                    :label="flag.label"
                    :icon="flag.has ? 'i-lucide-check' : 'i-lucide-minus'"
                    :color="flag.has ? 'primary' : 'neutral'"
                    variant="subtle"
                    size="sm"
                  />
                </div>
                <div class="mt-3 flex flex-wrap items-center gap-3">
                  <div class="flex min-h-11 items-center gap-2">
                    <span class="text-muted text-sm">{{ t('admin.records.language') }}</span>
                    <RecordLanguageSelect
                      :record-id="record.id"
                      :language="record.language"
                      size="lg"
                      @updated="(language) => updateRecordLanguage(record.id, language)"
                    />
                  </div>
                  <USwitch
                    :model-value="record.public"
                    :label="t('admin.records.public')"
                    :aria-label="`${t('admin.records.publicFlag')} #${record.id}`"
                    :disabled="togglingIds.has(record.id)"
                    size="lg"
                    class="min-h-11"
                    @update:model-value="(value: boolean) => togglePublic(record, value)"
                  />
                </div>
                <div class="border-default mt-3 flex justify-end gap-2 border-t pt-3">
                  <UButton
                    :label="t('admin.records.edit')"
                    icon="i-lucide-pencil"
                    color="neutral"
                    variant="subtle"
                    size="lg"
                    class="min-h-11 min-w-11"
                    @click="openEdit(record)"
                  />
                  <UButton
                    :label="t('admin.records.delete')"
                    icon="i-lucide-trash-2"
                    color="error"
                    variant="subtle"
                    size="lg"
                    class="min-h-11 min-w-11"
                    @click="deleteTarget = record"
                  />
                </div>
              </UCard>
              <div v-if="!records.length && !pending" class="text-muted py-10 text-center">
                {{ t('admin.records.empty') }}
              </div>
              <div v-if="pending" class="py-10 text-center">
                <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-5 animate-spin" />
              </div>
            </div>
          </template>
        </ClientOnly>
      </div>
    </template>
  </UDashboardPanel>

  <!-- 删除确认 -->
  <UModal
    v-model:open="deleteOpen"
    :title="t('admin.records.deleteTitle')"
    :description="deleteDescription"
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer="{ close }">
      <div class="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <UButton
          :label="t('common.cancel')"
          color="neutral"
          variant="ghost"
          size="lg"
          :disabled="deleting"
          @click="close"
        />
        <UButton
          :label="t('admin.records.deleteConfirm')"
          color="error"
          size="lg"
          :loading="deleting"
          @click="confirmDelete(close)"
        />
      </div>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { BreadcrumbItem, DropdownMenuItem } from '@nuxt/ui'
import type { AdminRecord, RecordLanguage } from '~/types/admin'
import { getAdminErrorMessage } from '~/composables/useAdminEditor'
import RecordLanguageSelect from './RecordLanguageSelect.vue'

definePageMeta({
  title: '保存记录',
  middleware: 'admin',
})

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const toast = useToast()

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
  { label: t('admin.records.title'), icon: 'i-lucide-database', to: localePath('/admin/records') },
])

interface AdminRecordRow extends AdminRecord {
  hasCase: boolean
  hasStory: boolean
  hasTest: boolean
  hasAvatar: boolean
  hasSong: boolean
}

// data 列的结构与 /api/records 保存时一致，仅用于列表标记展示
interface RecordPayload {
  case?: { content?: unknown }
  story?: { content?: unknown }
  test?: { content?: unknown }
  image?: { avatar?: unknown }
  audio?: { song?: unknown }
}

const { data, pending, error, refresh } = useFetch<{ records: AdminRecord[] }>('/api/admin/records', {
  key: 'admin-records',
  server: false,
  lazy: true,
  default: () => ({ records: [] }),
})

const records = computed<AdminRecordRow[]>(() =>
  (data.value?.records ?? []).map((record) => {
    const payload = (record.data ?? {}) as RecordPayload
    return {
      id: record.id,
      data: record.data ?? {},
      public: record.public,
      language: record.language,
      hasCase: hasContent(payload.case?.content),
      hasStory: hasContent(payload.story?.content),
      hasTest: hasContent(payload.test?.content),
      hasAvatar: Number(payload.image?.avatar) === 1,
      hasSong: Number(payload.audio?.song) === 1,
    }
  }),
)

type RecordExportFormat = 'csv' | 'json' | 'sql'

// 导出菜单：CSV 便于表格软件打开，JSON 保留完整数据，SQL 可直接回填 PostgreSQL
const exportItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: t('admin.records.exportCsv'),
      description: t('admin.records.exportCsvHint'),
      icon: 'i-lucide-file-spreadsheet',
      onSelect: (event: Event) => {
        event.stopPropagation()
        exportRecords('csv')
      },
    },
    {
      label: t('admin.records.exportJson'),
      description: t('admin.records.exportJsonHint'),
      icon: 'i-lucide-file-code-2',
      onSelect: (event: Event) => {
        event.stopPropagation()
        exportRecords('json')
      },
    },
    {
      label: t('admin.records.exportSql'),
      description: t('admin.records.exportSqlHint'),
      icon: 'i-lucide-database',
      onSelect: (event: Event) => {
        event.stopPropagation()
        exportRecords('sql')
      },
    },
  ],
])

function hasContent(value: unknown): boolean {
  if (value == null) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'object') return Object.keys(value as object).length > 0
  return Boolean(value)
}

function recordFlags(record: AdminRecordRow) {
  return [
    { key: 'case', label: t('admin.records.case'), has: record.hasCase },
    { key: 'story', label: t('admin.records.story'), has: record.hasStory },
    { key: 'test', label: t('admin.records.test'), has: record.hasTest },
    { key: 'song', label: t('admin.records.song'), has: record.hasSong },
  ]
}

// 逐条切换公开状态：提交后校验服务端返回值，确认已生效才更新组件状态，失败时刷新回滚并提示
const togglingIds = ref<Set<number>>(new Set())

async function togglePublic(record: AdminRecordRow, value: boolean) {
  if (record.public === value || togglingIds.value.has(record.id)) return
  togglingIds.value = new Set(togglingIds.value).add(record.id)
  try {
    const result = await $fetch<{ record: AdminRecord }>(`/api/admin/records/${record.id}`, {
      method: 'PATCH',
      body: { public: value },
    })
    if (result.record?.public !== value) {
      throw new Error(t('admin.records.publicVerifyFailed'))
    }
    // useFetch 的 data 为浅层响应式，需整体替换才能触发列表与开关重渲染
    data.value = {
      records: (data.value?.records ?? []).map((item) =>
        item.id === record.id ? { ...item, public: value } : item,
      ),
    }
  } catch (error) {
    await refresh().catch(() => {})
    toast.add({
      title: t('admin.records.publicUpdateFailed'),
      description: getAdminErrorMessage(error) || t('admin.records.publicVerifyFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    const next = new Set(togglingIds.value)
    next.delete(record.id)
    togglingIds.value = next
  }
}

// 语言由 RecordLanguageSelect 保存成功后回调，同步 useFetch 缓存以触发列表重渲染
function updateRecordLanguage(id: number, language: RecordLanguage) {
  data.value = {
    records: (data.value?.records ?? []).map((item) => (item.id === id ? { ...item, language } : item)),
  }
}

// 新增与编辑统一进入独立页面，携带当前 query 以便返回时还原筛选状态
function openCreate() {
  return navigateTo({ path: localePath('/admin/records/new'), query: route.query })
}

function openEdit(record: AdminRecord) {
  return navigateTo({ path: localePath(`/admin/records/${record.id}`), query: route.query })
}

// 导出文件名使用本地时间，避免 UTC 日期与用户感知不一致
function exportTimestamp(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

function downloadTextFile(content: string, mime: string, extension: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `records-${exportTimestamp()}.${extension}`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

// CSV 统一加双引号，并转义内部双引号；BOM 让 Excel 正确识别中文
function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

function sqlLiteral(value: unknown): string {
  return `'${String(value ?? '').replace(/'/g, "''")}'`
}

function buildCsv(list: AdminRecord[]): string {
  const header = ['id', 'data']
  const rows = list.map((record) => [record.id, JSON.stringify(record.data ?? {})].map(csvCell).join(','))
  return `\uFEFF${[header.join(','), ...rows].join('\r\n')}`
}

function buildJson(list: AdminRecord[]): string {
  return JSON.stringify(
    list.map(({ id, data }) => ({ id, data })),
    null,
    2,
  )
}

// id 为 identity 列，导出时保留 id，并用 OVERRIDING SYSTEM VALUE 保证 SQL 可执行
function buildSql(list: AdminRecord[]): string {
  const statements = list.map((record) => {
    const data = sqlLiteral(JSON.stringify(record.data ?? {}))
    return `INSERT INTO public.records (id, data) OVERRIDING SYSTEM VALUE VALUES (${record.id}, ${data}::jsonb);`
  })
  return `-- UrDoc records export\n${statements.join('\n')}`
}

function exportRecords(format: RecordExportFormat) {
  try {
    const list = records.value
    if (!list.length) return

    const config = {
      csv: { content: buildCsv(list), mime: 'text/csv', extension: 'csv', label: 'CSV' },
      json: { content: buildJson(list), mime: 'application/json', extension: 'json', label: 'JSON' },
      sql: { content: buildSql(list), mime: 'text/plain', extension: 'sql', label: 'SQL' },
    }[format]
    downloadTextFile(config.content, config.mime, config.extension)
    toast.add({
      title: t('admin.records.exportSuccess', { format: config.label }),
      color: 'success',
      icon: 'i-lucide-circle-check',
      duration: 2000,
    })
  } catch (error) {
    toast.add({
      title: t('admin.records.exportFailed'),
      description: getAdminErrorMessage(error),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}

const deleteTarget = ref<AdminRecord | null>(null)
const deleting = ref(false)
const deleteOpen = computed({
  get: () => deleteTarget.value !== null,
  set: (open: boolean) => {
    if (!open) deleteTarget.value = null
  },
})
const deleteDescription = computed(() =>
  deleteTarget.value ? t('admin.records.deleteDescription', { id: deleteTarget.value.id }) : '',
)

async function confirmDelete(close: () => void) {
  const target = deleteTarget.value
  if (!target || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/records/${target.id}`, { method: 'DELETE' })
    toast.add({
      title: t('admin.records.deleteSuccess', { id: target.id }),
      color: 'success',
      icon: 'i-lucide-circle-check',
    })
    close()
    deleteTarget.value = null
    await refresh()
  } catch (error) {
    toast.add({
      title: t('admin.records.deleteFailed'),
      description: getAdminErrorMessage(error),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    deleting.value = false
  }
}
</script>
