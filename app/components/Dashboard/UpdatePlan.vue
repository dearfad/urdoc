<template>
  <section class="px-4 py-6 sm:px-6 lg:px-8">
    <!-- 区块标题 -->
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 class="text-highlighted flex items-center gap-2 text-lg font-semibold">
          <UIcon name="i-lucide-list-checks" class="text-primary size-5" />
          {{ t('dashboard.updatePlan.title') }}
        </h2>
        <p class="text-muted mt-1 text-sm">{{ t('dashboard.updatePlan.subtitle') }}</p>
      </div>
      <UBadge color="warning" variant="soft" size="sm" class="self-start">
        <UIcon name="i-lucide-clock-3" class="size-3" />
        {{ t('dashboard.updatePlan.labels.review') }}
      </UBadge>
    </div>

    <!-- 总览 -->
    <UCard variant="subtle" :ui="{ body: 'p-5' }">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 class="text-highlighted text-base font-semibold">
          {{ t('dashboard.updatePlan.overallProgress') }}
        </h3>
        <div class="flex items-baseline gap-2">
          <span class="text-primary text-3xl font-bold tabular-nums">{{ overallPercent }}%</span>
          <span class="text-muted text-sm">{{ overallDone }}/{{ overallTotal }}</span>
        </div>
      </div>
      <UProgress :model-value="overallPercent" color="primary" size="sm" class="mt-3" />
      <div class="border-default mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 sm:grid-cols-4">
        <div v-for="stat in overviewStats" :key="stat.label">
          <p class="text-muted text-sm">{{ stat.label }}</p>
          <p class="text-highlighted mt-0.5 text-lg font-semibold tabular-nums">{{ stat.value }}</p>
        </div>
      </div>
      <div class="border-default mt-4 flex justify-center border-t pt-3">
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          :trailing-icon="detailsOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          :label="detailsOpen ? t('dashboard.updatePlan.collapseDetails') : t('dashboard.updatePlan.expandDetails')"
          :aria-expanded="detailsOpen"
          aria-controls="update-plan-details"
          @click="detailsOpen = !detailsOpen"
        />
      </div>
    </UCard>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div v-if="detailsOpen" id="update-plan-details" class="mt-4 space-y-4">
        <!-- CSTAR 框架 -->
        <UCard variant="subtle" :ui="{ body: 'p-5' }">
          <h3 class="text-highlighted flex items-center gap-2 text-base font-semibold">
            <UIcon name="i-lucide-circle-star" class="text-primary size-4" />
            {{ t('dashboard.updatePlan.sections.cstar') }}
          </h3>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div
              v-for="part in cstarParts"
              :key="part.key"
              class="border-default bg-elevated/40 hover:border-primary/30 rounded-xl border p-4 transition-colors"
            >
              <div class="flex items-center gap-2.5">
                <span class="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                  <UIcon :name="part.icon" class="size-4" />
                </span>
                <span class="text-highlighted min-w-0 flex-1 truncate text-sm font-medium">{{ part.name }}</span>
                <span class="text-muted shrink-0 text-sm tabular-nums">{{ part.done.length }}/{{ part.total }}</span>
              </div>
              <UProgress :model-value="part.percent" color="primary" size="xs" class="mt-3" />
              <DashboardUpdatePlanFeatureList :done="part.done" :todo="part.todo" />
            </div>
          </div>
        </UCard>

        <!-- 多模态工具 -->
        <UCard variant="subtle" :ui="{ body: 'p-5' }">
          <h3 class="text-highlighted flex items-center gap-2 text-base font-semibold">
            <UIcon name="i-lucide-file-stack" class="text-primary size-4" />
            {{ t('dashboard.updatePlan.sections.multimodal') }}
          </h3>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div
              v-for="tool in multimodalTools"
              :key="tool.key"
              class="border-default bg-elevated/40 hover:border-primary/30 rounded-xl border p-4 transition-colors"
            >
              <div class="flex items-center gap-2.5">
                <span class="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                  <UIcon :name="tool.icon" class="size-4" />
                </span>
                <span class="text-highlighted min-w-0 flex-1 truncate text-sm font-medium">{{ tool.name }}</span>
                <span class="text-muted shrink-0 text-sm tabular-nums">{{ tool.done.length }}/{{ tool.total }}</span>
              </div>
              <UProgress :model-value="tool.percent" color="primary" size="xs" class="mt-3" />
              <DashboardUpdatePlanFeatureList :done="tool.done" :todo="tool.todo" />
            </div>
          </div>
        </UCard>

        <div class="grid gap-4 lg:grid-cols-2">
          <!-- 研究项目状态 -->
          <UCard variant="subtle" :ui="{ body: 'p-5' }">
            <h3 class="text-highlighted flex items-center gap-2 text-base font-semibold">
              <UIcon name="i-lucide-folder-kanban" class="text-primary size-4" />
              {{ t('dashboard.updatePlan.sections.projects') }}
            </h3>
            <div class="mt-4 space-y-2">
              <div
                v-for="project in projects"
                :key="project.name"
                class="border-default bg-elevated/40 flex items-center gap-3 rounded-lg border px-3 py-2.5"
              >
                <span class="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
                  <UIcon :name="project.icon" class="size-4" />
                </span>
                <span class="text-default min-w-0 flex-1 truncate text-sm">{{ project.name }}</span>
                <UBadge :color="project.statusColor" variant="soft" size="sm">{{ project.status }}</UBadge>
              </div>
            </div>
            <div class="border-default mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3">
              <span class="text-muted text-sm">{{ t('dashboard.updatePlan.lifecycle') }}</span>
              <span class="text-muted inline-flex items-center gap-1 text-sm">
                <span class="bg-muted size-1.5 rounded-full" />{{ t('dashboard.updatePlan.phases.draft') }}
              </span>
              <UIcon name="i-lucide-chevron-right" class="text-dimmed size-3" />
              <span class="text-warning inline-flex items-center gap-1 text-sm">
                <span class="bg-warning size-1.5 rounded-full" />{{ t('dashboard.updatePlan.phases.review') }}
              </span>
              <UIcon name="i-lucide-chevron-right" class="text-dimmed size-3" />
              <span class="text-success inline-flex items-center gap-1 text-sm">
                <span class="bg-success size-1.5 rounded-full" />{{ t('dashboard.updatePlan.phases.frozen') }}
              </span>
            </div>
          </UCard>

          <!-- 文档审核状态 -->
          <UCard variant="subtle" :ui="{ body: 'p-5' }">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-highlighted flex items-center gap-2 text-base font-semibold">
                <UIcon name="i-lucide-file-text" class="text-primary size-4" />
                {{ t('dashboard.updatePlan.sections.docs') }}
              </h3>
              <span class="text-muted text-sm">{{ t('dashboard.updatePlan.docCount', { count: docs.length }) }}</span>
            </div>
            <div class="mt-4 grid gap-2 sm:grid-cols-2">
              <NuxtLink
                v-for="doc in docs"
                :key="doc.slug"
                :to="localePath(toDocHref(doc.slug))"
                class="group border-default bg-elevated/40 hover:border-primary/40 hover:bg-elevated flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors"
              >
                <UIcon :name="doc.icon" class="text-primary size-3.5 shrink-0" />
                <span class="text-default group-hover:text-highlighted min-w-0 flex-1 truncate text-sm">{{
                  doc.label
                }}</span>
                <UBadge :color="doc.status.color" variant="soft" size="sm">
                  {{ t(doc.status.label) }}
                </UBadge>
              </NuxtLink>
            </div>
          </UCard>
        </div>
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { flattenDocNav, toDocHref } from '~/utils/docs'

