<template>
  <!-- 显示模板「丹书」：竖排版式——朱砂红题额、竖排疾病名、桌面端竖排目录轨、
       印章式病例签条与朱砂落款印。与传统横排卡片列表根本不同的版面语言。
       根节点必须保留 id="nm-sheet" 与 data-nm-template，供截屏与全屏定位。
       全部样式内嵌于本文件，不依赖全局 CSS。 -->
  <article
    id="nm-sheet"
    class="nm-sheet nm-danshu relative mx-auto flex w-full max-w-4xl flex-col"
    data-nm-template="vermilion"
    :aria-label="t('narrative.sheet.ariaLabel')"
  >
    <!-- ========== 开篇：丹书题额 ========== -->
    <header class="nm-ds-hero">
      <div class="nm-ds-grain pointer-events-none absolute inset-0" aria-hidden="true" />
      <div class="nm-ds-hero-inner relative">
        <!-- 顶栏：刊名 + 期号 -->
        <div class="nm-ds-hero-top">
          <p class="nm-ds-wordmark">{{ t('narrative.templateText.vermilion.wordmark') }}</p>
          <p class="nm-ds-hero-meta">{{ t('narrative.templateText.vermilion.heroMeta') }}</p>
        </div>

        <!-- 主体：右侧「丹书」题额 + 左侧竖排疾病名 -->
        <div class="nm-ds-hero-main">
          <div class="nm-ds-title-col">
            <p class="nm-ds-kicker">HUMANITIES IN CLINICAL PRACTICE</p>
            <h1 class="nm-ds-title">{{ data.diseaseName || t('narrative.sheet.diseaseFallback') }}</h1>
            <p class="nm-ds-sub">{{ t('narrative.templateText.vermilion.sub') }}</p>
          </div>
          <div class="nm-ds-plaque" aria-hidden="true">
            <span v-for="char in plaqueChars" :key="char" class="nm-ds-plaque-char">{{ char }}</span>
            <span class="nm-ds-plaque-seal">{{ t('narrative.templateText.vermilion.seal') }}</span>
          </div>
        </div>

        <!-- 底栏：金线 + 版本行 -->
        <div class="nm-ds-hero-bottom">
          <span class="nm-ds-hero-rule" aria-hidden="true" />
          <p class="nm-ds-hero-edition">{{ t('narrative.templateText.vermilion.edition') }}</p>
        </div>
      </div>
    </header>

    <!-- ========== 正文：目录轨 + 章节流 ========== -->
    <div class="nm-ds-body">
      <!-- 桌面端竖排目录轨：随滚动高亮当前章节 -->
      <nav class="nm-ds-rail hidden lg:flex" :aria-label="t('narrative.sheet.tocAria')">
        <span class="nm-ds-rail-line" aria-hidden="true" />
        <button
          v-for="block in visibleBlocks"
          :key="block.key"
          type="button"
          class="nm-ds-rail-item"
          :aria-current="activeSection === block.key ? 'true' : undefined"
          @click="scrollToSection(block.key)"
        >
          <span class="nm-ds-rail-num">{{ sectionIndex[block.key] }}</span>
          <span class="nm-ds-rail-label">{{ block.label }}</span>
        </button>
        <span class="nm-ds-rail-end" aria-hidden="true">{{ t('narrative.templateText.vermilion.railEnd') }}</span>
      </nav>

      <!-- 章节流 -->
      <div class="nm-ds-flow">
        <!-- 病例：印章式身份签条 + 头像 -->
        <section v-if="data.show.case" id="nm-section-case" class="nm-ds-section" data-nm-section="case">
          <header class="nm-ds-head">
            <span class="nm-ds-head-num" aria-hidden="true">{{ sectionIndex.case }}</span>
            <div class="nm-ds-head-text">
              <h2 class="nm-ds-head-title">{{ caseBlock.label }}</h2>
              <p class="nm-ds-head-hint">{{ caseBlock.hint }}</p>
            </div>
            <span class="nm-ds-head-badge">{{ caseBlock.badge }}</span>
          </header>

          <div class="nm-ds-case">
            <!-- 身份签条：竖排姓名 / 性别 / 年龄 -->
            <div v-if="data.hasCase" class="nm-ds-slips">
              <div v-for="[field, value] in caseIdentity" :key="field" class="nm-ds-slip">
                <span class="nm-ds-slip-label">{{ field }}</span>
                <span class="nm-ds-slip-value">{{ value }}</span>
              </div>
            </div>

            <!-- 主诉导语 -->
            <div v-if="caseChiefComplaint" class="nm-ds-complaint">
              <p class="nm-ds-complaint-label">{{ chiefComplaintLabel }}</p>
              <p class="nm-ds-complaint-text">{{ caseChiefComplaint }}</p>
            </div>

            <!-- 头像：印章式方框 -->
            <aside v-if="data.show.avatar" class="nm-ds-patient">
              <div class="nm-ds-avatar relative aspect-square w-full overflow-hidden">
                <img
                  :src="data.avatarSrc"
                  :alt="t('narrative.sheet.avatarAlt', { name: data.patientName })"
                  width="1024"
                  height="1024"
                  class="h-full w-full object-cover"
                />
                <div class="nm-ds-avatar-ring pointer-events-none absolute inset-0" />
                <Transition name="nm-fade">
                  <div
                    v-if="data.isAvatarGenerating"
                    class="nm-ds-avatar-mask absolute inset-0 z-10 flex flex-col items-center justify-center gap-2"
                  >
                    <UIcon name="i-lucide-loader-circle" class="animate-spin text-2xl" />
                    <span class="text-xs font-medium">{{ t('narrative.sheet.avatarGenerating') }}</span>
                  </div>
                </Transition>
              </div>
              <p class="nm-ds-patient-caption">PATIENT FILE</p>
            </aside>

            <!-- 其余字段：档案行 -->
            <div v-if="caseDossier.length" class="nm-ds-dossier">
              <section v-for="[field, value] in caseDossier" :key="field" class="nm-ds-dossier-entry">
                <h3 class="nm-ds-dossier-label">{{ field }}</h3>
                <p class="nm-ds-dossier-value">{{ value }}</p>
              </section>
            </div>
          </div>
        </section>

        <!-- 其余章节：故事 / 对话 / 讨论 / 点评 -->
        <section
          v-for="block in storyBlocks"
          :id="`nm-section-${block.key}`"
          :key="block.key"
          class="nm-ds-section"
          :data-nm-section="block.key"
        >
          <header class="nm-ds-head">
            <span class="nm-ds-head-num" aria-hidden="true">{{ sectionIndex[block.key] }}</span>
            <div class="nm-ds-head-text">
              <h2 class="nm-ds-head-title">{{ block.label }}</h2>
              <p class="nm-ds-head-hint">{{ block.hint }}</p>
            </div>
            <span class="nm-ds-head-badge">{{ block.badge }}</span>
          </header>

          <div class="nm-ds-content">
            <NarrativeBlockContent :block-key="block.key" :data="data" />
          </div>

          <!-- 章节间菱形分隔 -->
          <span class="nm-ds-diamond" aria-hidden="true" />
        </section>
      </div>
    </div>

    <!-- ========== 落款：朱砂印章 ========== -->
    <footer class="nm-ds-footer">
      <div class="nm-ds-footer-inner">
        <div class="nm-ds-seal" aria-hidden="true">
          <span v-for="char in sealChars" :key="char" class="nm-ds-seal-char">{{ char }}</span>
        </div>
        <p class="nm-ds-footer-text">{{ t('narrative.sheet.motto') }}</p>
        <p class="nm-ds-footer-sub">{{ t('narrative.sheet.mottoSub') }} · MMXXVI</p>
      </div>
    </footer>
  </article>
