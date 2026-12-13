import type { NavigationMenuItem } from '@nuxt/ui'

export interface DocNavItem {
  label: string
  icon: string
  slug: string
  description?: string
}

export interface DocGroup {
  label: string
  icon: string
  children: DocNavItem[]
}

/**
 * 文档导航树：只负责导航结构，驱动文档中心落地页卡片与侧边栏。
 * 正文统一由 content/docs/ 下的 Markdown 提供，slug 与文件路径一一对应；
 * content/ 按 Nuxt Content 的约定目录提前就位，方便以后迁移到 queryCollection()。
 */
export const docNav: (DocNavItem | DocGroup)[] = [
  { label: '文档概览', icon: 'i-lucide-book-open', slug: 'index', description: 'URDOC 平台文档总览' },
  { label: '平台介绍', icon: 'i-lucide-info', slug: 'platform-intro', description: 'URDOC 平台的设计理念与愿景' },
  { label: '快速开始', icon: 'i-lucide-rocket', slug: 'getting-started', description: '快速上手平台功能' },
  {
    label: '研究项目',
    icon: 'i-lucide-folder-kanban',
    children: [
      { label: '叙事医学', icon: 'i-lucide-book-plus', slug: 'project/narrative-medicine' },
      { label: '临床实战', icon: 'i-lucide-stethoscope', slug: 'project/clinical-simulation' },
      { label: '教学研究', icon: 'i-lucide-graduation-cap', slug: 'project/pedagogical-research' },
      { label: '研究平台改造计划', icon: 'i-lucide-clipboard-list', slug: 'project/project-roadmap' },
    ],
  } as DocGroup,
  {
    label: 'CSTAR 框架',
    icon: 'i-lucide-circle-star',
    children: [
      { label: '框架说明', icon: 'i-lucide-circle-star', slug: 'cstar/index' },
      { label: '生成病例', icon: 'i-mdi-alpha-c-circle', slug: 'cstar/case' },
      { label: '编写故事', icon: 'i-mdi-alpha-s-circle', slug: 'cstar/story' },
      { label: '考核理论', icon: 'i-mdi-alpha-t-circle', slug: 'cstar/test' },
      { label: '互动实践', icon: 'i-mdi-alpha-a-circle', slug: 'cstar/act' },
      { label: '评估能力', icon: 'i-mdi-alpha-r-circle', slug: 'cstar/rate' },
    ],
  } as DocGroup,
  {
    label: '多模态工具',
    icon: 'i-lucide-file-stack',
    children: [
      { label: '工具说明', icon: 'i-lucide-file-stack', slug: 'multimodal/index' },
      { label: '图像创作', icon: 'i-lucide-image', slug: 'multimodal/image' },
      { label: '影像渲染', icon: 'i-lucide-video', slug: 'multimodal/video' },
      { label: '音频合成', icon: 'i-lucide-audio-lines', slug: 'multimodal/audio' },
    ],
  } as DocGroup,
  {
    label: '开发者指南',
    icon: 'i-lucide-code',
    children: [
      { label: '开发指南', icon: 'i-lucide-code', slug: 'development/index', description: '架构、技术栈与部署说明' },
      { label: '自定义教科书', icon: 'i-lucide-book-type', slug: 'development/custom-textbook', description: '自定义教科书数据结构' },
      { label: '数据组织结构', icon: 'i-lucide-tree-pine', slug: 'development/data-architecture', description: '通用树形节点模型与 Record 设计' },
      { label: '图片生成系统', icon: 'i-lucide-image', slug: 'development/image-generation', description: '图片生成 API、Composable 与 Store 设计' },
      { label: 'API 接口指南', icon: 'i-lucide-route', slug: 'development/api-guide', description: '后端 API 统一入口与 Provider 开发规范' },
      { label: '病历组件指南', icon: 'i-mdi-alpha-c-circle', slug: 'development/case-guide', description: 'Case 组件 Props、Slots 与 Store 开发参考' },
      { label: '功能标签指南', icon: 'i-lucide-tags', slug: 'development/label-guide', description: '逐句功能标注提升论证可信度与逻辑性' },
      { label: '叙事医学显示模板', icon: 'i-lucide-palette', slug: 'development/narrative-template', description: '新增显示模板与自定义区块布局' },
      { label: '数据库开发路线', icon: 'i-lucide-database', slug: 'development/database-plan', description: 'Turso 数据库集成开发大纲' },
      { label: 'EdgeOne 存储', icon: 'i-lucide-hard-drive', slug: 'development/edgeone-storage', description: 'PostgreSQL 配额与使用限制' },
    ],
  } as DocGroup,
]

export function getDocTitle(slug: string): string {
  for (const item of docNav) {
    if ('slug' in item && item.slug === slug) return item.label
    if ('children' in item) {
      const child = item.children.find((c) => c.slug === slug)
      if (child) return child.label
    }
  }
  return slug
}

export function flattenDocNav(): DocNavItem[] {
  const result: DocNavItem[] = []
  for (const item of docNav) {
    if ('slug' in item) {
      result.push(item)
    } else if ('children' in item) {
      result.push(...item.children)
    }
  }
  return result
}

// `~` 指向 app/，文档已迁至项目根目录 content/，故用相对路径回溯到根目录
// 以后接入 Nuxt Content 时，此处可整体替换为 queryCollection()
const docCache = import.meta.glob('../../content/docs/**/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>

export function getDocContent(slug: string): Promise<string> {
  const key = slug === 'index' ? 'index' : slug
  for (const path in docCache) {
    const normalized = path.replace(/\\/g, '/')
    const match = normalized.match(/content\/docs\/(.+)\.md$/)
    if (match && match[1] === key) {
      return docCache[path]!()
    }
  }
  throw createError({ statusCode: 404, message: `Document not found: ${slug}` })
}

export function toDocHref(slug: string): string {
  return `/docs/${slug}`
}

export function generateDocSidebarItems(): NavigationMenuItem[] {
  return docNav.map((item) => {
    if ('children' in item) {
      return {
        label: item.label,
        icon: item.icon,
        defaultOpen: false,
        trailingIcon: 'i-lucide-plus',
        ui: { linkTrailingIcon: 'group-data-[state=open]:rotate-45' },
        children: item.children.map((child) => ({
          label: child.label,
          icon: child.icon,
          to: toDocHref(child.slug),
          onSelect: () => navigateTo(toDocHref(child.slug)),
        })),
      } satisfies NavigationMenuItem
    }
    return {
      label: item.label,
      icon: item.icon,
      to: toDocHref(item.slug),
      description: item.description,
      onSelect: () => navigateTo(toDocHref(item.slug)),
    } satisfies NavigationMenuItem
  })
}
