import type { RecordLanguage } from '~/types/admin'
import type { RecordStepKey, RecordStepMeta, SavedRecord } from '~/types/record'
import { resolveRecordLanguage } from '~/utils/locale'
import { useCaseStore } from '~/stores/case'
import { useStoryStore } from '~/stores/story'
import { useTestStore } from '~/stores/test'
import { useActStore } from '~/stores/act'
import { useRateStore } from '~/stores/rate'
import { useImageStore } from '~/stores/image'
import { useVideoStore } from '~/stores/video'
import { useAudioStore } from '~/stores/audio'

// 记录列表摘要：优先展示病例主诉，其次故事开头，最后退回字段名
export function savedRecordPreview(row: SavedRecord, emptyText = '暂无内容'): string {
  const content = row.data?.case?.content
  if (content && typeof content === 'object') {
    const isEn = row.language === 'en-US'
    const summary = isEn
      ? (content.chiefComplaint ?? content.name)
      : (content['主诉'] ?? content['姓名'])
    if (typeof summary === 'string' && summary.trim()) return summary.slice(0, 60)
    const keys = Object.keys(content)
    if (keys.length) return keys.slice(0, 5).join(isEn ? ', ' : '、')
  }
  const story = row.data?.story?.content
  if (typeof story === 'string' && story.trim()) return story.slice(0, 60)
  return emptyText
}

// 默认生成顺序：与仪表盘、侧边栏的历史顺序一致
export const DEFAULT_ORDER: RecordStepKey[] = ['case', 'story', 'test', 'act', 'rate', 'image', 'video', 'audio']

export const RECORD_STEP_META: Record<RecordStepKey, RecordStepMeta> = {
  case: {
    key: 'case',
    label: '生成病例',
    icon: 'i-lucide-file-text',
    to: '/cstar/case',
    description: '病史与临床信息',
  },
  story: {
    key: 'story',
    label: '编写故事',
    icon: 'i-lucide-book-open',
    to: '/cstar/story',
    description: '患者叙事脉络',
  },
  test: {
    key: 'test',
    label: '考核理论',
    icon: 'i-lucide-clipboard-check',
    to: '/cstar/test',
    description: '理论题目与作答',
  },
  act: {
    key: 'act',
    label: '互动实践',
    icon: 'i-lucide-message-square',
    to: '/cstar/act',
    description: '模拟问诊与测验',
  },
  rate: {
    key: 'rate',
    label: '评估能力',
    icon: 'i-lucide-bar-chart-3',
    to: '/cstar/rate',
    description: '临床能力评价',
  },
  image: {
    key: 'image',
    label: '图像创作',
    icon: 'i-lucide-image',
    to: '/multimodal/image',
    description: '头像与故事插图',
  },
  video: {
    key: 'video',
    label: '影像渲染',
    icon: 'i-lucide-video',
    to: '/multimodal/video',
    description: '患者影像短片',
  },
  audio: {
    key: 'audio',
    label: '音频合成',
    icon: 'i-lucide-volume-2',
    to: '/multimodal/audio',
    description: '语音与对话音频',
  },
}

// 单节内容的默认长度上限，避免八项内容齐全时提示词膨胀
export const SECTION_LIMIT = 3000

export interface ContentSection {
  title: string
  content: string
}

