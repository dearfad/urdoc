import enLabels from '~/assets/custom/i18n/en.json'

export type CustomItem = string | { type: 'label'; label: string } | { type: 'separator' }

const labelsByLocale: Record<string, Record<string, string>> = {
  en: enLabels as Record<string, string>,
}

const keysByLocale: Record<string, Record<string, string>> = {
  en: Object.fromEntries(Object.entries(enLabels).map(([key, label]) => [label, key])),
}

/** 自定义选项以中文键作为规范主键，仅显示层按界面语言映射，未命中时回退中文 */
export function getCustomLabel(key: unknown, locale: string): string {
  if (typeof key !== 'string' || !key) return ''
  return labelsByLocale[locale]?.[key] ?? key
}

/** 将界面显示文案还原为规范中文键，用于写回 state 与提示词 */
export function getCustomKey(label: unknown, locale: string): string {
  if (typeof label !== 'string' || !label) return ''
  return keysByLocale[locale]?.[label] ?? label
}

export function toLocalizedCustomItems(items: CustomItem[], locale: string): CustomItem[] {
  return items.map((item) => {
    if (typeof item === 'string') return getCustomLabel(item, locale)
    if (item.type === 'label') return { ...item, label: getCustomLabel(item.label, locale) }
    return item
  })
}
