import enLabels from '~/assets/books/i18n/en.json'

const labelsByLocale: Record<string, Record<string, string>> = {
  en: enLabels as Record<string, string>,
}

export interface LocalizedBookItem {
  label: string
  value: string
}

/** 教材目录以中文键作为规范主键，仅显示层按界面语言映射，未命中时回退中文 */
export function getBookLabel(key: unknown, locale: string): string {
  if (typeof key !== 'string' || !key) return ''
  return labelsByLocale[locale]?.[key] ?? key
}

export function toLocalizedBookItems(keys: string[], locale: string): LocalizedBookItem[] {
  return keys.map((key) => ({ label: getBookLabel(key, locale), value: key }))
}
