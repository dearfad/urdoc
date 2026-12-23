import type { Component } from 'vue'
import type { NarrativeTemplateMeta } from '~/types/narrative'

// 显示模板注册表：自动发现 app/components/Narrative/template/ 下的所有单文件模板。
// 新增模板只需在该目录新建一个模板文件，并在其 <script lang="ts"> 块中导出 templateMeta，
// 无需在此登记，也无需修改切换器 index.vue。

// 各模板文件自描述元数据（eager 导入，同步可用）
type TemplateModule = { templateMeta: NarrativeTemplateMeta; default: Component }
const modules = import.meta.glob<TemplateModule>('../components/Narrative/template/*.vue', {
  eager: true,
})

// 合并组件与元数据，按 order（缺省按文件名）排序，id 为查找键
const entries = Object.entries(modules)
  .map(([path, mod]) => ({ path, component: mod.default, meta: mod.templateMeta }))
  .sort((a, b) => (a.meta.order ?? 999) - (b.meta.order ?? 999) || a.path.localeCompare(b.path))

export const NARRATIVE_TEMPLATES: NarrativeTemplateMeta[] = entries.map((entry) => entry.meta)

// 模板 id → 组件的映射，供切换器按 templateId 分流
export const NARRATIVE_TEMPLATE_COMPONENTS: Record<string, Component> = Object.fromEntries(
  entries.map((entry) => [entry.meta.id, entry.component]),
)

// 默认模板固定为 order 最小（即排序第一项）
export const DEFAULT_NARRATIVE_TEMPLATE_ID: string = NARRATIVE_TEMPLATES[0]!.id

// 兜底解析：本地存储脏值、已下线模板 id 一律回退默认模板，避免页面无样式
export function resolveNarrativeTemplate(id: string | undefined): NarrativeTemplateMeta {
  return NARRATIVE_TEMPLATES.find((item) => item.id === id) ?? NARRATIVE_TEMPLATES[0]!
}

// 展示层按界面语言解析模板名称与风格简述；模板元数据仍以中文为规范值
export function toLocalizedNarrativeTemplates(
  t: (key: string) => string,
): NarrativeTemplateMeta[] {
  return NARRATIVE_TEMPLATES.map((item) => ({
    ...item,
    label: t(`narrative.templates.${item.id}.label`),
    description: t(`narrative.templates.${item.id}.description`),
  }))
}