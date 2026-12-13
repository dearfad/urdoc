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
            <UBadge
              :label="t('admin.records.count', { count: records.length })"
              color="primary"
              variant="subtle"
              size="lg"
              icon="i-lucide-database"
              class="w-fit shrink-0"
            />
          </div>

          <!-- 桌面端表格 -->
          <UCard class="hidden lg:block" :ui="{ body: 'p-0 sm:p-0' }">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-elevated/60 text-muted text-xs tracking-wider uppercase">
                  <tr>
                    <th class="px-5 py-3 font-medium">{{ t('admin.records.id') }}</th>
                    <th class="px-5 py-3 font-medium">{{ t('admin.records.case') }}</th>
                    <th class="px-5 py-3 font-medium">{{ t('admin.records.story') }}</th>
                    <th class="px-5 py-3 font-medium">{{ t('admin.records.test') }}</th>
                    <th class="px-5 py-3 font-medium">{{ t('admin.records.avatar') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-default divide-y">
                  <tr v-for="record in records" :key="record.id" class="hover:bg-elevated/40 transition-colors">
                    <td class="px-5 py-3 font-mono text-xs">#{{ record.id }}</td>
                    <td class="px-5 py-3">
                      <Icon
                        :name="record.hasCase ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
                        :class="record.hasCase ? 'text-success' : 'text-muted'"
                        class="size-4"
                      />
                    </td>
                    <td class="px-5 py-3">
                      <Icon
                        :name="record.hasStory ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
                        :class="record.hasStory ? 'text-success' : 'text-muted'"
                        class="size-4"
                      />
                    </td>
                    <td class="px-5 py-3">
                      <Icon
                        :name="record.hasTest ? 'i-lucide-circle-check' : 'i-lucide-circle-dashed'"
                        :class="record.hasTest ? 'text-success' : 'text-muted'"
                        class="size-4"
                      />
                    </td>
                    <td class="px-5 py-3">
                      <UBadge
                        :label="record.hasAvatar ? t('admin.records.yes') : t('admin.records.no')"
                        :color="record.hasAvatar ? 'success' : 'neutral'"
                        variant="subtle"
                        size="xs"
                      />
                    </td>
                  </tr>
                  <tr v-if="!records.length && !pending">
                    <td colspan="5" class="text-muted px-5 py-10 text-center">{{ t('admin.records.empty') }}</td>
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
          <div class="flex flex-col gap-3 lg:hidden">
            <UCard
              v-for="record in records"
              :key="record.id"
              :ui="{ body: 'p-4 sm:p-4' }"
            >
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
</template>

<script lang="ts" setup>
import type { BreadcrumbItem } from '@nuxt/ui'

definePageMeta({
  title: '保存记录',
  middleware: 'admin',
})

const { t } = useI18n()
const localePath = useLocalePath()

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
  { label: t('admin.records.title'), icon: 'i-lucide-database', to: localePath('/admin/records') },
])

interface AdminRecordRow {
  id: number
  hasCase: boolean
  hasStory: boolean
  hasTest: boolean
  hasAvatar: boolean
}

const {
  data,
  pending,
  error,
} = useFetch<{ records: { id: number; data: Record<string, any> }[] }>('/api/records', {
  key: 'admin-records',
  server: false,
  lazy: true,
  default: () => ({ records: [] }),
})

function hasContent(value: unknown): boolean {
  if (value == null) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (typeof value === 'object') return Object.keys(value as object).length > 0
  return Boolean(value)
}

const records = computed<AdminRecordRow[]>(() =>
  (data.value?.records ?? []).map((row) => {
    const payload = row.data ?? {}
    const caseContent = payload.case?.content
    return {
      id: row.id,
      hasCase: hasContent(caseContent),
      hasStory: hasContent(payload.story?.content),
      hasTest: hasContent(payload.test?.content),
      hasAvatar: Number(payload.image?.avatar) === 1,
    }
  }),
)

function recordFlags(record: AdminRecordRow) {
  return [
    { key: 'case', label: t('admin.records.case'), has: record.hasCase },
    { key: 'story', label: t('admin.records.story'), has: record.hasStory },
    { key: 'test', label: t('admin.records.test'), has: record.hasTest },
  ]
}
</script>
