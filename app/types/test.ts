import type { RecordLanguage } from '~/types/admin'
import { safeParseJson } from '~/utils/json'

// 考核理论内容结构
export interface Test {
  id: number | null
  tags: string[] | null
  custom: string[] | null
  reasoning: string | null
  content: string | null
  userAnswers: Record<string, string> | null
  submitted: boolean
  score: number | null
}

export type Tests = Test[]

// 题目对象的字段键：中文记录沿用中文键，英文记录使用英文键
export const TEST_FIELDS_ZH = { question: '问题', options: '选项', answer: '答案' } as const
export const TEST_FIELDS_EN = { question: 'question', options: 'options', answer: 'answer' } as const

export function getTestFields(language: RecordLanguage = 'zh-CN') {
  return language === 'en-US' ? TEST_FIELDS_EN : TEST_FIELDS_ZH
}

export interface TestQuestion {
  key: string
  question: string
  options: Record<string, string>
  answer: string
}

// 将原始题目对象按语言归一为统一结构，兼容流式 partial-json 解析结果
export function parseTestQuestions(content: unknown, language: RecordLanguage = 'zh-CN'): TestQuestion[] {
  const raw = typeof content === 'string' ? safeParseJson(content) : content
  if (!raw || typeof raw !== 'object') return []
  const fields = getTestFields(language)
  return Object.entries(raw as Record<string, any>)
    .filter(([, value]) => value && value[fields.question] && value[fields.options] && value[fields.answer])
    .map(([key, value]) => ({
      key,
      question: value[fields.question],
      options: value[fields.options],
      answer: value[fields.answer],
    }))
}
