import minimaxMusic3 from './workflows/audio-minimax-music-3.json'
import yue2Text2Music from './workflows/audio-yue2-text2music.json'
import aceMusicFlash from './workflows/audio-ace-music-flash.json'
import aceMusicFlashYue2 from './workflows/audio-ace-music-flash-yue2.json'

// 音频场景的本地 ComfyUI 内置预制模板（均为「导出工作流 (API)」格式，原样保留）。
// 不在 server/api 下使用 index.ts 命名，避免被扫描成额外路由。

export const DEFAULT_T2M_TEMPLATE = 'audio-minimax-music-3'

interface AudioWorkflowTemplate {
  label: string
  workflow: Record<string, any>
}

const WORKFLOW_TEMPLATES: Record<string, AudioWorkflowTemplate> = {
  [DEFAULT_T2M_TEMPLATE]: {
    label: 'MiniMax Music 3',
    workflow: minimaxMusic3 as Record<string, any>,
  },
  'audio-yue2-text2music': {
    label: 'YuE2 Text to Music',
    workflow: yue2Text2Music as Record<string, any>,
  },
  'audio-ace-music-flash': {
    label: 'ACE Music Flash',
    workflow: aceMusicFlash as Record<string, any>,
  },
  'audio-ace-music-flash-yue2': {
    label: 'ACE Music Flash + YuE2',
    workflow: aceMusicFlashYue2 as Record<string, any>,
  },
}

// 每次返回深拷贝，避免注入文本与种子时污染内置常量
export function resolveAudioTemplate(id?: string): Record<string, any> {
  const key = id || DEFAULT_T2M_TEMPLATE
  const entry = WORKFLOW_TEMPLATES[key]
  if (!entry) {
    throw createError({ statusCode: 400, statusMessage: `未知的本地 ComfyUI 音频模板：${key}` })
  }
  return structuredClone(entry.workflow)
}
