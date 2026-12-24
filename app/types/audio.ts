import { z } from 'zod'

// 歌曲创作方案：一次对话调用同时产出风格描述（caption / style）与歌词（lyrics）
export const SongPlanSchema = z.object({
  caption: z.string().trim().min(1, 'caption 不能为空'),
  lyrics: z.string(),
})

export type SongPlan = z.infer<typeof SongPlanSchema>

// 歌曲创作流程状态：提示词策划 → 音乐模型创作 → 完成 / 失败
export type SongStatus = 'idle' | 'planning' | 'generating' | 'error'
