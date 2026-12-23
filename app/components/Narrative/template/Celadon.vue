<template>
  <!-- 显示模板「青瓷」：三联展屏布局——象牙白纸、沉静釉青、栏间竖发丝线与拱形肖像壁龛。
       与其他四套「纵向章节流 + 侧边目录/编号轨」不同，桌面端将内容横向并置为
       「病案 / 叙事 / 思辨」三扇展屏，窄屏依次折叠为单栏，阅读顺序保持数据契约不变。
       根节点必须保留 id="nm-sheet" 与 data-nm-template，供截屏与全屏定位。
       全部样式内嵌于本文件，BlockContent 复用的 nm-* 类在本作用域内重着色。 -->
  <article
    id="nm-sheet"
    class="nm-sheet nm-cl relative mx-auto flex w-full max-w-5xl flex-col"
    data-nm-template="celadon"
    :aria-label="t('narrative.sheet.ariaLabel')"
  >
    <!-- ========== 极简通栏页眉：只承载字标与展次 ========== -->
    <header class="nm-cl-masthead">
      <div class="nm-cl-masthead-inner">
        <p class="nm-cl-wordmark">{{ t('narrative.templateText.celadon.wordmark') }}</p>
        <p class="nm-cl-meta">{{ t('narrative.templateText.celadon.heroMeta') }}</p>
      </div>
      <span class="nm-cl-double-rule" aria-hidden="true" />
    </header>

    <!-- ========== 三联展屏：病案 / 叙事 / 思辨横向并置 ========== -->
    <div class="nm-cl-triptych" :class="panelClass">
      <!-- 第一扇：疾病题名与病例展签 -->
      <section
        class="nm-cl-panel nm-cl-panel-case"
        :aria-label="t('narrative.templateText.celadon.panelCase')"
      >
        <header class="nm-cl-panel-head">
          <span class="nm-cl-panel-roman" aria-hidden="true">Ⅰ</span>
          <span class="nm-cl-panel-rule" aria-hidden="true" />
          <h2 class="nm-cl-panel-name">{{ t('narrative.templateText.celadon.panelCase') }}</h2>
        </header>

        <div class="nm-cl-panel-body">
          <div class="nm-cl-title-block">
            <p class="nm-cl-eyebrow">{{ t('narrative.templateText.celadon.eyebrow') }}</p>
            <h1 class="nm-cl-title">{{ data.diseaseName || t('narrative.sheet.diseaseFallback') }}</h1>
            <p class="nm-cl-sub">{{ t('narrative.templateText.celadon.sub') }}</p>
          </div>

          <template v-if="data.show.case">
            <!-- 拱形肖像壁龛：本模板唯一的视觉焦点 -->
            <aside v-if="data.show.avatar" class="nm-cl-portrait">
              <div class="nm-cl-niche relative overflow-hidden">
                <img
                  :src="data.avatarSrc"
                  :alt="t('narrative.sheet.avatarAlt', { name: data.patientName })"
                  width="1024"
                  height="1024"
                  class="h-full w-full object-cover"
                />
                <div class="nm-cl-niche-ring pointer-events-none absolute inset-0" />
                <Transition name="nm-fade">
                  <div
                    v-if="data.isAvatarGenerating"
                    class="nm-cl-avatar-mask absolute inset-0 z-10 flex flex-col items-center justify-center gap-2"
                  >
                    <UIcon name="i-lucide-loader-circle" class="animate-spin text-2xl" />
                    <span class="text-xs font-medium">{{ t('narrative.sheet.avatarGenerating') }}</span>
                  </div>
                </Transition>
              </div>
              <p class="nm-cl-portrait-caption">
                <span>{{ data.patientName }}</span>
                <span class="nm-cl-portrait-sep" aria-hidden="true">·</span>
                <span>{{ t('narrative.templateText.celadon.portrait') }}</span>
              </p>
            </aside>

            <div class="nm-cl-case-info">
              <!-- 身份展签：等宽标签 + 衬线值，发丝线逐行收口 -->
              <div v-if="caseIdentity.length" class="nm-cl-idlist">
                <div v-for="[field, value] in caseIdentity" :key="field" class="nm-cl-idrow">
                  <span class="nm-cl-idlabel">{{ field }}</span>
                  <span class="nm-cl-idvalue">{{ value }}</span>
                </div>
              </div>

              <!-- 主诉题记 -->
              <div v-if="caseChiefComplaint" class="nm-cl-epigraph">
                <p class="nm-cl-epigraph-label">{{ chiefComplaintLabel }}</p>
                <p class="nm-cl-epigraph-text">{{ caseChiefComplaint }}</p>
              </div>

              <!-- 其余字段：单栏展签阅读流 -->
              <div v-if="caseDossier.length" class="nm-cl-dossier">
                <section v-for="[field, value] in caseDossier" :key="field" class="nm-cl-dossier-entry">
                  <h3 class="nm-cl-dossier-label">{{ field }}</h3>
                  <p class="nm-cl-dossier-value">{{ value }}</p>
                </section>
              </div>

              <p v-if="!data.hasCase" class="nm-placeholder-muted leading-relaxed">
                {{ t('narrative.sheet.caseEmpty') }}
              </p>
            </div>
          </template>
        </div>
      </section>

      <!-- 第二扇：患者故事与医患对话 -->
      <section
        v-if="hasNarrativePanel"
        class="nm-cl-panel nm-cl-panel-narrative"
        :aria-label="t('narrative.templateText.celadon.panelStory')"
      >
        <header class="nm-cl-panel-head">
          <span class="nm-cl-panel-roman" aria-hidden="true">Ⅱ</span>
          <span class="nm-cl-panel-rule" aria-hidden="true" />
          <h2 class="nm-cl-panel-name">{{ t('narrative.templateText.celadon.panelStory') }}</h2>
        </header>

        <div class="nm-cl-panel-body">
          <section v-if="data.show.story" class="nm-cl-piece" data-nm-section="story">
            <header class="nm-cl-piece-head">
              <h3 class="nm-cl-piece-title">{{ storyBlock.label }}</h3>
              <span class="nm-cl-piece-badge">{{ storyBlock.badge }}</span>
            </header>
            <div class="nm-cl-prose">
              <NarrativeBlockContent block-key="story" :data="data" />
            </div>
          </section>

          <section v-if="data.show.conversation" class="nm-cl-piece" data-nm-section="conversation">
            <header class="nm-cl-piece-head">
              <h3 class="nm-cl-piece-title">{{ conversationBlock.label }}</h3>
              <span class="nm-cl-piece-badge">{{ conversationBlock.badge }}</span>
            </header>
            <div class="nm-cl-prose">
              <NarrativeBlockContent block-key="conversation" :data="data" />
            </div>
          </section>
        </div>
      </section>

      <!-- 第三扇：多方讨论与专家点评 -->
      <section
        v-if="hasReflectionPanel"
        class="nm-cl-panel nm-cl-panel-reflection"
        :aria-label="t('narrative.templateText.celadon.panelReason')"
      >
        <header class="nm-cl-panel-head">
          <span class="nm-cl-panel-roman" aria-hidden="true">Ⅲ</span>
          <span class="nm-cl-panel-rule" aria-hidden="true" />
          <h2 class="nm-cl-panel-name">{{ t('narrative.templateText.celadon.panelReason') }}</h2>
        </header>

        <div class="nm-cl-panel-body">
          <section v-if="data.show.discussion" class="nm-cl-piece" data-nm-section="discussion">
            <header class="nm-cl-piece-head">
              <h3 class="nm-cl-piece-title">{{ discussionBlock.label }}</h3>
              <span class="nm-cl-piece-badge">{{ discussionBlock.badge }}</span>
            </header>
            <div class="nm-cl-prose">
              <NarrativeBlockContent block-key="discussion" :data="data" />
            </div>
          </section>

          <section v-if="data.show.comment" class="nm-cl-piece" data-nm-section="comment">
            <header class="nm-cl-piece-head">
              <h3 class="nm-cl-piece-title">{{ commentBlock.label }}</h3>
              <span class="nm-cl-piece-badge">{{ commentBlock.badge }}</span>
            </header>
            <div class="nm-cl-prose">
              <NarrativeBlockContent block-key="comment" :data="data" />
            </div>
          </section>
        </div>
      </section>
    </div>

    <!-- ========== 落款 ========== -->
    <footer class="nm-cl-foot">
      <div class="nm-cl-foot-inner">
        <span class="nm-cl-double-rule" aria-hidden="true" />
        <p class="nm-cl-foot-text">{{ t('narrative.sheet.motto') }}</p>
        <p class="nm-cl-foot-sub">{{ t('narrative.sheet.mottoSub') }}</p>
      </div>
    </footer>
  </article>
