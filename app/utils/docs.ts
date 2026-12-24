import type { NavigationMenuItem } from '@nuxt/ui'

export interface DocNavItem {
  icon: string
  slug: string
}

export interface DocGroup {
  /** 分组标题的 i18n 键，如 docsNav.group.project */
  labelKey: string
  icon: string
  children: DocNavItem[]
}

/**
 * 文档导航树：只负责导航结构，驱动文档中心落地页卡片与侧边栏。
 * 正文由 content/docs/<语言>/<slug>.md 提供，slug 与文件路径一一对应；
 * 标题与描述存于 i18n（i18n/locales/ 的 docsNav 区块），当前语言版本缺失时回退 zh。
 */
export const docNav: (DocNavItem | DocGroup)[] = [
  { icon: 'i-lucide-book-open', slug: 'index' },
  { icon: 'i-lucide-info', slug: 'platform-intro' },
  { icon: 'i-lucide-rocket', slug: 'getting-started' },
  {
    labelKey: 'docsNav.group.project',
    icon: 'i-lucide-folder-kanban',
    children: [
      { icon: 'i-lucide-book-plus', slug: 'project/narrative-medicine' },
      { icon: 'i-lucide-stethoscope', slug: 'project/clinical-simulation' },
      { icon: 'i-lucide-graduation-cap', slug: 'project/pedagogical-research' },
      { icon: 'i-lucide-clipboard-list', slug: 'project/project-roadmap' },
    ],
  },
  {
    labelKey: 'docsNav.group.cstar',
    icon: 'i-lucide-circle-star',
    children: [
      { icon: 'i-lucide-circle-star', slug: 'cstar/index' },
      { icon: 'i-mdi-alpha-c-circle', slug: 'cstar/case' },
      { icon: 'i-mdi-alpha-s-circle', slug: 'cstar/story' },
      { icon: 'i-mdi-alpha-t-circle', slug: 'cstar/test' },
      { icon: 'i-mdi-alpha-a-circle', slug: 'cstar/act' },
      { icon: 'i-mdi-alpha-r-circle', slug: 'cstar/rate' },
    ],
  },
  {
    labelKey: 'docsNav.group.multimodal',
    icon: 'i-lucide-file-stack',
    children: [
      { icon: 'i-lucide-file-stack', slug: 'multimodal/index' },
      { icon: 'i-lucide-image', slug: 'multimodal/image' },
      { icon: 'i-lucide-video', slug: 'multimodal/video' },
      { icon: 'i-lucide-audio-lines', slug: 'multimodal/audio' },
    ],
  },
  {
    labelKey: 'docsNav.group.development',
    icon: 'i-lucide-code',
    children: [
      { icon: 'i-lucide-code', slug: 'development/index' },
      { icon: 'i-lucide-book-type', slug: 'development/custom-textbook' },
      { icon: 'i-lucide-tree-pine', slug: 'development/data-architecture' },
      { icon: 'i-lucide-image', slug: 'development/image-generation' },
      { icon: 'i-lucide-route', slug: 'development/api-guide' },
      { icon: 'i-mdi-alpha-c-circle', slug: 'development/case-guide' },
      { icon: 'i-lucide-tags', slug: 'development/label-guide' },
      { icon: 'i-lucide-palette', slug: 'development/narrative-template' },
      { icon: 'i-lucide-database', slug: 'development/database-plan' },
      { icon: 'i-lucide-hard-drive', slug: 'development/edgeone-storage' },
    ],
  },
]

/** 文档回退语言：与 nuxt.config.ts 的 defaultLocale 一致，当前语言版本缺失时回退到它 */
const DOC_FALLBACK_LOCALE = 'zh'

/** 文档标题 i18n 键：slug 'cstar/case' → 'docsNav.cstar.case.label' */
export function docLabelKey(slug: string): string {
  return `docsNav.${slug.replace(/\//g, '.')}.label`
}

/** 文档描述 i18n 键：slug 'development/index' → 'docsNav.development.index.description' */
export function docDescriptionKey(slug: string): string {
  return `docsNav.${slug.replace(/\//g, '.')}.description`
}

