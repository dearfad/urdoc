<template>
  <UDashboardPanel id="pages-docs-slug">
    <template #header>
      <UDashboardNavbar :title="title">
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
        <UBreadcrumb :items="breadcrumbItems" />
      </UDashboardToolbar>
    </template>
    <template #body>
      <div v-if="error" class="flex flex-col items-center justify-center py-20">
        <UIcon name="i-lucide-file-question" class="text-muted size-16" />
        <h2 class="text-highlighted mt-4 text-xl font-semibold">{{ t('docsPage.notFound') }}</h2>
        <p class="text-muted mt-2">{{ t('docsPage.notFoundHint') }}</p>
        <UButton :to="localePath('/docs')" class="mt-6" :label="t('common.backToDocs')" color="neutral" variant="subtle" />
      </div>
      <div v-else-if="loading" class="flex items-center justify-center py-20">
        <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin" />
      </div>
      <div v-else class="px-4 py-8 sm:px-6 lg:px-8 2xl:px-12">
        <div class="mx-auto w-full max-w-[160rem] docs-prose">
          <Markdown :value="content" :plugins="markdownPlugins" :components="markdownComponents" />
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'
import footnotes from '@comark/vue/plugins/footnotes'
import DocsReferenceItem from '~/components/Docs/ReferenceItem.vue'
import DocsSentenceTag from '~/components/Docs/SentenceTag.vue'
import { docReferences } from '~/utils/doc-references'
import { getDocTitle, getDocContent } from '~/utils/docs'

const { t, te, locale } = useI18n()
const localePath = useLocalePath()

// 文档正文使用脚注式参考文献：[^n] 生成上标引用，文末汇总为可展开摘要、带原文外链的列表
const markdownPlugins = [footnotes({ label: t('docsPage.references'), hr: false }), docReferences()]
const markdownComponents = { 'doc-reference': DocsReferenceItem, st: DocsSentenceTag }

const route = useRoute()
const slug = computed(() =>
  (Array.isArray(route.params.slug) ? route.params.slug.join('/') : route.params.slug) || 'index',
)

const title = computed(() => getDocTitle(slug.value, t, te))

const breadcrumbItems = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('sidebar.docs'), icon: 'i-lucide-book-open-text', to: localePath('/docs') },
  { label: title.value, to: route.path },
])

// 缓存键包含 locale：切换语言时路由变化但 slug 不变，不区分的话会复用旧语言的正文
const { data: content, error, pending: loading } = useAsyncData(
  `doc-${locale.value}-${slug.value}`,
  () => getDocContent(slug.value, locale.value),
  { watch: [slug, locale] },
)
</script>

<style scoped>
/* 任务清单已有复选框，去掉 prose 默认的项目符号，避免重复标记 */
.docs-prose :deep(ul.contains-task-list) {
  list-style: none;
  padding-left: 0;
}

.docs-prose :deep(li.task-list-item) {
  padding-left: 0;
}
</style>