</template>

<script lang="ts">
import type { NarrativeTemplateMeta } from '~/types/narrative'

// 模板元数据：新增模板时在此声明，index.vue 通过 import.meta.glob 自动发现
export const templateMeta: NarrativeTemplateMeta = {
  id: 'celadon',
  label: '青瓷',
  description: '三联展屏、拱形肖像与釉青展签',
  icon: 'i-lucide-landmark',
  swatch: ['#3f6f63', '#eef1ec', '#fbfaf7'],
  order: 5,
}
</script>

<script setup lang="ts">
import type { NarrativeSheetData } from '~/types/narrative'
import { getChiefComplaintLabel } from '~/types/case'
import { toLocalizedNarrativeBlocks } from '~/utils/narrativeSections'
import NarrativeBlockContent from '../BlockContent.vue'

const props = defineProps<{ data: NarrativeSheetData }>()
const { t } = useI18n()
const caseStore = useCaseStore()
const recordStore = useRecordStore()

const blocks = computed(() => toLocalizedNarrativeBlocks(t))
const blockOf = (key: 'story' | 'conversation' | 'discussion' | 'comment') =>
  computed(() => blocks.value.find((block) => block.key === key)!)
const storyBlock = blockOf('story')
const conversationBlock = blockOf('conversation')
const discussionBlock = blockOf('discussion')
const commentBlock = blockOf('comment')
const chiefComplaintLabel = computed(() => getChiefComplaintLabel(caseStore.case.content, recordStore.language))

