import type { RecordLanguage } from '~/types/admin'
import type { NarrativeFlags } from '~/types/narrative'
import type { NarrativePlanStep, NarrativeTaskKey, RecordFlowNode, RecordStepKey, SavedRecord } from '~/types/record'
import { orderCaseContent } from '~/types/case'
import { useChatApi } from '~/composables/useChatApi'
import { resolveRecordLanguage } from '~/utils/locale'
import { DEFAULT_ORDER, RECORD_STEP_META, getStepSignatures } from '~/utils/recordContent'
import { revokeObjectUrl } from '~/utils/image'

// 顺序结构与快照结构变更后提升版本号，使旧的本地设定失效并重新应用默认值
// 2026-12-24a：音频步骤签名改为轻量标记 + 音频指纹，旧快照需重建避免误报「需重新生成」
const VERSION = '2026-12-24a'

// 每个主项在叙事医学中对应的子任务，顺序为原有的子步骤执行顺序
const NARRATIVE_TASKS: Partial<Record<RecordStepKey, NarrativeTaskKey[]>> = {
  case: ['case'],
  story: ['story', 'conversation', 'discussion', 'comment'],
  image: ['avatar', 'illustration'],
}

function isValidOrder(next: unknown): next is RecordStepKey[] {
  return (
    Array.isArray(next) &&
    next.length === DEFAULT_ORDER.length &&
    DEFAULT_ORDER.every((key) => (next as string[]).includes(key))
  )
}

function isGenerating(status: string): boolean {
  return status === 'streaming' || status === 'submitted'
}