const { t, te } = useI18n()
const localePath = useLocalePath()

const detailsOpen = ref(false)

/**
 * 从 i18n 数组消息中读取功能清单。
 * 逐项用 te()/t() 读取而非 tm()：tm() 在开发模式下返回的数组元素可能是响应式代理，
 * 直接 String() 会触发 "Cannot convert object to primitive value"。
 */
function featureList(path: string): string[] {
  const result: string[] = []
  for (let index = 0; index < 20; index++) {
    const key = `${path}.${index}`
    if (!te(key)) break
    result.push(t(key))
  }
  return result
}

type FeatureGroup = FeatureListGroup & { key: string; icon: string; name: string; total: number; percent: number }
type FeatureListGroup = { done: string[]; todo: string[] }

function withProgress<T extends FeatureListGroup>(group: T): T & { total: number; percent: number } {
  const total = group.done.length + group.todo.length
  return { ...group, total, percent: total ? Math.round((group.done.length / total) * 100) : 0 }
}

const projects = computed(() => [
  {
    name: t('dashboard.updatePlan.projects.narrativeMedicine'),
    icon: 'i-lucide-book-plus',
    status: t('dashboard.updatePlan.labels.online'),
    statusColor: 'success' as const,
  },
  {
    name: t('dashboard.updatePlan.projects.clinicalSimulation'),
    icon: 'i-lucide-stethoscope',
    status: t('dashboard.updatePlan.labels.building'),
    statusColor: 'warning' as const,
  },
  {
    name: t('dashboard.updatePlan.projects.pedagogicalResearch'),
    icon: 'i-lucide-graduation-cap',
    status: t('dashboard.updatePlan.labels.building'),
    statusColor: 'warning' as const,
  },
])