/** 取文档标题；无对应 i18n 条目（未知路径）时原样返回 slug */
export function getDocTitle(slug: string, t: (key: string) => string, te: (key: string) => boolean): string {
  const key = docLabelKey(slug)
  return te(key) ? t(key) : slug
}

/** 展开所有文档条目（不含分组标题），label 经 t 解析 */
export function flattenDocNav(t: (key: string) => string): Array<DocNavItem & { label: string }> {
  const result: Array<DocNavItem & { label: string }> = []
  for (const item of docNav) {
    if ('children' in item) {
      result.push(...item.children.map((child) => ({ ...child, label: t(docLabelKey(child.slug)) })))
    } else {
      result.push({ ...item, label: t(docLabelKey(item.slug)) })
    }
  }
  return result
}

// `~` 指向 app/，文档位于项目根目录 content/，故用相对路径回溯到根目录。
// 文件按 content/docs/<语言>/<slug>.md 组织，构建时一次性 glob 收录；
// 以后接入 Nuxt Content 时，此处可整体替换为 queryCollectionI18n()。
const docCache = import.meta.glob('../../content/docs/**/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>

/** 查找表：'zh/cstar/case' → 加载函数，模块加载时构建一次 */
const docIndex = new Map<string, () => Promise<string>>()
for (const path in docCache) {
  const normalized = path.replace(/\\/g, '/')
  const match = normalized.match(/content\/docs\/([^/]+)\/(.+)\.md$/)
  if (match) docIndex.set(`${match[1]}/${match[2]}`, docCache[path]!)
}

/** 非默认语言时把正文内的绝对链接 ](/docs/…) 改写为 ](/<语言>/docs/…) */
function localizeDocLinks(content: string, locale: string): string {
  if (locale === DOC_FALLBACK_LOCALE) return content
  return content.replaceAll('](/docs/', `](/${locale}/docs/`)
}

/**
 * 按 slug 读取文档正文：优先当前语言，缺失时回退 zh；
 * 链接重写以请求的语言为准，回退内容的链接同样指向当前语言。
 */
export function getDocContent(slug: string, locale: string): Promise<string> {
  const candidates = locale === DOC_FALLBACK_LOCALE ? [locale] : [locale, DOC_FALLBACK_LOCALE]
  for (const lang of candidates) {
    const loader = docIndex.get(`${lang}/${slug}`)
    if (loader) return loader().then((content) => localizeDocLinks(content, locale))
  }
  throw createError({ statusCode: 404, message: `Document not found: ${slug}` })
}

/** 不含语言前缀的文档路由路径，调用方统一经 localePath() 包装 */
export function toDocHref(slug: string): string {
  return `/docs/${slug}`
}

/**
 * 生成侧边栏文档菜单。
 * t、te 与 localePath 由组件 setup 注入，避免 utils 直接依赖 composable 上下文
 * （与 project.ts 的 generateProjectSidebarItems 同一约定）。
 */
export function generateDocSidebarItems(
  t: (key: string) => string,
  te: (key: string) => boolean,
  localePath: (path: string) => string,
): NavigationMenuItem[] {
  return docNav.map((item) => {
    if ('children' in item) {
      return {
        label: t(item.labelKey),
        icon: item.icon,
        defaultOpen: false,
        trailingIcon: 'i-lucide-plus',
        ui: { linkTrailingIcon: 'group-data-[state=open]:rotate-45' },
        children: item.children.map((child) => ({
          label: t(docLabelKey(child.slug)),
          icon: child.icon,
          to: localePath(toDocHref(child.slug)),
          onSelect: () => navigateTo(localePath(toDocHref(child.slug))),
          class: 'font-medium text-base',
        })),
      } satisfies NavigationMenuItem
    }
    const descKey = docDescriptionKey(item.slug)
    return {
      label: t(docLabelKey(item.slug)),
      icon: item.icon,
      to: localePath(toDocHref(item.slug)),
      description: te(descKey) ? t(descKey) : undefined,
      onSelect: () => navigateTo(localePath(toDocHref(item.slug))),
      class: 'font-medium text-base',
    } satisfies NavigationMenuItem
  })
}