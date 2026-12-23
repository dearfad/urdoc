<template>
  <UDashboardPanel id="pages-admin-index">
    <template #header>
      <UDashboardNavbar :title="t('admin.title')">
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
        <!-- 欢迎横幅 -->
        <section
          class="animate-rise relative overflow-hidden rounded-2xl border border-muted bg-elevated/40 px-5 py-7 sm:px-8 sm:py-9"
          style="animation-delay: 0.02s"
        >
          <div class="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-warning/15 blur-3xl"></div>
          <div class="pointer-events-none absolute -bottom-28 left-1/4 size-56 rounded-full bg-primary/10 blur-3xl"></div>

          <div class="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 items-center gap-4 sm:gap-5">
              <div
                class="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-warning to-warning/70 shadow-lg shadow-warning/20 sm:size-20"
              >
                <Icon name="i-lucide-shield-check" class="size-8 text-white sm:size-10" />
              </div>
              <div class="min-w-0">
                <p class="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-warning uppercase">
                  <Icon name="i-lucide-shield" class="size-3.5" />
                  {{ t('admin.heroEyebrow') }}
                </p>
                <h1 class="text-highlighted text-2xl font-bold tracking-tight sm:text-3xl">{{ t('admin.heroTitle') }}</h1>
                <p class="text-muted mt-2 max-w-xl text-sm leading-relaxed sm:text-base">
                  {{ t('admin.heroDescription') }}
                </p>
              </div>
            </div>

            <div class="flex shrink-0 flex-col gap-2">
              <span class="text-muted text-xs">{{ t('admin.roleLabel') }}</span>
              <UBadge :label="t('admin.roleAdmin')" color="warning" variant="subtle" icon="i-lucide-user-shield" size="lg" />
            </div>
          </div>
        </section>

        <!-- 数据库保活 -->
        <UCard class="animate-rise mt-6" :ui="{ header: 'p-0 sm:p-0', body: 'p-5 sm:p-5' }" style="animation-delay: 0.06s">
          <template #header>
            <div class="flex flex-col gap-3 bg-elevated/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3">
                <div
                  class="flex size-10 shrink-0 items-center justify-center rounded-lg"
                  :class="keepalive && isKeepaliveStale ? 'bg-error/15 text-error' : 'bg-success/15 text-success'"
                >
                  <Icon
                    :name="keepalive && isKeepaliveStale ? 'i-lucide-database-zap' : 'i-lucide-database-backup'"
                    class="size-5"
                  />
                </div>
                <div class="min-w-0">
                  <h3 class="text-base font-semibold leading-tight">{{ t('admin.keepalive.title') }}</h3>
                  <p class="text-xs text-muted">{{ t('admin.keepalive.description') }}</p>
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-end gap-2">
                <UButton
                  :label="t('admin.keepalive.refresh')"
                  icon="i-lucide-refresh-cw"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  class="min-h-11"
                  :loading="keepalivePending"
                  @click="refreshKeepalive"
                />
                <UButton
                  :label="t('admin.keepalive.pingNow')"
                  icon="i-lucide-database-zap"
                  color="primary"
                  variant="soft"
                  size="sm"
                  class="min-h-11"
                  :loading="keepalivePinging"
                  :disabled="keepalivePinging"
                  @click="handleKeepalivePing"
                />
              </div>
            </div>
          </template>

          <UAlert
            v-if="keepaliveError"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.keepalive.loadFailed')"
          />
          <div v-else-if="keepalive && isKeepaliveStale" class="border-error/40 bg-error/10 rounded-lg border p-4">
            <p class="text-error flex items-center gap-2 text-sm font-bold">
              <Icon name="i-lucide-triangle-alert" class="size-5 shrink-0" />
              {{ t('admin.keepalive.staleWarning') }}
            </p>
            <p class="text-error mt-2 text-base font-bold tabular-nums">
              {{ t('admin.keepalive.lastAccess') }}: {{ formatKeepaliveTime(keepalive?.pingedAt ?? null) }}
            </p>
          </div>
          <div v-else-if="keepalive" class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0">
              <p class="text-muted text-xs">{{ t('admin.keepalive.lastAccess') }}</p>
              <p class="text-highlighted mt-1 text-lg font-semibold tabular-nums">
                {{ formatKeepaliveTime(keepalive.pingedAt) }}
              </p>
            </div>
            <UBadge :label="t('admin.keepalive.healthy')" color="success" variant="subtle" icon="i-lucide-shield-check" size="lg" />
          </div>
          <div v-else class="text-muted flex items-center gap-2 py-4 text-sm">
            <Icon name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ t('admin.keepalive.loading') }}…
          </div>
          <p v-if="keepalive?.checkedAt && !keepaliveError" class="text-muted mt-4 text-xs">
            {{ t('admin.keepalive.checkedAt') }}: {{ formatKeepaliveTime(keepalive.checkedAt) }}
          </p>
        </UCard>

        <!-- 管理入口 -->
        <section class="animate-rise mt-6" style="animation-delay: 0.1s">
          <h2 class="text-highlighted flex items-center gap-2 text-lg font-semibold">
            <Icon name="i-lucide-layout-grid" class="text-primary size-5" />
            {{ t('admin.sections.users') }}
          </h2>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <NuxtLink
              v-for="entry in entries"
              :key="entry.to"
              :to="entry.to"
              class="group border-default bg-elevated/30 hover:border-primary/40 hover:bg-elevated relative flex min-h-16 items-center gap-3 overflow-hidden rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <span class="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Icon :name="entry.icon" class="size-5" />
              </span>
              <div class="min-w-0">
                <p class="text-highlighted truncate text-sm font-medium">{{ entry.label }}</p>
                <p class="text-muted truncate text-xs">{{ entry.description }}</p>
              </div>
              <Icon
                name="i-lucide-arrow-up-right"
                class="text-muted ml-auto size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
              />
            </NuxtLink>
          </div>
        </section>

        <!-- 使用统计 -->
        <UCard
          class="animate-rise mt-6"
          :ui="{ header: 'p-0 sm:p-0', body: 'p-5 sm:p-5' }"
          style="animation-delay: 0.13s"
        >
          <template #header>
            <div class="flex flex-col gap-3 bg-elevated/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3">
                <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon name="i-lucide-chart-no-axes-column-increasing" class="size-5" />
                </div>
                <div class="min-w-0">
                  <h3 class="text-base font-semibold leading-tight">{{ t('admin.usage.title') }}</h3>
                  <p class="text-xs text-muted">{{ t('admin.usage.description') }}</p>
                </div>
              </div>
              <UButton
                :label="t('admin.usage.refresh')"
                icon="i-lucide-refresh-cw"
                color="neutral"
                variant="ghost"
                size="sm"
                class="min-h-11"
                :loading="usagePending"
                @click="refreshUsage"
              />
            </div>
          </template>

          <UAlert
            v-if="usageError"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.usage.loadFailed')"
          />
          <div v-else-if="usageStatus" class="flex flex-col gap-5">
            <div v-for="group in usageGroups" :key="group.title" class="min-w-0">
              <h4 class="text-muted mb-2 text-xs font-semibold tracking-wide uppercase">{{ group.title }}</h4>
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div
                  v-for="item in group.items"
                  :key="item.key"
                  class="border-default flex min-w-0 items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                >
                  <span class="truncate font-mono text-xs">{{ item.key }}</span>
                  <span class="text-highlighted shrink-0 text-sm font-semibold tabular-nums">{{ item.count }}</span>
                </div>
              </div>
            </div>
            <div v-if="!usageGroups.length" class="text-muted flex items-center gap-2 py-2 text-sm">
              <Icon name="i-lucide-inbox" class="size-4" />
              {{ t('admin.usage.empty') }}
            </div>
          </div>
          <div v-else class="text-muted flex items-center gap-2 py-4 text-sm">
            <Icon name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ t('admin.usage.loading') }}…
          </div>
          <p v-if="usageStatus?.checkedAt" class="text-muted mt-4 text-xs">
            {{ t('admin.usage.checkedAt') }}: {{ formatDateTime(usageStatus.checkedAt, locale) }}
          </p>
        </UCard>

        <!-- 记录与存储 -->
        <section class="animate-rise mt-8" style="animation-delay: 0.16s">
          <h2 class="text-highlighted flex items-center gap-2 text-lg font-semibold">
            <Icon name="i-lucide-database" class="text-primary size-5" />
            {{ t('admin.sections.records') }}
          </h2>

          <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <UCard :ui="{ header: 'p-0 sm:p-0', body: 'p-5 sm:p-5' }">
              <template #header>
                <div class="flex items-center gap-3 bg-elevated/60 px-5 py-4">
                  <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Icon name="i-lucide-list-checks" class="size-5" />
                  </div>
                  <div class="min-w-0">
                    <h3 class="text-base font-semibold leading-tight">{{ t('admin.records.title') }}</h3>
                    <p class="text-xs text-muted">{{ t('admin.records.description') }}</p>
                  </div>
                </div>
              </template>
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="min-w-0">
                  <div class="text-2xl font-bold tabular-nums">{{ recordsCount }}</div>
                  <div class="text-muted mt-1 text-xs">{{ t('admin.records.count', { count: recordsCount }) }}</div>
                </div>
                <UButton
                  :label="t('admin.records.open')"
                  icon="i-lucide-arrow-right"
                  color="primary"
                  variant="soft"
                  size="lg"
                  :to="localePath('/admin/records')"
                />
              </div>
            </UCard>

            <UCard :ui="{ header: 'p-0 sm:p-0', body: 'p-5 sm:p-5' }">
              <template #header>
                <div class="flex items-center gap-3 bg-elevated/60 px-5 py-4">
                  <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
                    <Icon name="i-lucide-trash-2" class="size-5" />
                  </div>
                  <div class="min-w-0">
                    <h3 class="text-base font-semibold leading-tight">{{ t('admin.cleanup.title') }}</h3>
                    <p class="text-xs text-muted">{{ t('admin.cleanup.description') }}</p>
                  </div>
                </div>
              </template>
              <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p class="text-muted min-w-0 text-sm">{{ t('admin.cleanup.description') }}</p>
                <UButton
                  :label="t('admin.cleanup.button')"
                  icon="i-lucide-sparkles"
                  color="warning"
                  variant="soft"
                  size="lg"
                  :loading="cleanupLoading"
                  @click="cleanupOpen = true"
                />
              </div>
            </UCard>
          </div>
        </section>

        <!-- 服务配置状态 -->
        <UCard class="animate-rise mt-6" :ui="{ header: 'p-0 sm:p-0', body: 'p-5 sm:p-5' }" style="animation-delay: 0.22s">
          <template #header>
            <div class="flex flex-col gap-3 bg-elevated/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3">
                <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
                  <Icon name="i-lucide-server-cog" class="size-5" />
                </div>
                <div class="min-w-0">
                  <h3 class="text-base font-semibold leading-tight">{{ t('admin.status.title') }}</h3>
                  <p class="text-xs text-muted">{{ t('admin.status.description') }}</p>
                </div>
              </div>
              <UButton
                :label="t('admin.status.refresh')"
                icon="i-lucide-refresh-cw"
                color="neutral"
                variant="ghost"
                size="sm"
                @click="refreshStatus"
              />
            </div>
          </template>

          <UAlert
            v-if="statusError"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.status.loadFailed')"
          />
          <div v-else-if="status" class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <div
              v-for="(configured, key) in status.configured"
              :key="key"
              class="border-default flex min-w-0 items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
            >
              <span class="truncate font-mono text-xs">{{ key }}</span>
              <UBadge
                :label="configured ? t('admin.status.configured') : t('admin.status.missing')"
                :color="configured ? 'success' : 'neutral'"
                variant="subtle"
                size="xs"
              />
            </div>
          </div>
          <div v-else class="text-muted flex items-center gap-2 py-4 text-sm">
            <Icon name="i-lucide-loader-circle" class="size-4 animate-spin" />
            {{ t('admin.status.checkedAt') }}…
          </div>
          <p v-if="status?.checkedAt" class="text-muted mt-4 text-xs">
            {{ t('admin.status.checkedAt') }}: {{ formatDateTime(status.checkedAt, locale) }}
          </p>
        </UCard>
      </div>
    </template>
  </UDashboardPanel>

  <!-- 头像清理确认对话框 -->
  <UModal v-model:open="cleanupOpen" :title="t('admin.cleanup.confirmTitle')" :ui="{ footer: 'justify-end' }">
    <template #body>
      <p class="text-muted text-sm leading-relaxed">{{ t('admin.cleanup.confirmText') }}</p>
    </template>
    <template #footer="{ close }">
      <div class="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <UButton :label="t('common.cancel')" color="neutral" variant="ghost" size="lg" @click="close" />
        <UButton
          :label="t('admin.cleanup.confirm')"
          color="warning"
          size="lg"
          :loading="cleanupLoading"
          @click="handleCleanup(close)"
        />
      </div>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { BreadcrumbItem } from '@nuxt/ui'
