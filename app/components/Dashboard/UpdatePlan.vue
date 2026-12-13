<template>
  <section class="px-6 py-8 lg:px-8">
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

    <div class="grid gap-4 lg:grid-cols-2">
      <!-- 研究项目状态 -->
      <UCard variant="subtle" :ui="{ body: 'p-5' }">
        <h3 class="text-highlighted flex items-center gap-2 text-sm font-semibold">
          <UIcon name="i-lucide-folder-kanban" class="text-primary size-4" />
          {{ t('dashboard.updatePlan.sections.projects') }}
        </h3>
        <div class="mt-4 space-y-2">
          <div
            v-for="project in projects"
            :key="project.name"
            class="border-default bg-elevated/30 flex items-center gap-3 rounded-lg border px-3 py-2.5"
          >
            <span class="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
              <UIcon :name="project.icon" class="size-4" />
            </span>
            <span class="text-default min-w-0 flex-1 truncate text-sm">{{ project.name }}</span>
            <UBadge :color="project.statusColor" variant="soft" size="xs">{{ project.status }}</UBadge>
          </div>
        </div>
        <div class="border-default mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3">
          <span class="text-muted text-xs">{{ t('dashboard.updatePlan.lifecycle') }}</span>
          <span class="text-muted inline-flex items-center gap-1 text-xs">
            <span class="size-1.5 rounded-full bg-neutral-400" />{{ t('dashboard.updatePlan.phases.draft') }}
          </span>
          <UIcon name="i-lucide-chevron-right" class="text-dimmed size-3" />
          <span class="text-warning inline-flex items-center gap-1 text-xs">
            <span class="size-1.5 rounded-full bg-amber-400" />{{ t('dashboard.updatePlan.phases.review') }}
          </span>
          <UIcon name="i-lucide-chevron-right" class="text-dimmed size-3" />
          <span class="text-success inline-flex items-center gap-1 text-xs">
            <span class="size-1.5 rounded-full bg-emerald-400" />{{ t('dashboard.updatePlan.phases.frozen') }}
          </span>
        </div>
      </UCard>

      <!-- 多模态工具 -->
      <UCard variant="subtle" :ui="{ body: 'p-5' }">
        <h3 class="text-highlighted flex items-center gap-2 text-sm font-semibold">
          <UIcon name="i-lucide-file-stack" class="text-primary size-4" />
          {{ t('dashboard.updatePlan.sections.multimodal') }}
        </h3>
        <div class="mt-4 space-y-3">
          <div
            v-for="tool in multimodalTools"
            :key="tool.key"
            class="border-default bg-elevated/30 rounded-lg border p-3"
          >
            <div class="flex items-center gap-2">
              <UIcon :name="tool.icon" class="text-primary size-4" />
              <span class="text-highlighted text-sm font-medium">{{ tool.name }}</span>
            </div>
            <DashboardUpdatePlanFeatureList :done="tool.done" :todo="tool.todo" />
          </div>
        </div>
      </UCard>

      <!-- CSTAR 框架 -->
      <UCard variant="subtle" :ui="{ body: 'p-5' }" class="lg:col-span-2">
        <h3 class="text-highlighted flex items-center gap-2 text-sm font-semibold">
          <UIcon name="i-lucide-circle-star" class="text-primary size-4" />
          {{ t('dashboard.updatePlan.sections.cstar') }}
        </h3>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="part in cstarParts"
            :key="part.key"
            class="border-default bg-elevated/30 rounded-lg border p-3"
          >
            <div class="flex items-center gap-2">
              <UIcon :name="part.icon" class="text-primary size-4" />
              <span class="text-highlighted text-sm font-medium">{{ part.name }}</span>
            </div>
            <DashboardUpdatePlanFeatureList :done="part.done" :todo="part.todo" />
          </div>
        </div>
      </UCard>

      <!-- 文档审核状态 -->
      <UCard variant="subtle" :ui="{ body: 'p-5' }" class="lg:col-span-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-highlighted flex items-center gap-2 text-sm font-semibold">
            <UIcon name="i-lucide-file-text" class="text-primary size-4" />
            {{ t('dashboard.updatePlan.sections.docs') }}
          </h3>
          <span class="text-muted text-xs">{{ t('dashboard.updatePlan.docCount', { count: docs.length }) }}</span>
        </div>
        <div class="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <NuxtLink
            v-for="doc in docs"
            :key="doc.slug"
            :to="localePath(toDocHref(doc.slug))"
            class="group border-default bg-elevated/30 hover:border-primary/40 hover:bg-elevated flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors"
          >
            <UIcon :name="doc.icon" class="text-primary size-3.5 shrink-0" />
            <span class="text-default group-hover:text-highlighted min-w-0 flex-1 truncate text-xs">{{ doc.label }}</span>
            <UBadge color="warning" variant="soft" size="xs">{{ t('dashboard.updatePlan.labels.review') }}</UBadge>
          </NuxtLink>
        </div>
      </UCard>
    </div>
  </section>
</template>

<script setup lang="ts">
import { flattenDocNav, toDocHref } from '~/utils/docs'

const { t, te } = useI18n()
const localePath = useLocalePath()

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

type FeatureGroup = { key: string; icon: string; name: string; done: string[]; todo: string[] }

const cstarGroups = ['case', 'story', 'test', 'act', 'rate'] as const
const cstarIcons: Record<(typeof cstarGroups)[number], string> = {
  case: 'i-mdi-alpha-c-circle',
  story: 'i-mdi-alpha-s-circle',
  test: 'i-mdi-alpha-t-circle',
  act: 'i-mdi-alpha-a-circle',
  rate: 'i-mdi-alpha-r-circle',
}

const cstarParts = computed<FeatureGroup[]>(() =>
  cstarGroups.map((key) => ({
    key,
    icon: cstarIcons[key],
    name: t(`dashboard.updatePlan.cstar.${key}.name`),
    done: featureList(`dashboard.updatePlan.cstar.${key}.done`),
    todo: featureList(`dashboard.updatePlan.cstar.${key}.todo`),
  }))
)

const multimodalKeys = ['image', 'video', 'audio'] as const
const multimodalIcons: Record<(typeof multimodalKeys)[number], string> = {
  image: 'i-lucide-image',
  video: 'i-lucide-video',
  audio: 'i-lucide-audio-lines',
}

const multimodalTools = computed<FeatureGroup[]>(() =>
  multimodalKeys.map((key) => ({
    key,
    icon: multimodalIcons[key],
    name: t(`dashboard.updatePlan.multimodal.${key}.name`),
    done: featureList(`dashboard.updatePlan.multimodal.${key}.done`),
    todo: featureList(`dashboard.updatePlan.multimodal.${key}.todo`),
  }))
)

const docs = computed(() => flattenDocNav())
</script>