</template>

<script lang="ts">
import type { NarrativeTemplateMeta } from '~/types/narrative'

// 模板元数据：新增模板时在此声明，index.vue 通过 import.meta.glob 自动发现
export const templateMeta: NarrativeTemplateMeta = {
  id: 'vermilion',
  label: '丹书',
  description: '朱砂竖排题额、竖排目录轨与印章式病例签条',
  icon: 'i-lucide-scroll-text',
  swatch: ['#9f1239', '#c9a227', '#f7f4ef'],
  order: 2,
}
</script>

<script setup lang="ts">
import type { NarrativeSectionKey, NarrativeSheetData } from '~/types/narrative'
import { getChiefComplaintLabel } from '~/types/case'
import { toLocalizedNarrativeBlocks } from '~/utils/narrativeSections'
import NarrativeBlockContent from '../BlockContent.vue'

const props = defineProps<{ data: NarrativeSheetData }>()
const { t } = useI18n()
const caseStore = useCaseStore()
const recordStore = useRecordStore()

const blocks = computed(() => toLocalizedNarrativeBlocks(t))
const caseBlock = computed(() => blocks.value.find((block) => block.key === 'case')!)
const chiefComplaintLabel = computed(() => getChiefComplaintLabel(caseStore.case.content, recordStore.language))
const plaqueChars = computed(() => Array.from(t('narrative.templateText.vermilion.plaque')))
const sealChars = computed(() => Array.from(t('narrative.templateText.vermilion.seal')))

