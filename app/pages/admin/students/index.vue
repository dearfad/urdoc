<template>
  <UDashboardPanel id="pages-admin-students">
    <template #header>
      <UDashboardNavbar :title="t('admin.students.title')">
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
            :title="t('admin.students.loadFailed')"
            :description="error?.message"
            class="mb-6"
          />

          <template v-else>
            <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 class="text-highlighted text-xl font-bold sm:text-2xl">{{ t('admin.students.title') }}</h1>
                <p class="text-muted mt-1 text-sm">{{ t('admin.students.description') }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <UBadge
                  :label="t('admin.students.count', { count: students.length })"
                  color="primary"
                  variant="subtle"
                  size="lg"
                  icon="i-lucide-users"
                  class="w-fit shrink-0"
                />
                <UDropdownMenu :items="exportItems" :content="{ align: 'end', side: 'bottom', sideOffset: 8 }">
                  <UButton
                    :label="t('admin.students.export')"
                    :aria-label="t('admin.students.export')"
                    icon="i-lucide-download"
                    trailing-icon="i-lucide-chevron-down"
                    color="neutral"
                    variant="subtle"
                    size="lg"
                    class="min-h-11 shrink-0"
                    :disabled="!students.length"
                  />
                </UDropdownMenu>
                <UButton
                  :label="t('admin.students.add')"
                  icon="i-lucide-user-plus"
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
                      <th class="px-3 py-3 font-medium">{{ t('admin.students.id') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.students.name') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.students.studentNumber') }}</th>
                      <th class="px-3 py-3 font-medium">{{ t('admin.students.data') }}</th>
                      <th class="px-3 py-3 text-right font-medium">{{ t('admin.students.actions') }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-default divide-y">
                    <tr v-for="student in students" :key="student.id" class="hover:bg-elevated/40 transition-colors">
                      <td class="px-3 py-3 font-mono text-xs">#{{ student.id }}</td>
                      <td class="text-highlighted px-3 py-3 font-medium">{{ student.name }}</td>
                      <td class="px-3 py-3 font-mono text-xs">{{ student.studentNumber }}</td>
                      <td class="text-muted max-w-40 px-3 py-3 truncate font-mono text-xs" :title="formatData(student.data)">
                        {{ formatData(student.data) }}
                      </td>
                      <td class="px-3 py-3">
                        <div class="flex justify-end gap-1">
                          <UTooltip :text="t('admin.students.edit')">
                            <UButton
                              icon="i-lucide-pencil"
                              color="neutral"
                              variant="ghost"
                              size="sm"
                              square
                              :aria-label="t('admin.students.edit')"
                              @click="openEdit(student)"
                            />
                          </UTooltip>
                          <UTooltip :text="t('admin.students.delete')">
                            <UButton
                              icon="i-lucide-trash-2"
                              color="error"
                              variant="ghost"
                              size="sm"
                              square
                              :aria-label="t('admin.students.delete')"
                              @click="deleteTarget = student"
                            />
                          </UTooltip>
                        </div>
                      </td>
                    </tr>
                    <tr v-if="!students.length && !pending">
                      <td colspan="5" class="text-muted px-5 py-10 text-center">{{ t('admin.students.empty') }}</td>
                    </tr>
                    <tr v-if="pending">
                      <td colspan="5" class="px-5 py-10 text-center">
                        <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-5 animate-spin" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </UCard>

            <!-- 移动端卡片列表 -->
            <div class="flex flex-col gap-3 md:hidden">
              <UCard
                v-for="student in students"
                :key="student.id"
                :ui="{ body: 'p-4 sm:p-4' }"
              >
                <div class="flex items-center gap-3">
                  <div class="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                    <Icon name="i-lucide-user" class="size-5" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="text-highlighted truncate font-medium">{{ student.name }}</p>
                    <p class="text-muted mt-0.5 truncate font-mono text-xs">
                      {{ t('admin.students.studentNumber') }}：{{ student.studentNumber }}
                    </p>
                  </div>
                  <span class="text-muted shrink-0 font-mono text-xs">#{{ student.id }}</span>
                </div>
                <p class="text-muted mt-2 truncate font-mono text-xs" :title="formatData(student.data)">
                  {{ t('admin.students.data') }}：{{ formatData(student.data) }}
                </p>
                <div class="border-default mt-3 flex justify-end gap-2 border-t pt-3">
                  <UButton
                    :label="t('admin.students.edit')"
                    icon="i-lucide-pencil"
                    color="neutral"
                    variant="subtle"
                    size="lg"
                    class="min-h-11 min-w-11"
                    @click="openEdit(student)"
                  />
                  <UButton
                    :label="t('admin.students.delete')"
                    icon="i-lucide-trash-2"
                    color="error"
                    variant="subtle"
                    size="lg"
                    class="min-h-11 min-w-11"
                    @click="deleteTarget = student"
                  />
                </div>
              </UCard>
              <div v-if="!students.length && !pending" class="text-muted py-10 text-center">
                {{ t('admin.students.empty') }}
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
    :title="t('admin.students.deleteTitle')"
    :description="deleteDescription"
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer="{ close }">
      <div class="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <UButton :label="t('common.cancel')" color="neutral" variant="ghost" size="lg" :disabled="deleting" @click="close" />
        <UButton
          :label="t('admin.students.deleteConfirm')"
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
import type { AdminStudent } from '~/types/admin'
import { getAdminErrorMessage } from '~/composables/useAdminEditor'

definePageMeta({
  title: '学生账户',
  middleware: 'admin',
})

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const toast = useToast()

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
  { label: t('admin.students.title'), icon: 'i-lucide-users', to: localePath('/admin/students') },
])

