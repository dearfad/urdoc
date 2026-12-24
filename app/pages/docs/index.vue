<template>
  <UDashboardPanel id="pages-docs-index">
    <template #header>
      <UDashboardNavbar :title="t('sidebar.docs')">
        <template #leading>
          <UTooltip :text="t('common.sidebar')">
            <UDashboardSidebarCollapse />
          </UTooltip>
        </template>
        <template #right>
          <AppHeader />
        </template>
      </UDashboardNavbar>
    </template>
    <template #body>
      <div class="divide-border-muted divide-y">
        <div class="px-6 py-10 lg:px-8">
          <div class="mx-auto max-w-3xl text-center">
            <h1 class="text-highlighted text-4xl font-bold tracking-tight">{{ t('common.docs') }}</h1>
            <p class="text-muted mt-2 text-lg">{{ t('docsPage.subtitle') }}</p>
          </div>
        </div>

        <div class="px-6 py-8 lg:px-8">
          <div class="mx-auto max-w-4xl space-y-10">
            <div v-for="section in sections" :key="section.key" class="space-y-4">
              <NuxtLink
                v-if="section.type === 'link'"
                :to="section.to"
                class="group flex items-center gap-3 rounded-lg p-4 transition-colors hover:bg-elevated"
              >
                <UIcon :name="section.icon" class="text-primary size-6 shrink-0" />
                <div class="min-w-0 flex-1">
                  <h3 class="text-highlighted font-semibold group-hover:text-primary">{{ section.label }}</h3>
                  <p v-if="section.description" class="text-muted mt-0.5 text-sm">{{ section.description }}</p>
                </div>
                <UIcon name="i-lucide-chevron-right" class="text-muted size-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </NuxtLink>

              <template v-else>
                <div class="mb-3 flex items-center gap-2">
                  <UIcon :name="section.icon" class="text-primary size-5" />
                  <h2 class="text-highlighted text-lg font-semibold">{{ section.label }}</h2>
                </div>
                <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <NuxtLink
                    v-for="child in section.children"
                    :key="child.slug"
                    :to="localePath(toDocHref(child.slug))"
                    class="group flex items-center gap-3 rounded-lg border border-default p-4 transition-all hover:border-primary hover:shadow-sm"
                  >
                    <UIcon :name="child.icon" class="text-primary size-5 shrink-0" />
                    <span class="text-highlighted font-medium group-hover:text-primary">{{ child.label }}</span>
                  </NuxtLink>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import type { DocNavItem, DocGroup } from '~/utils/docs'
import { docNav, docLabelKey, docDescriptionKey, toDocHref } from '~/utils/docs'

type ResolvedDocNavItem = DocNavItem & { label: string }

interface LinkSection extends DocNavItem {
  type: 'link'
  key: string
  to: string
  label: string
  description?: string
}
interface GroupSection extends DocGroup {
  type: 'group'
  key: string
  label: string
  children: ResolvedDocNavItem[]
}

const { t, te } = useI18n()
const localePath = useLocalePath()

const sections = computed<(LinkSection | GroupSection)[]>(() =>
  docNav.map((item) => {
    if ('children' in item) {
      return {
        ...item,
        type: 'group' as const,
        key: item.labelKey,
        label: t(item.labelKey),
        children: item.children.map((child) => ({ ...child, label: t(docLabelKey(child.slug)) })),
      }
    }
    const descKey = docDescriptionKey(item.slug)
    return {
      ...item,
      type: 'link' as const,
      key: item.slug,
      to: localePath(toDocHref(item.slug)),
      label: t(docLabelKey(item.slug)),
      description: te(descKey) ? t(descKey) : undefined,
    }
  }),
)
</script>