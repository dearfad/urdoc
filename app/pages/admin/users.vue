<template>
  <UDashboardPanel id="pages-admin-users">
    <template #header>
      <UDashboardNavbar :title="t('admin.users.title')">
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
            :title="t('admin.users.loadFailed')"
            :description="error?.message"
            class="mb-6"
          />

          <template v-else>
          <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 class="text-highlighted text-xl font-bold sm:text-2xl">{{ t('admin.users.title') }}</h1>
              <p class="text-muted mt-1 text-sm">{{ t('admin.users.description') }}</p>
            </div>
            <UBadge
              :label="t('admin.users.count', { count: students.length })"
              color="primary"
              variant="subtle"
              size="lg"
              icon="i-lucide-users"
              class="w-fit shrink-0"
            />
          </div>

          <!-- 桌面端表格 -->
          <UCard class="hidden md:block" :ui="{ body: 'p-0 sm:p-0' }">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="bg-elevated/60 text-muted text-xs tracking-wider uppercase">
                  <tr>
                    <th class="px-5 py-3 font-medium">{{ t('admin.users.id') }}</th>
                    <th class="px-5 py-3 font-medium">{{ t('admin.users.name') }}</th>
                    <th class="px-5 py-3 font-medium">{{ t('admin.users.studentNumber') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-default divide-y">
                  <tr v-for="student in students" :key="student.id" class="hover:bg-elevated/40 transition-colors">
                    <td class="px-5 py-3 font-mono text-xs">#{{ student.id }}</td>
                    <td class="text-highlighted px-5 py-3 font-medium">{{ student.name }}</td>
                    <td class="px-5 py-3 font-mono text-xs">{{ student.studentNumber }}</td>
                  </tr>
                  <tr v-if="!students.length && !pending">
                    <td colspan="3" class="text-muted px-5 py-10 text-center">{{ t('admin.users.empty') }}</td>
                  </tr>
                  <tr v-if="pending">
                    <td colspan="3" class="px-5 py-10 text-center">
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
                    {{ t('admin.users.studentNumber') }}：{{ student.studentNumber }}
                  </p>
                </div>
                <span class="text-muted shrink-0 font-mono text-xs">#{{ student.id }}</span>
              </div>
            </UCard>
            <div v-if="!students.length && !pending" class="text-muted py-10 text-center">
              {{ t('admin.users.empty') }}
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
  title: '学生账户',
  middleware: 'admin',
})

const { t } = useI18n()
const localePath = useLocalePath()

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
  { label: t('admin.users.title'), icon: 'i-lucide-users', to: localePath('/admin/users') },
])

const {
  data,
  pending,
  error,
} = useFetch<{ students: { id: number; name: string; studentNumber: string }[] }>('/api/admin/students', {
  key: 'admin-students',
  server: false,
  lazy: true,
  default: () => ({ students: [] }),
})

const students = computed(() => data.value?.students ?? [])
</script>