const { data, pending, error, refresh } = useFetch<{ students: AdminStudent[] }>('/api/admin/students', {
  key: 'admin-students',
  server: false,
  lazy: true,
  default: () => ({ students: [] }),
})

const students = computed(() => data.value?.students ?? [])

type StudentExportFormat = 'csv' | 'json' | 'sql'

// 导出菜单：CSV 便于表格软件打开，JSON 保留完整数据，SQL 可直接回填 PostgreSQL
const exportItems = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: t('admin.students.exportCsv'),
      description: t('admin.students.exportCsvHint'),
      icon: 'i-lucide-file-spreadsheet',
      onSelect: (event: Event) => {
        event.stopPropagation()
        exportStudents('csv')
      },
    },
    {
      label: t('admin.students.exportJson'),
      description: t('admin.students.exportJsonHint'),
      icon: 'i-lucide-file-code-2',
      onSelect: (event: Event) => {
        event.stopPropagation()
        exportStudents('json')
      },
    },
    {
      label: t('admin.students.exportSql'),
      description: t('admin.students.exportSqlHint'),
      icon: 'i-lucide-database',
      onSelect: (event: Event) => {
        event.stopPropagation()
        exportStudents('sql')
      },
    },
  ],
])

// 列表展示：data 压缩成单行 JSON
function formatData(value: Record<string, unknown>): string {
  const json = JSON.stringify(value ?? {})
  return json && json !== '{}' ? json : '{}'
}

// 新增与编辑统一进入独立页面，携带当前 query 以便返回时还原筛选状态
function openCreate() {
  return navigateTo({ path: localePath('/admin/students/new'), query: route.query })
}

function openEdit(student: AdminStudent) {
  return navigateTo({ path: localePath(`/admin/students/${student.id}`), query: route.query })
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
  anchor.download = `students-${exportTimestamp()}.${extension}`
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

function buildCsv(list: AdminStudent[]): string {
  const header = ['id', 'name', 'student_number', 'data']
  const rows = list.map((student) =>
    [student.id, student.name, student.studentNumber, JSON.stringify(student.data ?? {})].map(csvCell).join(','),
  )
  return `\uFEFF${[header.join(','), ...rows].join('\r\n')}`
}

function buildJson(list: AdminStudent[]): string {
  return JSON.stringify(
    list.map(({ id, name, studentNumber, data }) => ({ id, name, studentNumber, data })),
    null,
    2,
  )
}

// id 为 identity 列，导出时保留 id，并用 OVERRIDING SYSTEM VALUE 保证 SQL 可执行
function buildSql(list: AdminStudent[]): string {
  const statements = list.map((student) => {
    const data = sqlLiteral(JSON.stringify(student.data ?? {}))
    return `INSERT INTO public.students (id, name, student_number, data) OVERRIDING SYSTEM VALUE VALUES (${student.id}, ${sqlLiteral(student.name)}, ${sqlLiteral(student.studentNumber)}, ${data}::jsonb);`
  })
  return `-- UrDoc students export\n${statements.join('\n')}`
}

function exportStudents(format: StudentExportFormat) {
  try {
    const list = students.value
    if (!list.length) return

    const config = {
      csv: { content: buildCsv(list), mime: 'text/csv', extension: 'csv', label: 'CSV' },
      json: { content: buildJson(list), mime: 'application/json', extension: 'json', label: 'JSON' },
      sql: { content: buildSql(list), mime: 'text/plain', extension: 'sql', label: 'SQL' },
    }[format]
    downloadTextFile(config.content, config.mime, config.extension)
    toast.add({
      title: t('admin.students.exportSuccess', { format: config.label }),
      color: 'success',
      icon: 'i-lucide-circle-check',
      duration: 2000,
    })
  } catch (error) {
    toast.add({
      title: t('admin.students.exportFailed'),
      description: getAdminErrorMessage(error),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}

const deleteTarget = ref<AdminStudent | null>(null)
const deleting = ref(false)
const deleteOpen = computed({
  get: () => deleteTarget.value !== null,
  set: (open: boolean) => {
    if (!open) deleteTarget.value = null
  },
})
const deleteDescription = computed(() =>
  deleteTarget.value ? t('admin.students.deleteDescription', { name: deleteTarget.value.name }) : '',
)

async function confirmDelete(close: () => void) {
  const target = deleteTarget.value
  if (!target || deleting.value) return
  deleting.value = true
  try {
    await $fetch(`/api/admin/students/${target.id}`, { method: 'DELETE' })
    toast.add({
      title: t('admin.students.deleteSuccess', { name: target.name }),
      color: 'success',
      icon: 'i-lucide-circle-check',
    })
    close()
    deleteTarget.value = null
    await refresh()
  } catch (error) {
    toast.add({
      title: t('admin.students.deleteFailed'),
      description: getAdminErrorMessage(error),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    deleting.value = false
  }
}
</script>
