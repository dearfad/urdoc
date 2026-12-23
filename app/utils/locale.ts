import type { RecordLanguage } from '~/types/admin'
import { normalizeRecordLanguage } from '~/types/admin'

const PROMPT_LANGUAGE_BY_CODE: Record<string, string> = {
  zh: '中文',
  en: 'English',
}

// 界面 i18n code（zh / en）→ 记录语言（BCP 47 标签）
export function toRecordLanguage(locale: string): RecordLanguage {
  return normalizeRecordLanguage(locale) ?? 'zh-CN'
}

// store action 脱离组件 setup，直接读取 nuxtApp.$i18n.locale（兼容 Ref 与字符串），最终回退中文
export function resolveRecordLanguage(): RecordLanguage {
  try {
    const i18nLocale = (useNuxtApp() as any).$i18n?.locale
    const code = typeof i18nLocale === 'string' ? i18nLocale : i18nLocale?.value
    return toRecordLanguage(code ?? 'zh')
  } catch {
    return 'zh-CN'
  }
}

export function getPromptLanguage(language: RecordLanguage): string {
  const code = language === 'en-US' ? 'en' : 'zh'
  return PROMPT_LANGUAGE_BY_CODE[code] ?? '中文'
}

// 追加到系统提示词末尾，覆盖基础提示词中任何硬编码的语言与键名规定
export function getLanguageDirective(language: RecordLanguage, type = ''): string {
  const outputLanguage = getPromptLanguage(language)
  const lines = [
    '## 输出语言与键名约束（本次生成必须遵守）',
    `当前记录语言：${language}`,
    `提示词输出语言：${outputLanguage}。所有面向用户的内容、叙述、对话、解释与结构化字段值均使用该语言，覆盖基础提示词中任何关于输出语言的规定，不要中英混杂。`,
    '结构化 JSON 的字段名与字段值必须同为该语言，不得混用中英文键名；以下键名清单若与基础提示词示例冲突，以本清单为准。',
  ]
  if (type === 'case') {
    lines.push(
      language === 'en-US'
        ? '病例 JSON 字段名固定为：name, gender, age, chiefComplaint, presentIllness, pastHistory, physicalExam, specialtyExam, auxiliaryExam, diagnosis, treatment, surgery, pathology。'
        : '病例 JSON 字段名固定为：姓名, 性别, 年龄, 主诉, 现病史, 既往史, 查体, 专科查体, 辅助检查, 诊断, 治疗, 手术, 病理。',
    )
  } else if (type === 'test' || (type === 'act' && language === 'en-US')) {
    lines.push(
      language === 'en-US'
        ? '题目 JSON 的外层键固定为 "Question 1"、"Question 2" ...，每题字段固定为 question, options, answer；选项字母 A/B/C/D 与答案字母保持不变。'
        : '题目 JSON 的外层键固定为「题目 1」「题目 2」...，每题字段固定为 问题, 选项, 答案。',
    )
  }
  return lines.join('\n')
}