function asText(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function truncate(text: string, limit: number, language: RecordLanguage = 'zh-CN'): string {
  if (!Number.isFinite(limit) || text.length <= limit) return text
  return `${text.slice(0, limit)}\n${CONTEXT_LABELS[language].truncated(limit)}`
}

function section(title: string, value: unknown, limit: number, language: RecordLanguage = 'zh-CN'): ContentSection[] {
  const text = asText(value).trim()
  return text ? [{ title, content: truncate(text, limit, language) }] : []
}

// 上下文小节标题与字段前缀：作为模型输入时随输出语言切换，避免英文结果混入中文标签
const CONTEXT_LABELS = {
  'zh-CN': {
    case: '病例内容',
    story: '患者故事',
    conversation: '医患对话',
    discussion: '话题讨论',
    comment: '专家点评',
    test: '理论考核记录',
    act: '互动实践记录',
    rate: '能力评估报告',
    image: '图像创作结果',
    video: '影像渲染结果',
    audio: '音频合成结果',
    question: '题目：',
    userAnswer: '用户答案：',
    score: '得分：',
    doctor: '医生',
    patient: '患者',
    customPrompt: '自定义描述：',
    patientAvatar: (n: number) => `患者头像：已生成 ${n} 张`,
    generatedImage: (n: number) => `创作图像：已生成 ${n} 张`,
    illustration: (n: number) => `故事插图：已生成 ${n} 张`,
    synthesizedText: '已合成文本：',
    audioReady: '已生成音频',
    songReady: '已创作歌曲',
    savedSong: '已保存歌曲',
    currentAudio: '当前音频：',
    videoReady: (url: string) => `已生成患者影像：${url}`,
    truncated: (limit: number) => `…（本段内容较长，仅保留前 ${limit} 字）`,
  },
  'en-US': {
    case: 'Case content',
    story: 'Patient story',
    conversation: 'Doctor-patient dialogue',
    discussion: 'Topic discussion',
    comment: 'Expert commentary',
    test: 'Theory assessment record',
    act: 'Interactive practice record',
    rate: 'Competency assessment report',
    image: 'Image creation result',
    video: 'Video rendering result',
    audio: 'Audio synthesis result',
    question: 'Questions: ',
    userAnswer: 'User answers: ',
    score: 'Score: ',
    doctor: 'Doctor',
    patient: 'Patient',
    customPrompt: 'Custom description: ',
    patientAvatar: (n: number) => `Patient avatar: ${n} generated`,
    generatedImage: (n: number) => `Generated image: ${n} generated`,
    illustration: (n: number) => `Story illustration: ${n} generated`,
    synthesizedText: 'Synthesized text: ',
    audioReady: 'Audio generated',
    songReady: 'Song created',
    savedSong: 'Saved song',
    currentAudio: 'Current audio: ',
    videoReady: (url: string) => `Generated patient video: ${url}`,
    truncated: (limit: number) => `... (truncated to the first ${limit} characters)`,
  },
} as const

export function getContextLabels(language: RecordLanguage = 'zh-CN') {
  return CONTEXT_LABELS[language]
}

// 读取某个步骤此刻已存在的内容。不依赖生成顺序，缺失内容直接跳过。
export function readStepSections(
  key: RecordStepKey,
  limit = SECTION_LIMIT,
  language: RecordLanguage = 'zh-CN',
): ContentSection[] {
  const labels = getContextLabels(language)
  switch (key) {
    case 'case': {
      return section(labels.case, useCaseStore().case.content, limit, language)
    }
    case 'story': {
      const storyStore = useStoryStore()
      return [
        ...section(labels.story, storyStore.story.content, limit, language),
        ...section(labels.conversation, storyStore.conversation.content, limit, language),
        ...section(labels.discussion, storyStore.discussion.content, limit, language),
        ...section(labels.comment, storyStore.comment.content, limit, language),
      ]
    }
    case 'test': {
      const test = useTestStore().test
      const parts: string[] = []
      if (test.content) parts.push(`${labels.question}${asText(test.content)}`)
      if (test.userAnswers) parts.push(`${labels.userAnswer}${asText(test.userAnswers)}`)
      if (test.score !== null && test.score !== undefined) parts.push(`${labels.score}${test.score}`)
      return parts.length ? [{ title: labels.test, content: truncate(parts.join('\n'), limit, language) }] : []
    }
    case 'act': {
      const act = useActStore().act
      const parts: string[] = []
      if (act.content?.length) {
        parts.push(
          act.content
            .filter((m) => m.content)
            .map((m) => `${m.role === 'user' ? labels.doctor : labels.patient}：${m.content}`)
            .join('\n'),
        )
      }
      if (act.quiz) {
        const quiz: string[] = [`${labels.question}${asText(act.quiz)}`]
        if (act.userAnswers) quiz.push(`${labels.userAnswer}${asText(act.userAnswers)}`)
        if (act.quizScore !== null && act.quizScore !== undefined) quiz.push(`${labels.score}${act.quizScore}`)
        parts.push(quiz.join('\n'))
      }
      return parts.length ? [{ title: labels.act, content: truncate(parts.join('\n\n'), limit, language) }] : []
    }
    case 'rate': {
      return section(labels.rate, useRateStore().rate.content, limit, language)
    }
    case 'image': {
      const imageStore = useImageStore()
      const parts: string[] = []
      if (imageStore.prompt?.trim()) parts.push(`${labels.customPrompt}${imageStore.prompt.trim()}`)
      if (imageStore.faceOriginalUrls.length) parts.push(labels.patientAvatar(imageStore.faceOriginalUrls.length))
      if (imageStore.generateOriginalUrls.length) {
        parts.push(labels.generatedImage(imageStore.generateOriginalUrls.length))
      }
      if (imageStore.illustrationOriginalUrls.length) {
        parts.push(labels.illustration(imageStore.illustrationOriginalUrls.length))
      }
      return parts.length ? [{ title: labels.image, content: truncate(parts.join('\n'), limit, language) }] : []
    }
    case 'video': {
      const videoStore = useVideoStore()
      return videoStore.videoUrl
        ? [{ title: labels.video, content: truncate(labels.videoReady(videoStore.videoUrl), limit, language) }]
        : []
    }
    case 'audio': {
      const audioStore = useAudioStore()
      const texts = Object.keys(audioStore.cache)
      const parts: string[] = []
      if (texts.length) parts.push(`${labels.synthesizedText}\n${texts.join('\n')}`)
      // 音频二进制（data URL / base64）不写入提示词上下文，仅保留简短标记；
      // 歌曲是否存在由签名中的音频指纹负责感知，见 getStepSignatures
      if (audioStore.songBase64 || audioStore.songUrl) parts.push(labels.songReady)
      else if (audioStore.savedSongUrl) parts.push(labels.savedSong)
      else if (audioStore.audioUrl) parts.push(labels.audioReady)
      return parts.length ? [{ title: labels.audio, content: truncate(parts.join('\n'), limit, language) }] : []
    }
  }
}

// 患者自述场景：只提供身份、症状体征与检查结果，剔除诊断 / 治疗 / 手术 / 病理字段，
// 并排除含专业点评的「话题讨论」「专家点评」，使患者以尚未获知诊断、前来咨询的视角叙述
const PATIENT_EXCLUDED_CASE_KEYS = new Set([
  '诊断',
  '治疗',
  '手术',
  '病理',
  'diagnosis',
  'treatment',
  'surgery',
  'pathology',
])

export function buildPatientStatementBrief(limit = SECTION_LIMIT): string {
  const language = resolveRecordLanguage()
  const labels = getContextLabels(language)
  const content = useCaseStore().case.content
  const sections: ContentSection[] = []
  if (content && typeof content === 'object' && !Array.isArray(content)) {
    const filtered = Object.fromEntries(
      Object.entries(content).filter(([key]) => !PATIENT_EXCLUDED_CASE_KEYS.has(key.trim().toLowerCase())),
    )
    sections.push(...section(labels.case, filtered, limit, language))
  }
  const storyStore = useStoryStore()
  sections.push(
    ...section(labels.story, storyStore.story.content, limit, language),
    ...section(labels.conversation, storyStore.conversation.content, limit, language),
  )
  return sections.map((item) => `## ${item.title}\n${item.content}`).join('\n\n').trim()
}

// 按当前顺序收集除目标步骤外的全部已有内容；order 缺项时自动补齐，保证自由顺序下不丢上下文
export function collectExistingContent(
  exclude: RecordStepKey | null,
  order: RecordStepKey[],
  limit = SECTION_LIMIT,
  language: RecordLanguage = 'zh-CN',
): ContentSection[] {
  const keys = [...order, ...DEFAULT_ORDER.filter((key) => !order.includes(key))]
  const sections: ContentSection[] = []
  for (const key of keys) {
    if (key === exclude) continue
    if (!DEFAULT_ORDER.includes(key)) continue
    sections.push(...readStepSections(key, limit, language))
  }
  return sections
}

// 轻量内容指纹：长度 + 等距采样，避免流式逐 token 更新时对长文本做全量哈希
export function fingerprint(text: string): string {
  if (!text) return ''
  const step = Math.max(1, Math.ceil(text.length / 64))
  let sample = ''
  for (let i = 0; i < text.length; i += step) sample += text[i]
  return `${text.length}:${sample}`
}

// 八个步骤的内容签名。签名使用未截断的完整内容，保证上游细小改动也能被感知。
export function getStepSignatures(): Record<RecordStepKey, string> {
  const result = {} as Record<RecordStepKey, string>
  for (const key of DEFAULT_ORDER) {
    const sections = readStepSections(key, Number.POSITIVE_INFINITY)
    const text = sections.map((s) => `${s.title}\n${s.content}`).join('\n\n')
    if (key === 'image') {
      // 图像正文只统计张数，重新生成同张数图片时签名不变，会让「上游已更新」标记无法清除。
      // 附一份图片链接指纹，使每次重新生成都刷新快照；仅用于签名，不写回提示词上下文。
      const imageStore = useImageStore()
      const urls = [
        ...imageStore.faceOriginalUrls,
        ...imageStore.generateOriginalUrls,
        ...imageStore.illustrationOriginalUrls,
      ]
      const urlFingerprint = urls.length ? fingerprint(urls.join('|')) : ''
      result[key] = urlFingerprint ? `${fingerprint(text)}|${urlFingerprint}` : fingerprint(text)
      continue
    }
    if (key === 'audio') {
      // 与图像一致：正文只保留简短标记，另附音频数据指纹，使重新生成歌曲或读取历史歌曲都刷新状态
      const audioStore = useAudioStore()
      const markers = [
        audioStore.songBase64 ? fingerprint(audioStore.songBase64) : '',
        audioStore.savedSongUrl ?? '',
        audioStore.audioUrl && !audioStore.songBase64 ? fingerprint(audioStore.audioUrl) : '',
      ].filter(Boolean)
      result[key] = markers.length ? `${fingerprint(text)}|${markers.join('|')}` : fingerprint(text)
      continue
    }
    result[key] = fingerprint(text)
  }
  return result
}
