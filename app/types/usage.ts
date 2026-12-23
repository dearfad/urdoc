import { z } from 'zod'

// 使用统计：页面与功能的 key 白名单，前后端共用（服务端过滤非法 key，客户端只上报白名单内路径）
// key 约定：page:<route>（route 为去掉语言前缀与动态段的规范路径）、feature:<name>
// 表结构见 server/db/migrations/004_usage_pg.sql

// 页面白名单：规范路径（不含语言前缀、不含首尾斜杠）；docs 动态页（docs/[...slug]）统一归并为 docs
export const USAGE_PAGES: string[] = [
  '/',
  'dashboard',
  'cstar/act',
  'cstar/case',
  'cstar/rate',
  'cstar/story',
  'cstar/test',
  'multimodal/audio',
  'multimodal/image',
  'multimodal/video',
  'docs',
  'project',
  'project/clinical-simulation',
  'project/clinical-simulation/higher-education-reform-research',
  'project/pedagogical-research',
  'project/pedagogical-research/model-selection',
  'project/narrative-medicine',
  'settings',
  'user',
]

// 功能白名单：在对应服务端接口成功路径内累加
export const USAGE_FEATURES: string[] = ['chat', 'image', 'video', 'audio', 'record-save']

// 上报约束：单次批量条数与单条增量上限，防止异常请求刷高计数或撑大包体
export const USAGE_BATCH_MAX = 20
export const USAGE_DELTA_MAX = 50

// 单条上报事件：key 为 page:/feature: 前缀键，delta 为正整数增量
export const usageEventSchema = z.object({
  key: z.string().trim().min(1, 'key 不能为空').max(100, 'key 过长'),
  delta: z.number().int('delta 必须为整数').min(1, 'delta 至少为 1').max(USAGE_DELTA_MAX, 'delta 过大'),
})

// 批量上报请求体：events 至少 1 条、至多 USAGE_BATCH_MAX 条
export const usageReportSchema = z.object({
  events: z.array(usageEventSchema).min(1, '至少上报 1 条事件').max(USAGE_BATCH_MAX, '单次上报条数过多'),
})

export type UsageReportInput = z.infer<typeof usageReportSchema>

// 管理页使用统计 DTO：单条计数项，count 统一为 number（Data API 可能把 bigint 返回为字符串）
export interface UsageCounterItem {
  key: string
  count: number
  updatedAt: string
}

// 管理页使用统计响应：items 为全部计数项，checkedAt 为本次读取时间
export interface UsageStatus {
  items: UsageCounterItem[]
  checkedAt: string
}