export const useRecordStore = defineStore('record', () => {
  const version = ref(VERSION)
  syncStoreVersion(VERSION, 'pinia:record')

  const id = ref(0)
  // 显式指定的语言（读取的历史记录或转换目标）；null 表示新记录跟随当前界面语言
  const languageOverride = ref<RecordLanguage | null>(null)
  // 当前记录内容语言（BCP 47 标签），与 records.language 列一致
  const language = computed<RecordLanguage>({
    get: () => languageOverride.value ?? resolveRecordLanguage(),
    set: (value) => {
      languageOverride.value = value
    },
  })

  // 未保存记录使用稳定的临时 key，多次重新生成头像时覆盖同一对象，不产生孤立 Blob
  function createTempId() {
    return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  }
  const tempId = ref(createTempId())

  // 全局唯一的生成顺序，八个页面共享并持久化
  const order = ref<RecordStepKey[]>([...DEFAULT_ORDER])

  // 各节点「最近一次内容稳定变化」时记录的全体内容签名，用于判断上游是否已改变
  const snapshots = ref<Partial<Record<RecordStepKey, Record<string, string>>>>({})

  // 核心数据源
  const caseStore = useCaseStore()
  const storyStore = useStoryStore()
  const testStore = useTestStore()
  const actStore = useActStore()
  const rateStore = useRateStore()
  const imageStore = useImageStore()
  const audioStore = useAudioStore()
  const videoStore = useVideoStore()

  // case / story 共用一个单例 Chat，其余场景各自独立，需分别读取完成状态
  const chatApi = useChatApi()

  const signatures = computed(() => getStepSignatures())

  // 已有内容的节点，若当前顺序中位于其前的任一节点内容发生变化，则提示需要重新生成
  const needsRegenerate = computed<Record<RecordStepKey, boolean>>(() => {
    const sig = signatures.value
    const result = {} as Record<RecordStepKey, boolean>
    for (const key of DEFAULT_ORDER) {
      if (!sig[key]) {
        result[key] = false
        continue
      }
      const base = snapshots.value[key] ?? sig
      const index = order.value.indexOf(key)
      result[key] = DEFAULT_ORDER.some((other) => {
        if (other === key) return false
        return order.value.indexOf(other) < index && (base[other] ?? '') !== (sig[other] ?? '')
      })
    }
    return result
  })

  const generating = computed<Record<RecordStepKey, boolean>>(() => {
    const chatStatus = chatApi.status.value
    const currentType = chatApi.currentType.value ?? ''
    return {
      case: isGenerating(chatStatus) && currentType.startsWith('case'),
      story: isGenerating(chatStatus) && currentType.startsWith('story'),
      test: isGenerating(testStore.status),
      // 互动实践的 Chat 实例位于组件内部，无可靠的全局生成状态，统一按未生成中处理
      act: false,
      rate: isGenerating(rateStore.status),
      image: isGenerating(imageStore.status),
      video: isGenerating(videoStore.status),
      // 歌曲策划（对话）与语音/歌曲合成分别由 songBusy、synthesizeStatus 驱动
      audio: audioStore.songBusy || audioStore.status === 'loading',
    }
  })

  const nodes = computed<RecordFlowNode[]>(() =>
    order.value.map((key, index) => ({
      ...RECORD_STEP_META[key],
      index,
      hasContent: !!signatures.value[key],
      isGenerating: generating.value[key],
      needsRegenerate: needsRegenerate.value[key],
    })),
  )

  // 首次进入时为已有内容建立基准快照，避免历史数据造成满屏「需重新生成」误报
  if (import.meta.client) {
    const sig = signatures.value
    for (const key of DEFAULT_ORDER) {
      if (!snapshots.value[key] && sig[key]) {
        snapshots.value[key] = { ...sig }
      }
    }
  }

  // 内容稳定变化后刷新该节点快照；约 200ms 防抖避开流式中间态与自动校验/修正链
  const pending = new Set<RecordStepKey>()
  let timer: ReturnType<typeof setTimeout> | null = null
  watch(
    signatures,
    (next, prev) => {
      if (!import.meta.client) return
      const changed = prev
        ? DEFAULT_ORDER.filter((key) => prev[key] !== next[key])
        : DEFAULT_ORDER.filter((key) => next[key])
      if (!changed.length) return
      for (const key of changed) pending.add(key)
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        const sig = signatures.value
        for (const key of pending) {
          if (sig[key]) snapshots.value[key] = { ...sig }
          else delete snapshots.value[key]
        }
        pending.clear()
        timer = null
      }, 200)
    },
    { immediate: true },
  )

  function setOrder(next: RecordStepKey[]) {
    if (!isValidOrder(next)) return
    order.value = [...next]
  }

  function moveStep(key: RecordStepKey, delta: number) {
    const from = order.value.indexOf(key)
    const to = from + delta
    if (from < 0 || to < 0 || to >= order.value.length) return
    const next = [...order.value]
    next.splice(from, 1)
    next.splice(to, 0, key)
    order.value = next
  }

  function restoreDefaultOrder() {
    order.value = [...DEFAULT_ORDER]
  }

  // 叙事医学按当前顺序执行已开启的主项，子任务就近跟随所属主项
  function getNarrativePlan(flags: NarrativeFlags): NarrativePlanStep[] {
    const plan: NarrativePlanStep[] = []
    for (const step of order.value) {
      const tasks = (NARRATIVE_TASKS[step] ?? []).filter((task) => flags[task])
      if (tasks.length) plan.push({ step, tasks })
    }
    return plan
  }

  // 0 表示尚未保存的新记录；读取或保存成功后写回数据库中的真实 id
  function setId(next: number | string) {
    const value = Number(next)
    const normalized = Number.isInteger(value) && value >= 0 ? value : 0
    // 从已有记录切回新记录时换一个临时 key；本来就是新记录则保留，避免重复生成残留
    if (normalized === 0 && id.value !== 0) tempId.value = createTempId()
    id.value = normalized
  }

  function regenerateTempId() {
    tempId.value = createTempId()
  }

  // 将读取的数据库记录写回各业务 store；返回 false 表示记录中没有可读取的内容
  function applySavedRecord(row: SavedRecord): boolean {
    const recordLanguage = row.language ?? 'zh-CN'
    const caseContent = row.data?.case?.content
    const storyContent = row.data?.story?.content
    const conversation = row.data?.story?.conversation
    const discussion = row.data?.story?.discussion
    const comment = row.data?.story?.comment
    const testContent = row.data?.test?.content
    const hasCase = !!caseContent && typeof caseContent === 'object' && Object.keys(caseContent).length > 0
    const hasStory = typeof storyContent === 'string' && storyContent.trim().length > 0
    const hasTest =
      !!testContent &&
      (typeof testContent === 'string' ? testContent.trim().length > 0 : Object.keys(testContent).length > 0)
    // 头像与歌曲只存 1/0 标记；Data API 可能把 jsonb 里的数字转成字符串，统一按数字比较
    const hasSavedAvatar = Number(row.data?.image?.avatar) === 1
    const hasSavedSong = Number(row.data?.audio?.song) === 1
    if (
      !hasCase &&
      !hasStory &&
      !hasTest &&
      !hasSavedAvatar &&
      !hasSavedSong &&
      !conversation &&
      !discussion &&
      !comment
    ) {
      return false
    }

    caseStore.case.content = hasCase ? orderCaseContent(caseContent, recordLanguage) : null
    storyStore.story.content = hasStory ? (storyContent as string) : null
    storyStore.conversation.content = typeof conversation === 'string' ? conversation : null
    storyStore.discussion.content = typeof discussion === 'string' ? discussion : null
    storyStore.comment.content = typeof comment === 'string' ? comment : null
    testStore.test.content = hasTest ? (testContent as string) : null
    languageOverride.value = recordLanguage
    // 先释放当前内存里的 blob: URL，再写入历史头像链接
    imageStore.faceOriginalUrls.forEach(revokeObjectUrl)
    imageStore.faceOriginalUrls = hasSavedAvatar ? [`/api/blob/records/${row.id}/avatar.jpg`] : []
    // 清空内存中的歌曲/语音，避免读取历史记录后把上一首歌误存到当前记录
    audioStore.reset()
    // 恢复历史歌曲的 Blob 地址，供歌曲创作页直接播放
    audioStore.setSavedSongUrl(hasSavedSong ? `/api/blob/records/${row.id}/song.mp3` : null)
    setId(row.id)
    return true
  }

  // clearInputs 供「清空记录」使用：连同用户录入的自定义要点、病历教科书设定一起清掉。
  // 叙事医学单页的全量重置依赖这些设定继续生成，因此默认不清。
  function reset(options: { clearInputs?: boolean } = {}) {
    id.value = 0
    languageOverride.value = null
    regenerateTempId()
    snapshots.value = {}
    caseStore.reset()
    storyStore.reset()
    testStore.reset()
    actStore.reset()
    rateStore.reset()
    imageStore.reset()
    audioStore.reset()
    videoStore.reset()
    if (options.clearInputs) useStateStore().resetInputs()
  }

  return {
    version,
    id,
    language,
    tempId,
    order,
    snapshots,
    nodes,
    setId,
    regenerateTempId,
    applySavedRecord,
    setOrder,
    moveStep,
    restoreDefaultOrder,
    getNarrativePlan,
    reset,
  }
},
{
  unstorage: {
    omit: ['language'], // language 为派生值（跟随界面语言或 languageOverride），无需持久化
  },
},
)