// 病例单独呈现；其余区块按显示开关过滤
const storyBlocks = computed(() =>
  blocks.value.filter((block) => block.key !== 'case' && props.data.show[block.key]),
)

// 目录轨与编号使用：病例（若显示）+ 其余可见区块，与章节流的实际渲染顺序一致
const visibleBlocks = computed(() => {
  const blocks = props.data.show.case ? [caseBlock.value] : []
  return blocks.concat(storyBlocks.value)
})

// 病例头部字段拆分：姓名 / 性别 / 年龄进签条，主诉进导语，其余进档案行
const caseIdentity = computed(() =>
  props.data.caseHeaders.filter(([field]) => field !== chiefComplaintLabel.value),
)
const caseChiefComplaint = computed(
  () => props.data.caseHeaders.find(([field]) => field === chiefComplaintLabel.value)?.[1] ?? '',
)
const caseDossier = computed(() => props.data.caseOthers)

// 统一编号：按实际显示的区块顺序分配 01、02、03……
const sectionIndex = computed(() => {
  const index: Partial<Record<NarrativeSectionKey, string>> = {}
  let n = 1
  if (props.data.show.case) index.case = String(n++).padStart(2, '0')
  for (const block of storyBlocks.value) index[block.key] = String(n++).padStart(2, '0')
  return index
})

// 目录轨：滚动监听当前章节，点击平滑滚动到对应区块
const activeSection = ref('')

