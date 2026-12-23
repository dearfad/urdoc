import { z } from 'zod'

// 管理后台数据库保活状态，供服务端接口与页面共用
// pingedAt 为 keepalive 表最后一次写入时间，null 表示尚无保活记录
export interface DbKeepaliveStatus {
  pingedAt: string | null
  checkedAt: string
}

// 手动保活响应，供管理页按钮与服务端接口共用
export interface DbKeepalivePingResult {
  ok: true
  at: string
  pingedAt: string
  rows: number
}

// 管理页学生 DTO：数据库行 student_number 对外统一为 studentNumber，data 为已解析的 jsonb 对象
export interface AdminStudent {
  id: number
  name: string
  studentNumber: string
  data: Record<string, unknown>
}

// 学生表可写字段的校验规则：姓名与学号必填，长度上限避免异常写入
export const studentFieldsSchema = {
  name: z.string().trim().min(1, '请输入姓名').max(100, '姓名不能超过 100 个字符'),
  studentNumber: z.string().trim().min(1, '请输入学号').max(100, '学号不能超过 100 个字符'),
}

// data 列固定为 JSON 对象，与建表默认值 '{}' 保持一致
export const studentDataSchema = z.record(z.string(), z.unknown())

// 新增：姓名与学号必填，data 可选（缺省走数据库默认值）
export const studentCreateSchema = z.object({
  ...studentFieldsSchema,
  data: studentDataSchema.optional(),
})

// 修改：允许只提交部分字段，但至少要有一个字段
export const studentUpdateSchema = z
  .object({
    name: studentFieldsSchema.name.optional(),
    studentNumber: studentFieldsSchema.studentNumber.optional(),
    data: studentDataSchema.optional(),
  })
  .refine((value) => value.name !== undefined || value.studentNumber !== undefined || value.data !== undefined, {
    message: '至少需要提供一个待更新字段',
  })

export type StudentCreateInput = z.infer<typeof studentCreateSchema>
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>

// 表单态：data 以 JSON 文本编辑，提交前校验并解析为对象
export const studentFormSchema = z.object({
  ...studentFieldsSchema,
  dataText: z.string().refine((value) => {
    try {
      return studentDataSchema.safeParse(JSON.parse(value)).success
    } catch {
      return false
    }
  }, 'data 必须是合法的 JSON 对象'),
})

export type StudentFormInput = z.infer<typeof studentFormSchema>

// 记录内容语言，与 i18n `language` 一致（BCP 47 标签）；界面路由仍使用 i18n `code`（zh / en）
export const recordLanguages = ['zh-CN', 'en-US'] as const
export type RecordLanguage = (typeof recordLanguages)[number]

// 兼容旧值 'zh'/'en' 与下划线写法，统一归一为 BCP 47 标签
export function normalizeRecordLanguage(value: unknown): RecordLanguage | undefined {
  if (typeof value !== 'string') return undefined
  const tag = value.trim().toLowerCase().replace('_', '-')
  if (tag === 'zh' || tag === 'zh-hans' || tag === 'zh-cn' || tag === 'zh-hans-cn') return 'zh-CN'
  if (tag === 'en' || tag === 'en-us') return 'en-US'
  return undefined
}

export const recordLanguageSchema = z.preprocess(
  (value) => normalizeRecordLanguage(value) ?? value,
  z.enum(recordLanguages),
)

export function isRecordLanguage(value: unknown): value is RecordLanguage {
  return typeof value === 'string' && (recordLanguages as readonly string[]).includes(value)
}

// 管理页保存记录 DTO：records 表包含 id、data（已解析的 jsonb 对象）、public 布尔列与 language 文本列
export interface AdminRecord {
  id: number
  data: Record<string, unknown>
  public: boolean
  language: RecordLanguage
}

// data 列固定为 JSON 对象，与建表默认值 '{}' 保持一致
export const recordDataSchema = z.record(z.string(), z.unknown())

// 新增：data 可选，缺省由服务端写入 '{}'；public 可选，缺省为 false；language 可选，缺省为 'zh-CN'
export const recordCreateSchema = z.object({
  data: recordDataSchema.optional(),
  public: z.boolean().optional(),
  language: recordLanguageSchema.optional(),
})

// 修改：允许只提交 data、public 或 language，但至少要有一个字段
export const recordUpdateSchema = z
  .object({
    data: recordDataSchema.optional(),
    public: z.boolean().optional(),
    language: recordLanguageSchema.optional(),
  })
  .refine(
    (value) => value.data !== undefined || value.public !== undefined || value.language !== undefined,
    {
      message: '至少需要提供一个待更新字段',
    },
  )

export type RecordCreateInput = z.infer<typeof recordCreateSchema>
export type RecordUpdateInput = z.infer<typeof recordUpdateSchema>

// 表单态：data 以 JSON 文本编辑，提交前校验并解析为对象
export const recordFormSchema = z.object({
  dataText: z.string().refine((value) => {
    try {
      return recordDataSchema.safeParse(JSON.parse(value)).success
    } catch {
      return false
    }
  }, 'data 必须是合法的 JSON 对象'),
})

export type RecordFormInput = z.infer<typeof recordFormSchema>
