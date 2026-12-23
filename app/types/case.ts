import type { RecordLanguage } from '~/types/admin'

// 病例内容结构：中文键为存量默认，en-US 记录使用英文键
export interface CaseContent {
  姓名?: string
  性别?: string
  年龄?: string
  主诉?: string
  现病史?: string
  既往史?: string
  查体?: string
  专科查体?: string
  辅助检查?: string
  诊断?: string
  治疗?: string
  手术?: string
  病理?: string
  [key: string]: any
}

// 病历字段的标准展示顺序，与生成提示词保持一致
export const CASE_FIELD_ORDER_ZH = [
  '姓名',
  '性别',
  '年龄',
  '主诉',
  '现病史',
  '既往史',
  '查体',
  '专科查体',
  '辅助检查',
  '诊断',
  '治疗',
  '手术',
  '病理',
] as const

// 英文病历字段顺序，与 CASE_FIELD_ORDER_ZH 一一对应
export const CASE_FIELD_ORDER_EN = [
  'name',
  'gender',
  'age',
  'chiefComplaint',
  'presentIllness',
  'pastHistory',
  'physicalExam',
  'specialtyExam',
  'auxiliaryExam',
  'diagnosis',
  'treatment',
  'surgery',
  'pathology',
] as const

// 兼容既有导入：默认中文键顺序
export const CASE_FIELD_ORDER = CASE_FIELD_ORDER_ZH
export const CASE_HEADER_FIELDS: string[] = CASE_FIELD_ORDER_ZH.slice(0, 4)

export const CASE_FIELD_ZH_TO_EN: Record<string, string> = Object.fromEntries(
  CASE_FIELD_ORDER_ZH.map((zh, index) => [zh, CASE_FIELD_ORDER_EN[index]]),
)
export const CASE_FIELD_EN_TO_ZH: Record<string, string> = Object.fromEntries(
  CASE_FIELD_ORDER_EN.map((en, index) => [en, CASE_FIELD_ORDER_ZH[index]]),
)

// 英文病历展示标签：按英文临床文档习惯命名，与存储键解耦；satisfies 保证 13 个标准键均有标签
export const CASE_FIELD_LABEL_EN = {
  name: 'Patient Name',
  gender: 'Sex',
  age: 'Age',
  chiefComplaint: 'Chief Complaint',
  presentIllness: 'History of Present Illness',
  pastHistory: 'Past Medical History',
  physicalExam: 'Physical Examination',
  specialtyExam: 'Specialty Physical Examination',
  auxiliaryExam: 'Laboratory and Diagnostic Studies',
  diagnosis: 'Diagnosis',
  treatment: 'Treatment Plan',
  surgery: 'Surgical Procedure',
  pathology: 'Pathology',
} as const satisfies Record<(typeof CASE_FIELD_ORDER_EN)[number], string>

export function getCaseFieldLabel(key: string, language: RecordLanguage = 'zh-CN'): string {
  return language === 'en-US' ? ((CASE_FIELD_LABEL_EN as Record<string, string>)[key] ?? key) : key
}

export function getCaseFieldOrder(language: RecordLanguage = 'zh-CN'): readonly string[] {
  return language === 'en-US' ? CASE_FIELD_ORDER_EN : CASE_FIELD_ORDER_ZH
}

export function getCaseHeaderFields(language: RecordLanguage = 'zh-CN'): string[] {
  return getCaseFieldOrder(language).slice(0, 4)
}

// 按病例内容中实际存在的标准字段键判断内容语言：
// 界面语言切换时已有历史内容不会被误判，读取英文记录也能正确显示英文字段标签
export function detectCaseContentLanguage(
  content: CaseContent | null | undefined,
  fallback: RecordLanguage = 'zh-CN',
): RecordLanguage {
  if (!content || typeof content !== 'object') return fallback
  const keys = Object.keys(content)
  if (keys.some((key) => (CASE_FIELD_ORDER_EN as readonly string[]).includes(key))) return 'en-US'
  if (keys.some((key) => (CASE_FIELD_ORDER_ZH as readonly string[]).includes(key))) return 'zh-CN'
  return fallback
}

// 主诉字段的展示标签，随病例内容语言切换
export function getChiefComplaintLabel(
  content: CaseContent | null | undefined,
  fallback: RecordLanguage = 'zh-CN',
): string {
  const language = detectCaseContentLanguage(content, fallback)
  return getCaseFieldLabel(getCaseHeaderFields(language)[3]!, language)
}

// 读取记录或生成完成时按标准顺序重建对象；数据库 jsonb 不保留键顺序，额外字段排在末尾
export function orderCaseContent(
  content: CaseContent | null | undefined,
  language: RecordLanguage = 'zh-CN',
): CaseContent | null {
  if (!content || typeof content !== 'object') return null
  const ordered: CaseContent = {}
  for (const key of getCaseFieldOrder(language)) {
    if (Object.prototype.hasOwnProperty.call(content, key)) ordered[key] = content[key]
  }
  for (const [key, value] of Object.entries(content)) {
    if (!Object.prototype.hasOwnProperty.call(ordered, key)) ordered[key] = value
  }
  return ordered
}

// 供展示层按固定顺序遍历，避免直接 Object.entries(content) 受 jsonb 键顺序影响
export function caseContentEntries(
  content: CaseContent | null | undefined,
  language: RecordLanguage = 'zh-CN',
): [string, any][] {
  const ordered = orderCaseContent(content, language)
  return ordered ? Object.entries(ordered) : []
}

// 病例结构
export interface Case {
  id: number | null
  tags: string[] | null
  textbook: Book | null
  custom: string[] | null
  reasoning: string | null
  content: CaseContent | null
}

export type Cases = Case[]