import type { DbKeepalivePingResult, DbKeepaliveStatus } from '~/types/admin'
import type { ServiceStatus } from '~/types/github'
import type { UsageStatus } from '~/types/usage'

definePageMeta({
  title: '管理后台',
  middleware: 'admin',
})

const { t, locale } = useI18n()
const localePath = useLocalePath()
const toast = useToast()
const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
])

const entries = computed(() => [
  {
    label: t('admin.students.title'),
    description: t('admin.students.description'),
    icon: 'i-lucide-users',
    to: localePath('/admin/students'),
  },
])

// 数据库保活：最后访问时间距当前超过 1 天则视为异常
const ONE_DAY_MS = 24 * 60 * 60 * 1000
const {
  data: keepalive,
  error: keepaliveError,
  pending: keepalivePending,
  refresh: refreshKeepalive,
} = useFetch<DbKeepaliveStatus>('/api/admin/db-keepalive', {
  key: 'admin-db-keepalive',
  server: false,
  lazy: true,
  default: () => null,
})

const now = ref(Date.now())
let keepaliveTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  keepaliveTimer = setInterval(() => {
    now.value = Date.now()
  }, 60_000)
})
onUnmounted(() => {
  if (keepaliveTimer) clearInterval(keepaliveTimer)
})

const isKeepaliveStale = computed(() => {
  const pingedAt = keepalive.value?.pingedAt
  if (!pingedAt) return true
  const elapsed = now.value - Date.parse(pingedAt)
  return !Number.isFinite(elapsed) || elapsed > ONE_DAY_MS
})