// 按可见区块决定展屏扇数，避免关闭区块后出现空栏
const hasNarrativePanel = computed(() => props.data.show.story || props.data.show.conversation)
const hasReflectionPanel = computed(() => props.data.show.discussion || props.data.show.comment)
const panelClass = computed(() => {
  const count = 1 + (hasNarrativePanel.value ? 1 : 0) + (hasReflectionPanel.value ? 1 : 0)
  return `nm-cl-panels-${count}`
})

// 病例头部字段拆分：姓名 / 性别 / 年龄进展签行，主诉进题记，其余进档案流
const caseIdentity = computed(() =>
  props.data.caseHeaders.filter(([field]) => field !== chiefComplaintLabel.value),
)
const caseChiefComplaint = computed(
  () => props.data.caseHeaders.find(([field]) => field === chiefComplaintLabel.value)?.[1] ?? '',
)
const caseDossier = computed(() => props.data.caseOthers)
</script>

<style>
/* ========== 青瓷视觉令牌（供页面共享结构消费） ========== */
.nm-sheet[data-nm-template='celadon'] {
  --nm-paper-from: #fbfaf7;
  --nm-paper-to: #f2f4ef;
  --nm-sheet-shadow: 0 40px 88px -52px rgb(32 48 43 / 34%);
  --nm-sheet-ring: rgb(32 48 43 / 9%);
  --nm-sheet-radius: 0.25rem;

  --nm-muted: #8c9a93;
  --nm-text: #20302b;
  --nm-title-strong: #16241f;
  --nm-md-text: #35453f;
  --nm-gap: 1.75rem;
  --nm-card-radius: 0.25rem;
  --nm-card-shadow: none;

  --nm-avatar-ring: #3f6f63;
  --nm-avatar-shadow: none;
  --nm-mask-bg: rgb(251 250 247 / 92%);
  --nm-illus-bg: linear-gradient(150deg, #eef1eb, #f8f9f5, #e8ece5);
  --nm-bubble-shadow: none;
  --nm-item-shadow: none;
  --nm-highlight-bg: #f1f5f1;
  --nm-footer-line: linear-gradient(to right, transparent, rgb(63 111 99 / 35%), transparent);
  --nm-footer-text: #3f6f63;

  /* 单一釉青色阶：区块只靠深浅区分，不引入第二色相 */
  --nm-case-from: #20302b;
  --nm-case-via: #2b423b;
  --nm-case-to: #20302b;
  --nm-case-tone: #20302b;

  --nm-story-from: #3f6f63;
  --nm-story-via: #4e8072;
  --nm-story-to: #3f6f63;
  --nm-story-tone: #3f6f63;

  --nm-conversation-from: #4e8072;
  --nm-conversation-via: #5b8d7e;
  --nm-conversation-to: #4e8072;
  --nm-conversation-tone: #4e8072;

  --nm-discussion-from: #355f54;
  --nm-discussion-via: #3f6f63;
  --nm-discussion-to: #355f54;
  --nm-discussion-tone: #355f54;

  --nm-comment-from: #2a4a41;
  --nm-comment-via: #355f54;
  --nm-comment-to: #2a4a41;
  --nm-comment-tone: #2a4a41;
}

/* 纸面：柔和天光下的象牙白与淡青灰，无渐变洗色与噪点 */
.nm-sheet[data-nm-template='celadon'] {
  background: linear-gradient(180deg, #fbfaf7 0%, #f7f8f4 60%, #f2f4ef 100%);
}

/* ========== 极简页眉 ========== */
.nm-cl-masthead-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding: 1.5rem 1.5rem 1rem;
}

.nm-cl-wordmark {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.28em;
  color: #20302b;
}

.nm-cl-meta {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.625rem;
  letter-spacing: 0.16em;
  color: #8c9a93;
}

/* 双细线：页眉与页脚共用的收口语言 */
.nm-cl-double-rule {
  display: block;
  width: 100%;
  height: 5px;
  border-top: 1px solid rgb(32 48 43 / 22%);
  border-bottom: 1px solid rgb(32 48 43 / 8%);
}

/* ========== 三联展屏 ========== */
.nm-cl-triptych {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: stretch;
  padding: 1.5rem 1.5rem 2.5rem;
}

.nm-cl-panel {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

/* 窄屏：三扇展屏依次纵向展开，以细线区分扇面 */
.nm-cl-panel + .nm-cl-panel {
  margin-top: 2.5rem;
  padding-top: 2.5rem;
  border-top: 1px solid rgb(32 48 43 / 12%);
}

/* 展屏栏头：罗马数字 + 短细线 + 栏名，取代目录与章节编号 */
.nm-cl-panel-head {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid rgb(32 48 43 / 18%);
}

.nm-cl-panel-roman {
  flex-shrink: 0;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.875rem;
  font-weight: 500;
  color: #3f6f63;
}

.nm-cl-panel-rule {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1px;
  transform: translateY(-0.25rem);
  background: #3f6f63;
}

.nm-cl-panel-name {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1rem;
  font-weight: 500;
  letter-spacing: 0.24em;
  color: #16241f;
}

.nm-cl-panel-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2rem;
  padding-top: 2rem;
}

/* 栏内区块：小号展签题头，不贯穿整页横线，与纵向章节流区分 */
.nm-cl-piece {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
}

.nm-cl-piece + .nm-cl-piece {
  padding-top: 2rem;
  border-top: 1px solid rgb(32 48 43 / 9%);
}

.nm-cl-piece-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.nm-cl-piece-title {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.0625rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: #16241f;
}

.nm-cl-piece-badge {
  flex-shrink: 0;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.5625rem;
  letter-spacing: 0.2em;
  color: #8c9a93;
}

.nm-cl-prose {
  min-width: 0;
}

/* ========== 第一扇：疾病题名 + 拱形肖像壁龛 + 展签 ========== */
.nm-cl-title-block {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.nm-cl-eyebrow {
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.28em;
  color: #3f6f63;
}

.nm-cl-title {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: clamp(1.875rem, 3vw, 2.75rem);
  font-weight: 500;
  line-height: 1.18;
  letter-spacing: -0.015em;
  color: #16241f;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.nm-cl-sub {
  font-size: 0.8125rem;
  line-height: 1.9;
  color: #5b6b64;
}

.nm-cl-portrait {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.75rem;
  max-width: 11rem;
}

/* 拱形壁龛：内留白形成装裱边，穹顶曲线与平直底边构成展墙龛位 */
.nm-cl-niche {
  width: 100%;
  aspect-ratio: 3 / 4;
  padding: 0.5rem;
  border: 1px solid rgb(32 48 43 / 14%);
  border-radius: 50% 50% 0 0 / 34% 34% 0 0;
  background: #f2f4ef;
}

.nm-cl-niche img {
  border-radius: inherit;
}

.nm-cl-niche-ring {
  border: 1px solid rgb(255 255 255 / 55%);
  border-radius: 50% 50% 0 0 / 34% 34% 0 0;
}

.nm-cl-avatar-mask {
  background: var(--nm-mask-bg, rgb(251 250 247 / 92%));
  color: #3f6f63;
  border-radius: inherit;
}

.nm-cl-portrait-caption {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.8125rem;
  color: #5b6b64;
}

.nm-cl-portrait-sep {
  color: #8c9a93;
}

.nm-cl-case-info {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1.75rem;
}

/* 身份展签行 */
.nm-cl-idlist {
  border-top: 1px solid rgb(32 48 43 / 22%);
}

.nm-cl-idrow {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid rgb(32 48 43 / 10%);
}

.nm-cl-idlabel {
  font-size: 0.6875rem;
  letter-spacing: 0.14em;
  color: #3f6f63;
}

.nm-cl-idvalue {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #20302b;
  overflow-wrap: anywhere;
}

/* 主诉题记 */
.nm-cl-epigraph {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-left: 1rem;
  border-left: 2px solid #3f6f63;
}

.nm-cl-epigraph-label {
  font-size: 0.6875rem;
  letter-spacing: 0.2em;
  color: #3f6f63;
}

.nm-cl-epigraph-text {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.125rem;
  line-height: 1.85;
  color: #16241f;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* 档案阅读流 */
.nm-cl-dossier {
  border-top: 1px solid rgb(32 48 43 / 22%);
}

.nm-cl-dossier-entry {
  padding: 1.25rem 0;
  border-bottom: 1px solid rgb(32 48 43 / 9%);
}

.nm-cl-dossier-entry:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.nm-cl-dossier-label {
  margin: 0 0 0.5rem;
  font-size: 0.6875rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  color: #3f6f63;
}

.nm-cl-dossier-value {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.9;
  color: #35453f;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* ========== 落款 ========== */
.nm-cl-foot-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem 1.5rem 2.5rem;
  text-align: center;
}

.nm-cl-foot-text {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.28em;
  color: #35453f;
}

.nm-cl-foot-sub {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.5625rem;
  letter-spacing: 0.2em;
  color: #8c9a93;
}

/* ========== BlockContent 重着色（青瓷作用域内） ========== */
.nm-sheet[data-nm-template='celadon'] .nm-field-label {
  color: #3f6f63;
  letter-spacing: 0.1em;
}

.nm-sheet[data-nm-template='celadon'] .nm-field-value {
  color: #20302b;
}

.nm-sheet[data-nm-template='celadon'] .nm-placeholder {
  color: #35453f;
}

.nm-sheet[data-nm-template='celadon'] .nm-placeholder-muted {
  color: #8c9a93;
}

.nm-sheet[data-nm-template='celadon'] .nm-avatar {
  background: #f2f4ef !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='celadon'] .nm-avatar-ring {
  box-shadow:
    0 0 0 1px #fbfaf7,
    0 0 0 2px rgb(63 111 99 / 40%);
}

.nm-sheet[data-nm-template='celadon'] .nm-avatar-mask {
  background: var(--nm-mask-bg, rgb(251 250 247 / 92%));
  color: #3f6f63;
}

/* 故事插图：展柜细框 */
.nm-sheet[data-nm-template='celadon'] .nm-illus {
  border: 1px solid rgb(32 48 43 / 12%) !important;
  border-radius: 0.25rem;
}

.nm-sheet[data-nm-template='celadon'] .nm-illus:hover {
  border-color: rgb(63 111 99 / 42%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='celadon'] .nm-illus-icon {
  color: #3f6f63;
}

.nm-sheet[data-nm-template='celadon'] .nm-illus-label {
  color: #8c9a93;
}

/* 对话气泡：素笺 */
.nm-sheet[data-nm-template='celadon'] .nm-bubble {
  border: 1px solid rgb(32 48 43 / 10%) !important;
  border-radius: 0.5rem;
  background: #fbfaf7 !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='celadon'] .nm-bubble:hover {
  border-color: rgb(63 111 99 / 35%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='celadon'] .nm-bubble-label {
  color: #3f6f63;
}

/* 讨论双栏 */
.nm-sheet[data-nm-template='celadon'] .nm-discussion-item {
  border: 1px solid rgb(32 48 43 / 10%) !important;
  border-radius: 0.25rem;
  background: #f7f8f4 !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='celadon'] .nm-discussion-item:hover {
  border-color: rgb(63 111 99 / 35%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='celadon'] .nm-discussion-label {
  color: #3f6f63;
}

/* 点评高亮块 */
.nm-sheet[data-nm-template='celadon'] .nm-highlight {
  border: 1px solid rgb(63 111 99 / 24%) !important;
  border-radius: 0.25rem;
  background: #f1f5f1 !important;
}

/* Markdown 正文 */
.nm-sheet[data-nm-template='celadon'] .nm-md p,
.nm-sheet[data-nm-template='celadon'] .story-md p {
  color: #35453f;
}

.nm-sheet[data-nm-template='celadon'] .nm-md strong,
.nm-sheet[data-nm-template='celadon'] .story-md strong {
  color: #16241f;
}

.nm-sheet[data-nm-template='celadon'] .nm-md h1,
.nm-sheet[data-nm-template='celadon'] .nm-md h2,
.nm-sheet[data-nm-template='celadon'] .nm-md h3,
.nm-sheet[data-nm-template='celadon'] .story-md h1,
.nm-sheet[data-nm-template='celadon'] .story-md h2,
.nm-sheet[data-nm-template='celadon'] .story-md h3 {
  font-family: ui-serif, Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-weight: 500;
  color: #16241f;
}

.nm-sheet[data-nm-template='celadon'] .nm-md blockquote {
  border-left-color: rgb(63 111 99 / 45%);
  color: #5b6b64;
}

.nm-sheet[data-nm-template='celadon'] .nm-md code {
  background: rgb(63 111 99 / 10%);
  color: #2a4a41;
}

/* ========== 桌面端：三扇展屏横向并置，竖线为屏风折痕 ========== */
@media (min-width: 1024px) {
  .nm-cl-masthead-inner {
    padding: 1.75rem 2.75rem 1.25rem;
  }

  .nm-cl-triptych {
    padding: 2.75rem 2.75rem 3.5rem;
  }

  .nm-cl-panel + .nm-cl-panel {
    margin-top: 0;
    padding-top: 0;
    padding-left: 2.25rem;
    border-top: none;
    border-left: 1px solid rgb(32 48 43 / 12%);
  }

  .nm-cl-triptych.nm-cl-panels-2 {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
  }

  .nm-cl-triptych.nm-cl-panels-3 {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.45fr) minmax(0, 1fr);
  }
}

@media (min-width: 640px) {
  .nm-cl-masthead-inner {
    padding: 1.75rem 2.25rem 1rem;
  }

  .nm-cl-triptych {
    padding: 2.25rem 2.25rem 3rem;
  }

  .nm-cl-foot-inner {
    padding: 2rem 2.25rem 2.5rem;
  }
}
</style>
