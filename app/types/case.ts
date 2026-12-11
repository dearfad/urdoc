// /app/types/cases.ts

// 病例内容结构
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
export const CASE_FIELD_ORDER = [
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

// 病例卡片头部字段（姓名、性别、年龄、主诉），与展示顺序的前四项一致
export const CASE_HEADER_FIELDS: string[] = CASE_FIELD_ORDER.slice(0, 4)

// 读取记录或生成完成时按标准顺序重建对象；数据库 jsonb 不保留键顺序，旧数据里的额外字段排在末尾
export function orderCaseContent(content: CaseContent | null | undefined): CaseContent | null {
  if (!content || typeof content !== 'object') return null
  const ordered: CaseContent = {}
  for (const key of CASE_FIELD_ORDER) {
    if (Object.prototype.hasOwnProperty.call(content, key)) ordered[key] = content[key]
  }
  for (const [key, value] of Object.entries(content)) {
    if (!Object.prototype.hasOwnProperty.call(ordered, key)) ordered[key] = value
  }
  return ordered
}

// 供展示层按固定顺序遍历，避免直接 Object.entries(content) 受 jsonb 键顺序影响
export function caseContentEntries(content: CaseContent | null | undefined): [string, any][] {
  const ordered = orderCaseContent(content)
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