function formatKeepaliveTime(value: string | null): string {
  return value ? formatDateTime(value, locale.value) : '--'
}

const keepalivePinging = ref(false)

async function handleKeepalivePing() {
  keepalivePinging.value = true
  try {
    const res = await $fetch<DbKeepalivePingResult>('/api/admin/db-keepalive', { method: 'POST' })
    now.value = Date.now()
    await refreshKeepalive()
    toast.add({
      title: t('admin.keepalive.pingSuccess', { time: formatKeepaliveTime(res.pingedAt) }),
      color: 'success',
      icon: 'i-lucide-database-zap',
    })
  } catch {
    toast.add({
      title: t('admin.keepalive.pingFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    keepalivePinging.value = false
  }
}

const recordsCount = ref(0)
onMounted(async () => {
  try {
    const res = await $fetch<{ records: unknown[] }>('/api/admin/records')
    recordsCount.value = res.records.length
  } catch {
    recordsCount.value = 0
  }
})

const {
  data: status,
  error: statusError,
  refresh: refreshStatus,
} = useFetch<ServiceStatus>('/api/status', {
  key: 'admin-service-status',
  server: false,
  lazy: true,
  default: () => null,
})

// 使用统计：页面与功能使用次数，按 key 前缀分组并按次数降序
const {
  data: usageStatus,
  error: usageError,
  pending: usagePending,
  refresh: refreshUsage,
} = useFetch<UsageStatus>('/api/admin/usage', {
  key: 'admin-usage',
  server: false,
  lazy: true,
})

const usageGroups = computed(() => {
  const items = usageStatus.value?.items ?? []
  const toGroup = (prefix: string) =>
    items
      .filter((item) => item.key.startsWith(prefix))
      .map((item) => ({ key: item.key.slice(prefix.length), count: item.count }))
      .sort((a, b) => b.count - a.count)
  const pages = toGroup('page:')
  const features = toGroup('feature:')
  const groups: { title: string; items: { key: string; count: number }[] }[] = []
  if (pages.length) groups.push({ title: t('admin.usage.pages'), items: pages })
  if (features.length) groups.push({ title: t('admin.usage.features'), items: features })
  return groups
})

const cleanupOpen = ref(false)
const cleanupLoading = ref(false)

async function handleCleanup(close: () => void) {
  cleanupLoading.value = true
  try {
    const res = await $fetch<{ scanned: number; deleted: number; failed: number }>('/api/blob/cleanup', {
      method: 'POST',
    })
    toast.add({
      title: t('admin.cleanup.success', res),
      color: res.failed > 0 ? 'warning' : 'success',
      icon: 'i-lucide-sparkles',
    })
    close()
  } catch {
    toast.add({ title: t('admin.cleanup.failed'), color: 'error', icon: 'i-lucide-alert-circle' })
  } finally {
    cleanupLoading.value = false
  }
}
</script>

<style scoped>
@keyframes admin-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-rise {
  animation: admin-rise 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .animate-rise {
    animation: none;
  }
}
</style>
