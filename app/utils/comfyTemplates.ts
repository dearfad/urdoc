// 音频本地 ComfyUI 模板选项，取值与 server/api/audio/providers/templates.ts 的模板 ID 保持一致
export const DEFAULT_AUDIO_T2M_TEMPLATE = 'audio-minimax-music-3'

export interface ComfyTemplateOption {
  label: string
  value: string
}

export const AUDIO_T2M_OPTIONS: ComfyTemplateOption[] = [
  { label: 'MiniMax Music 3', value: 'audio-minimax-music-3' },
  { label: 'YuE2 Text to Music', value: 'audio-yue2-text2music' },
  { label: 'ACE Music Flash', value: 'audio-ace-music-flash' },
  { label: 'ACE Music Flash + YuE2', value: 'audio-ace-music-flash-yue2' },
]
