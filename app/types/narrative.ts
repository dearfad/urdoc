// 叙事医学单页包含的内容区块
export type NarrativeSectionKey =
  | 'case'
  | 'story'
  | 'conversation'
  | 'discussion'
  | 'comment'
  | 'avatar'
  | 'illustration'

// 各区块的生成 / 显示开关
export type NarrativeFlags = Record<NarrativeSectionKey, boolean>

// 设定卡片中的两类开关
export type NarrativeSettingKind = 'generate' | 'show'

// 显示模板元数据：仅描述选择器所需的展示信息；
// 模板的排版与布局完全由对应的单文件组件自行实现，不在此声明。
export interface NarrativeTemplateMeta {
  id: string // 与 #nm-sheet 上的 data-nm-template 值一致
  label: string // 选择器显示名
  description: string // 风格简述
  icon: string // i-lucide-* 图标名
  swatch: [string, string, string] // 选择器预览色卡三段色（取模板主色 + 纸张底色，色相差异明显便于区分）
  order?: number // 选择器排序；缺省按文件名排序。默认模板取 order 最小者
}

// 叙事单页的纯视图数据：与视觉完全解耦，模板切换不会触发这些数据重算
export interface NarrativeSheetData {
  diseaseName: string
  show: NarrativeFlags
  hasCase: boolean
  caseHeaders: [string, string][]
  caseOthers: [string, string][]
  patientName: string
  avatarSrc: string
  isAvatarGenerating: boolean
  storyContent: string
  conversationContent: string
  discussionContent: string
  commentContent: string
  generatingSection: string | null
  illustrationImages: { url: string; prompt: string }[]
  isIllustrationGenerating: boolean
  pendingIllustrations: number
}
