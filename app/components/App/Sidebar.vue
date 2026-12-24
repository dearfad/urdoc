<template>
  <UDashboardSidebar id="default" collapsible resizable>
    <template #header="{ collapsed }">
      <AppLogo class="h-8 w-auto shrink-0" />
      <NuxtLink :to="localePath('/')">
        <span v-if="!collapsed" class="text-lg font-semibold">URDOC</span>
      </NuxtLink>
    </template>

    <template #default="{ collapsed }">
      <UNavigationMenu
        :collapsed="collapsed"
        :items="items"
        trailing-icon="i-lucide-chevrons-down"
        orientation="vertical"
        tooltip
        popover
      />
    </template>

    <template #footer="{ collapsed }">
      <UButton
        v-if="canConfigure"
        :label="collapsed ? '' : t('sidebar.settings')"
        :aria-label="t('sidebar.settings')"
        icon="i-lucide-settings"
        :to="localePath('/settings')"
        color="neutral"
        variant="ghost"
        class="min-h-11 w-full text-base font-medium"
      />
    </template>
  </UDashboardSidebar>
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import { generateDocSidebarItems } from '~/utils/docs'
import { generateProjectSidebarItems } from '~/utils/project'

const { t, te } = useI18n()
const localePath = useLocalePath()
const { session } = useUserSession()

// 设置页对访客、教师、管理员开放，学生不展示入口（与 middleware/settings 权限一致）
const canConfigure = computed(() => canAccessSettings(session.value?.user?.role))

const items = computed<NavigationMenuItem[]>(() => [
  {
    label: t('sidebar.overview'),
    icon: 'i-lucide-layout-dashboard',
    to: localePath('/dashboard'),
  },
  ...generateProjectSidebarItems(t, localePath),
  {
    label: t('sidebar.cstar'),
    icon: 'i-lucide-circle-star',
    defaultOpen: true,
    children: [
      {
        label: t('sidebar.generateCase'),
        icon: 'i-mdi-alpha-c-circle',
        to: localePath('/cstar/case'),
        class: 'font-medium text-base',
      },
      {
        label: t('sidebar.writeStory'),
        icon: 'i-mdi-alpha-s-circle',
        to: localePath('/cstar/story'),
        class: 'font-medium text-base',
      },
      {
        label: t('sidebar.testTheory'),
        icon: 'i-mdi-alpha-t-circle',
        to: localePath('/cstar/test'),
        class: 'font-medium text-base',
      },
      {
        label: t('sidebar.interactivePractice'),
        icon: 'i-mdi-alpha-a-circle',
        to: localePath('/cstar/act'),
        class: 'font-medium text-base',
      },
      {
        label: t('sidebar.evaluateAbility'),
        icon: 'i-mdi-alpha-r-circle',
        to: localePath('/cstar/rate'),
        class: 'font-medium text-base',
      },
    ],
  },
  {
    label: t('sidebar.multimodal'),
    icon: 'i-lucide-file-stack',
    defaultOpen: true,
    children: [
      {
        label: t('sidebar.imageCreation'),
        icon: 'i-lucide-image',
        to: localePath('/multimodal/image'),
        class: 'font-medium text-base',
      },
      {
        label: t('sidebar.videoRendering'),
        icon: 'i-lucide-video',
        to: localePath('/multimodal/video'),
        class: 'font-medium text-base',
      },
      {
        label: t('sidebar.audioSynthesis'),
        icon: 'i-lucide-audio-lines',
        to: localePath('/multimodal/audio'),
        class: 'font-medium text-base',
      },
    ],
  },
  {
    label: t('sidebar.docs'),
    icon: 'i-lucide-book-open-text',
    defaultOpen: false,
    children: generateDocSidebarItems(t, te, localePath),
  },
])
</script>