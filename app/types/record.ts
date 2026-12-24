import type { CaseContent } from '~/types/case'
import type { RecordLanguage } from '~/types/admin'

// 全局生成顺序的步骤标识，与八个内容页面一一对应
export type RecordStepKey = 'case' | 'story' | 'test' | 'act' | 'rate' | 'image' | 'video' | 'audio'

// /api/records 返回的数据库记录；public 标记用于区分公开记录，language 为内容语言
export interface SavedRecord {
  id: number
  public?: boolean
  language?: RecordLanguage
  data: {
    case?: { content?: CaseContent | null }
    story?: {
      content?: string | null
      conversation?: string | null
      discussion?: string | null
      comment?: string | null
    }
    test?: { content?: unknown }
    image?: { avatar?: number | string }
    audio?: { song?: number | string }
  } | null
}

// 步骤元数据：流程示意图、上下文注入与叙事计划共用
export interface RecordStepMeta {
  key: RecordStepKey
  label: string
  icon: string
  to: string
  description: string
}

// 流程示意图节点：状态全部由 record store 派生，不持久化
export interface RecordFlowNode extends RecordStepMeta {
  index: number
  hasContent: boolean
  isGenerating: boolean
  needsRegenerate: boolean
}

// 叙事医学中可生成的子任务，与 app/types/narrative.ts 的开关一一对应
export type NarrativeTaskKey =
  | 'case'
  | 'story'
  | 'conversation'
  | 'discussion'
  | 'comment'
  | 'avatar'
  | 'illustration'

// 按 record 顺序展开后的叙事医学计划项：同一主项的子任务就近串行执行
export interface NarrativePlanStep {
  step: RecordStepKey
  tasks: NarrativeTaskKey[]
}