const cstarGroups = ['case', 'story', 'test', 'act', 'rate'] as const
const cstarIcons: Record<(typeof cstarGroups)[number], string> = {
  case: 'i-mdi-alpha-c-circle',
  story: 'i-mdi-alpha-s-circle',
  test: 'i-mdi-alpha-t-circle',
  act: 'i-mdi-alpha-a-circle',
  rate: 'i-mdi-alpha-r-circle',
}

const cstarParts = computed<FeatureGroup[]>(() =>
  cstarGroups.map((key) =>
    withProgress({
      key,
      icon: cstarIcons[key],
      name: t(`dashboard.updatePlan.cstar.${key}.name`),
      done: featureList(`dashboard.updatePlan.cstar.${key}.done`),
      todo: featureList(`dashboard.updatePlan.cstar.${key}.todo`),
    }),
  ),
)

const multimodalKeys = ['image', 'video', 'audio'] as const
const multimodalIcons: Record<(typeof multimodalKeys)[number], string> = {
  image: 'i-lucide-image',
  video: 'i-lucide-video',
  audio: 'i-lucide-audio-lines',
}

const multimodalTools = computed<FeatureGroup[]>(() =>
  multimodalKeys.map((key) =>
    withProgress({
      key,
      icon: multimodalIcons[key],
      name: t(`dashboard.updatePlan.multimodal.${key}.name`),
      done: featureList(`dashboard.updatePlan.multimodal.${key}.done`),
      todo: featureList(`dashboard.updatePlan.multimodal.${key}.todo`),
    }),
  ),
)

type DocStatus = { label: string; color: 'warning' | 'info' }

const defaultDocStatus: DocStatus = { label: 'dashboard.updatePlan.labels.review', color: 'warning' }
const docStatusOverrides: Record<string, DocStatus> = {
  'development/label-guide': { label: 'dashboard.updatePlan.labels.modifying', color: 'info' },
}

const docs = computed(() =>
  flattenDocNav(t).map((doc) => ({ ...doc, status: docStatusOverrides[doc.slug] ?? defaultDocStatus })),
)

const allGroups = computed(() => [...cstarParts.value, ...multimodalTools.value])
const overallDone = computed(() => allGroups.value.reduce((sum, group) => sum + group.done.length, 0))
const overallTotal = computed(() => allGroups.value.reduce((sum, group) => sum + group.total, 0))
const overallPercent = computed(() =>
  overallTotal.value ? Math.round((overallDone.value / overallTotal.value) * 100) : 0,
)

const overviewStats = computed(() => [
  {
    label: t('dashboard.updatePlan.sections.cstar'),
    value: `${cstarParts.value.reduce((sum, g) => sum + g.done.length, 0)}/${cstarParts.value.reduce((sum, g) => sum + g.total, 0)}`,
  },
  {
    label: t('dashboard.updatePlan.sections.multimodal'),
    value: `${multimodalTools.value.reduce((sum, g) => sum + g.done.length, 0)}/${multimodalTools.value.reduce((sum, g) => sum + g.total, 0)}`,
  },
  {
    label: t('dashboard.updatePlan.sections.projects'),
    value: `${projects.value.filter((p) => p.statusColor === 'success').length}/${projects.value.length}`,
  },
  {
    label: t('dashboard.updatePlan.sections.docs'),
    value: String(docs.value.length),
  },
])
</script>