function scrollToSection(key: string) {
  document.getElementById(`nm-section-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

let observer: IntersectionObserver | undefined

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const section = (entry.target as HTMLElement).dataset.nmSection
          if (section) activeSection.value = section
        }
      }
    },
    { rootMargin: '-15% 0px -70% 0px' },
  )
  const caseKeys: NarrativeSectionKey[] = props.data.show.case ? ['case'] : []
  const keys = caseKeys.concat(storyBlocks.value.map((block) => block.key))
  keys.forEach((key) => {
    const el = document.getElementById(`nm-section-${key}`)
    if (el) observer!.observe(el)
  })
  if (keys.length) activeSection.value = keys[0]!
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<style>
/* ========== 丹书视觉令牌 ========== */
.nm-sheet[data-nm-template='vermilion'] {
  --nm-paper-from: #f7f4ef;
  --nm-paper-to: #f1ece3;
  --nm-sheet-shadow: 0 44px 90px -44px rgb(60 20 20 / 40%);
  --nm-sheet-ring: rgb(159 18 57 / 10%);
  --nm-sheet-radius: 0;

  --nm-muted: #78716c;
  --nm-text: #44403c;
  --nm-title-strong: #1c1917;
  --nm-md-text: #44403c;
  --nm-gap: 0;
  --nm-card-radius: 0;
  --nm-card-shadow: none;

  --nm-avatar-ring: #9f1239;
  --nm-avatar-shadow: none;
  --nm-mask-bg: rgb(247 244 239 / 92%);
  --nm-illus-bg: linear-gradient(150deg, #f3e8e8, #f7f4ef, #ede3dd);
  --nm-bubble-shadow: none;
  --nm-item-shadow: none;
  --nm-highlight-bg: #fbf5ef;
  --nm-footer-line: linear-gradient(to right, transparent, rgb(201 162 39 / 50%), transparent);
  --nm-footer-text: #c9a227;

  /* 区块主色：朱砂红系，鎏金为对话点缀 */
  --nm-case-from: #9f1239;
  --nm-case-via: #be123c;
  --nm-case-to: #9f1239;
  --nm-case-tone: #9f1239;

  --nm-story-from: #b91c1c;
  --nm-story-via: #dc2626;
  --nm-story-to: #b91c1c;
  --nm-story-tone: #b91c1c;

  --nm-conversation-from: #c9a227;
  --nm-conversation-via: #d4b04a;
  --nm-conversation-to: #b8860b;
  --nm-conversation-tone: #a16207;

  --nm-discussion-from: #881337;
  --nm-discussion-via: #9f1239;
  --nm-discussion-to: #881337;
  --nm-discussion-tone: #881337;

  --nm-comment-from: #7f1d1d;
  --nm-comment-via: #991b1b;
  --nm-comment-to: #7f1d1d;
  --nm-comment-tone: #7f1d1d;
}

/* ========== 纸张底 ========== */
.nm-sheet[data-nm-template='vermilion'] {
  background: linear-gradient(180deg, #faf8f4 0%, var(--nm-paper-from) 55%, var(--nm-paper-to) 100%);
}

/* ========== 开篇：丹书题额 ========== */
.nm-ds-hero {
  position: relative;
  overflow: hidden;
  /* 平直深色纸面，与落款同一深色语言；不加光晕洗色 */
  background: linear-gradient(165deg, #2a1215 0%, #1c0d0f 60%, #140a0b 100%);
  color: #f7f4ef;
}

/* 封面颗粒：SVG 噪点内联，无外部资源 */
.nm-ds-grain {
  opacity: 0.5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");
}

.nm-ds-hero-inner {
  display: flex;
  flex-direction: column;
  gap: 2.2rem;
  padding: 1.75rem 1.5rem 2rem;
}

.nm-ds-hero-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding-bottom: 0.9rem;
  border-bottom: 1px solid rgb(247 244 239 / 16%);
}

.nm-ds-wordmark {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.95rem;
  font-weight: 800;
  letter-spacing: 0.18em;
  white-space: nowrap;
  color: #f7f4ef;
}

.nm-ds-hero-meta {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgb(247 244 239 / 55%);
  white-space: nowrap;
}

.nm-ds-hero-main {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 1.1rem 0 0.5rem;
}

.nm-ds-title-col {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
}

.nm-ds-kicker {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: #e0b64a;
}

.nm-ds-title {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: clamp(2.3rem, 7vw, 4.4rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: 0.01em;
  color: #f7f4ef;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.nm-ds-sub {
  max-width: 30rem;
  font-size: 0.88rem;
  line-height: 1.8;
  letter-spacing: 0.06em;
  color: rgb(247 244 239 / 62%);
}

/* 「丹书」题额：竖排双字 + 小印 */
.nm-ds-plaque {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.3rem;
}

.nm-ds-plaque-char {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: clamp(3rem, 8vw, 5.5rem);
  font-weight: 800;
  line-height: 1;
  color: transparent;
  -webkit-text-stroke: 1.5px rgb(224 182 74 / 65%);
}

.nm-ds-plaque-seal {
  margin-top: 0.6rem;
  padding: 0.3rem 0.5rem;
  border: 1px solid rgb(159 18 57 / 60%);
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.3em;
  color: #e0b64a;
  writing-mode: vertical-rl;
}

.nm-ds-hero-bottom {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  padding-top: 1.1rem;
}

.nm-ds-hero-rule {
  display: block;
  height: 1px;
  background: linear-gradient(to right, rgb(201 162 39 / 65%), rgb(201 162 39 / 15%), transparent);
}

.nm-ds-hero-edition {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: rgb(247 244 239 / 55%);
}

/* ========== 正文：目录轨 + 章节流 ========== */
.nm-ds-body {
  display: flex;
  gap: 1.6rem;
  padding: 2.5rem 1.5rem;
}

/* 桌面端竖排目录轨 */
.nm-ds-rail {
  position: sticky;
  top: 2rem;
  align-self: flex-start;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
  width: 3.2rem;
  flex-shrink: 0;
  padding-top: 0.4rem;
}

.nm-ds-rail-line {
  display: block;
  width: 1px;
  height: 2.2rem;
  background: linear-gradient(to bottom, rgb(159 18 57 / 45%), transparent);
}

.nm-ds-rail-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.2rem;
  cursor: pointer;
  background: none;
  border: none;
  transition: opacity 250ms ease;
  opacity: 0.55;
}

.nm-ds-rail-item:hover {
  opacity: 0.85;
}

.nm-ds-rail-item[aria-current='true'] {
  opacity: 1;
}

.nm-ds-rail-num {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: #a16207;
}

.nm-ds-rail-label {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: #1c1917;
  writing-mode: vertical-rl;
}

.nm-ds-rail-item[aria-current='true'] .nm-ds-rail-label {
  color: #9f1239;
}

.nm-ds-rail-end {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: rgb(159 18 57 / 45%);
  writing-mode: vertical-rl;
}

/* 章节流 */
.nm-ds-flow {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2.5rem;
}

.nm-ds-section {
  position: relative;
  scroll-margin-top: 2rem;
}

/* 章节头：编号 + 标题 + 徽标 */
.nm-ds-head {
  display: flex;
  align-items: baseline;
  gap: 0.9rem;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid rgb(159 18 57 / 16%);
}

.nm-ds-head-num {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 2rem;
  font-weight: 800;
  line-height: 0.9;
  color: transparent;
  -webkit-text-stroke: 1.1px #c9a227;
  opacity: 0.9;
}

.nm-ds-head-text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.1rem;
}

.nm-ds-head-title {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.3rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: #1c1917;
}

.nm-ds-head-hint {
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  color: #a16207;
}

.nm-ds-head-badge {
  margin-left: auto;
  flex-shrink: 0;
  padding: 0.24rem 0.6rem;
  border: 1px solid rgb(201 162 39 / 45%);
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.54rem;
  font-weight: 600;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: #a16207;
}

/* ========== 病例：签条 + 头像 + 档案行 ========== */
.nm-ds-case {
  display: flex;
  flex-direction: column;
  gap: 1.6rem;
}

/* 桌面端：身份带与主诉通栏，头像与档案行构成左图右文跨版；
   头像关闭时 :has 不命中，退回单栏，避免左栏空荡 */
@media (min-width: 768px) {
  .nm-ds-case:has(.nm-ds-patient) {
    display: grid;
    grid-template-columns: minmax(12rem, 14rem) minmax(0, 1fr);
    column-gap: 2.5rem;
    row-gap: 1.6rem;
    align-items: start;
  }

  .nm-ds-slips,
  .nm-ds-complaint {
    grid-column: 1 / -1;
  }

  .nm-ds-patient {
    grid-column: 1;
  }

  .nm-ds-dossier {
    grid-column: 2;
  }
}

/* 身份签条：横排台账戳记，等宽格；竖排会让拉丁数字旋转、格高参差 */
.nm-ds-slips {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.8rem;
}

.nm-ds-slip {
  display: flex;
  align-items: baseline;
  gap: 0.7rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid rgb(159 18 57 / 22%);
  background: #ffffff;
  box-shadow: 4px 4px 0 rgb(159 18 57 / 12%);
}

.nm-ds-slip-label {
  flex-shrink: 0;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: #9f1239;
}

.nm-ds-slip-value {
  min-width: 0;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.4;
  color: #1c1917;
  overflow-wrap: anywhere;
}

/* 主诉导语 */
.nm-ds-complaint {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-left: 0.9rem;
  border-left: 3px solid #9f1239;
}

.nm-ds-complaint-label {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: #9f1239;
}

.nm-ds-complaint-text {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.3rem;
  font-weight: 600;
  line-height: 1.85;
  color: #1c1917;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* 患者档案：印章式方框头像 */
.nm-ds-patient {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  max-width: 13rem;
}

.nm-ds-avatar {
  border-radius: 0;
  box-shadow: 6px 6px 0 rgb(159 18 57 / 12%);
}

.nm-ds-avatar-ring {
  box-shadow:
    inset 0 0 0 1px rgb(159 18 57 / 25%),
    0 0 0 1px rgb(247 244 239 / 85%);
}

.nm-ds-avatar-mask {
  background: var(--nm-mask-bg, rgb(247 244 239 / 92%));
  color: #9f1239;
}

.nm-ds-patient-caption {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.52rem;
  font-weight: 600;
  letter-spacing: 0.4em;
  text-transform: uppercase;
  color: #78716c;
}

/* 档案行 */
.nm-ds-dossier {
  border-top: 2px solid #9f1239;
}

.nm-ds-dossier-entry {
  padding: 1.5rem 0;
  border-bottom: 1px solid rgb(159 18 57 / 10%);
}

.nm-ds-dossier-entry:last-child {
  border-bottom: none;
  padding-bottom: 0.2rem;
}

.nm-ds-dossier-label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 0.7rem;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: #9f1239;
}

.nm-ds-dossier-label::before {
  content: '';
  flex-shrink: 0;
  width: 1.1rem;
  height: 2px;
  background: #9f1239;
}

.nm-ds-dossier-value {
  margin: 0;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1rem;
  line-height: 1.95;
  color: #44403c;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* 章节内容 */
.nm-ds-content {
  min-width: 0;
}

/* 章节间菱形分隔 */
.nm-ds-diamond {
  display: block;
  width: 0.55rem;
  height: 0.55rem;
  margin: 2.2rem auto 0;
  background: #9f1239;
  transform: rotate(45deg);
  opacity: 0.55;
}

/* ========== 落款：朱砂印章 ========== */
.nm-ds-footer {
  position: relative;
  background: linear-gradient(165deg, #2a1215 0%, #1c0d0f 65%, #140a0b 100%);
  color: #f7f4ef;
}

.nm-ds-footer-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
  padding: 2.5rem 1.5rem;
  text-align: center;
}

/* 朱砂印章：竖排四字 */
.nm-ds-seal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  padding: 0.7rem 0.5rem;
  border: 2px solid rgb(159 18 57 / 75%);
  background: rgb(159 18 57 / 12%);
}

.nm-ds-seal-char {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.15rem;
  font-weight: 800;
  line-height: 1.15;
  color: #e0b64a;
}

.nm-ds-footer-text {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: 0.4em;
  color: #f7f4ef;
}

.nm-ds-footer-sub {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.54rem;
  font-weight: 600;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: rgb(247 244 239 / 50%);
}

/* ========== BlockContent 重着色（丹书作用域内） ========== */
.nm-sheet[data-nm-template='vermilion'] .nm-field-label {
  color: #9f1239;
  letter-spacing: 0.08em;
}

.nm-sheet[data-nm-template='vermilion'] .nm-field-value {
  color: #44403c;
}

.nm-sheet[data-nm-template='vermilion'] .nm-placeholder {
  color: #44403c;
}

.nm-sheet[data-nm-template='vermilion'] .nm-placeholder-muted {
  color: #78716c;
}

/* 故事插图 */
.nm-sheet[data-nm-template='vermilion'] .nm-illus {
  border: 1px solid rgb(159 18 57 / 18%) !important;
  border-radius: 0;
}

.nm-sheet[data-nm-template='vermilion'] .nm-illus:hover {
  border-color: rgb(201 162 39 / 50%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='vermilion'] .nm-illus-icon {
  color: #9f1239;
}

.nm-sheet[data-nm-template='vermilion'] .nm-illus-label {
  color: #a16207;
}

/* 对话气泡：鎏金信笺 */
.nm-sheet[data-nm-template='vermilion'] .nm-bubble {
  border: 1px solid rgb(201 162 39 / 30%) !important;
  border-radius: 0;
  background: linear-gradient(150deg, rgb(255 255 255 / 90%), rgb(251 245 239 / 75%)) !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='vermilion'] .nm-bubble:hover {
  border-color: rgb(201 162 39 / 55%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='vermilion'] .nm-bubble-label {
  color: #a16207;
}

/* 讨论双栏：朱砂描边 */
.nm-sheet[data-nm-template='vermilion'] .nm-discussion-item {
  border: 1px solid rgb(159 18 57 / 20%) !important;
  border-radius: 0;
  background: linear-gradient(150deg, rgb(255 255 255 / 88%), rgb(247 244 239 / 68%)) !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='vermilion'] .nm-discussion-item:hover {
  border-color: rgb(159 18 57 / 45%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='vermilion'] .nm-discussion-label {
  color: #9f1239;
}

/* 点评高亮块：暖纸底 + 朱砂描边 */
.nm-sheet[data-nm-template='vermilion'] .nm-highlight {
  border: 1px solid rgb(159 18 57 / 28%) !important;
  border-radius: 0;
  background: linear-gradient(150deg, #fbf5ef, #f7f4ef) !important;
}

/* Markdown 正文：衬线 + 首字下沉 */
.nm-sheet[data-nm-template='vermilion'] .nm-md p,
.nm-sheet[data-nm-template='vermilion'] .story-md p {
  color: #44403c;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
}

.nm-sheet[data-nm-template='vermilion'] .story-md > p:first-of-type,
.nm-sheet[data-nm-template='vermilion'] .nm-md > p:first-of-type {
  text-indent: 0;
}

.nm-sheet[data-nm-template='vermilion'] .story-md > p:first-of-type::first-letter,
.nm-sheet[data-nm-template='vermilion'] .nm-md > p:first-of-type::first-letter {
  float: left;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 3.1em;
  font-weight: 800;
  line-height: 0.82;
  padding: 0.1em 0.14em 0 0;
  color: #9f1239;
}

.nm-sheet[data-nm-template='vermilion'] .nm-md strong,
.nm-sheet[data-nm-template='vermilion'] .story-md strong {
  color: #1c1917;
}

.nm-sheet[data-nm-template='vermilion'] .nm-md h1,
.nm-sheet[data-nm-template='vermilion'] .nm-md h2,
.nm-sheet[data-nm-template='vermilion'] .nm-md h3,
.nm-sheet[data-nm-template='vermilion'] .story-md h1,
.nm-sheet[data-nm-template='vermilion'] .story-md h2,
.nm-sheet[data-nm-template='vermilion'] .story-md h3 {
  color: #1c1917;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
}

.nm-sheet[data-nm-template='vermilion'] .nm-md blockquote {
  border-left-color: rgb(159 18 57 / 45%);
  color: #57534e;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
}

.nm-sheet[data-nm-template='vermilion'] .nm-md code {
  background: rgb(159 18 57 / 8%);
  color: #9f1239;
}

/* ========== 响应式 ========== */
@media (min-width: 640px) {
  .nm-ds-hero-inner {
    padding: 2rem 2.25rem;
  }

  .nm-ds-body {
    padding: 2.5rem 2.25rem 3rem;
  }
}

@media (max-width: 767px) {
  /* 与病例跨版同一断点：签条退为整宽台账行 */
  .nm-ds-slips {
    grid-template-columns: 1fr;
  }

  .nm-ds-plaque {
    display: none;
  }

  .nm-ds-title {
    font-size: clamp(2rem, 9vw, 2.8rem);
  }

  .nm-ds-head-title {
    font-size: 1.15rem;
  }

  .nm-ds-head-num {
    font-size: 1.7rem;
  }
}
</style>
