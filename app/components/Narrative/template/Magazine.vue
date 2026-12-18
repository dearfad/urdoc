<template>
  <!-- 显示模板「刊物」：仿高端杂志的开页体验——墨黑封面、纸白内页、钴蓝单色点缀。
       结构：封面（反转色 + 巨型期号 + 条形码）→ 引言跨页 → 病例档案跨页（竖排标签栏）
       → 左右交错章节（巨型描边编号 + 首字下沉）→ 墨黑封底。
       根节点必须保留 id="nm-sheet" 与 data-nm-template，供截屏与全屏定位。
       全部样式内嵌于本文件，不依赖全局 CSS。 -->
  <article
    id="nm-sheet"
    class="nm-sheet relative mx-auto flex w-full max-w-4xl flex-col"
    data-nm-template="magazine"
    aria-label="叙事医学界面"
  >
    <!-- 书脊竖排刊名：桌面端贴右缘，随内容贯穿全页 -->
    <span class="nm-spine" aria-hidden="true">NARRATIVE MEDICINE · 叙事医学 · MMXXVI</span>

    <!-- ========== 封面：墨黑反转色 ========== -->
    <header class="nm-cover">
      <div class="nm-cover-grain pointer-events-none absolute inset-0" aria-hidden="true" />
      <div class="nm-cover-inner relative">
        <!-- 封面顶栏：刊名 + 期号元信息 -->
        <div class="nm-cover-top">
          <p class="nm-wordmark">叙事医学</p>
          <p class="nm-cover-meta">NARRATIVE MEDICINE · MMXXVI</p>
        </div>

        <!-- 封面主体：巨型标题 + 右侧巨型描边期号 -->
        <div class="nm-cover-main">
          <div class="nm-cover-title-col">
            <p class="nm-kicker">HUMANITIES IN CLINICAL PRACTICE</p>
            <h1 class="nm-cover-title">{{ data.diseaseName || '未设定疾病' }}</h1>
            <p class="nm-cover-sub">一份关于疾病、叙事与人文关怀的临床特辑</p>
          </div>
          <div class="nm-cover-folio" aria-hidden="true">
            <span class="nm-folio-outline">03</span>
            <span class="nm-folio-caption">ISSUE</span>
          </div>
        </div>

        <!-- 封面底栏：条形码 + 编辑线 -->
        <div class="nm-cover-bottom">
          <div class="nm-barcode" aria-hidden="true" />
          <p class="nm-cover-edition">人文临床特辑 · 2026 年 12 月</p>
        </div>
      </div>
    </header>

    <!-- ========== 引言跨页：纸白 + 巨型引号 ========== -->
    <div class="nm-quote">
      <span class="nm-quote-mark" aria-hidden="true">“</span>
      <p class="nm-quote-text">以叙事之名，看见疾病中完整的人——病史、故事、对话与思辨在此交汇。</p>
    </div>

    <!-- ========== 内页：病例档案 + 章节（统一编号与左右交错） ========== -->
    <div class="nm-features">
      <!-- 病例档案：与故事章节同构的「巨型编号列 + 内容列」，保持排版语言统一 -->
      <section
        v-if="data.show.case"
        class="nm-feature nm-case"
        data-nm-section="case"
        :data-nm-index="sectionIndex.case"
      >
        <div class="nm-feature-grid">
          <div class="nm-feature-num-col">
            <span class="nm-feature-num">{{ sectionIndex.case }}</span>
          </div>
          <div class="nm-feature-main">
            <header class="nm-feature-head">
              <h2 class="nm-feature-title">病例档案</h2>
              <span class="nm-feature-rule" aria-hidden="true" />
              <span class="nm-feature-badge">CASE</span>
            </header>

            <div class="nm-feature-body">
              <template v-if="data.hasCase">
                <!-- 身份条：姓名 / 性别 / 年龄 三格细分栏 -->
                <div class="nm-idstrip">
                  <div v-for="[field, value] in caseIdentity" :key="field" class="nm-idcell">
                    <p class="nm-idlabel">{{ field }}</p>
                    <p class="nm-idvalue">{{ value }}</p>
                  </div>
                </div>

                <!-- 主诉导语 + 患者头像 -->
                <div class="nm-case-lead">
                  <div v-if="caseChiefComplaint" class="nm-complaint">
                    <p class="nm-complaint-label">主诉</p>
                    <p class="nm-complaint-text">{{ caseChiefComplaint }}</p>
                  </div>
                  <aside v-if="data.show.avatar" class="nm-patient">
                    <div class="nm-avatar group relative aspect-square w-full overflow-hidden">
                      <img
                        :src="data.avatarSrc"
                        :alt="`${data.patientName}头像`"
                        width="1024"
                        height="1024"
                        class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div class="nm-avatar-ring pointer-events-none absolute inset-0" />
                      <Transition name="nm-fade">
                        <div
                          v-if="data.isAvatarGenerating"
                          class="nm-avatar-mask absolute inset-0 z-10 flex flex-col items-center justify-center gap-2"
                        >
                          <UIcon name="i-lucide-loader-circle" class="animate-spin text-2xl" />
                          <span class="text-xs font-medium">头像生成中</span>
                        </div>
                      </Transition>
                    </div>
                    <p class="nm-patient-caption">PATIENT FILE</p>
                  </aside>
                </div>

                <!-- 其余字段：杂志式垂直阅读流（kicker 标签 + 衬线正文，单栏左对齐） -->
                <div v-if="caseDossier.length" class="nm-dossier">
                  <section v-for="[field, value] in caseDossier" :key="field" class="nm-dossier-entry">
                    <h3 class="nm-dossier-label">{{ field }}</h3>
                    <p class="nm-dossier-value">{{ value }}</p>
                  </section>
                </div>
              </template>
              <p v-else class="nm-placeholder-muted leading-relaxed">
                尚未生成病例内容，请在上方输入疾病设定后点击「生成叙事」，或从「病例」模块导入已有病例。
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 其余章节：故事 / 对话 / 讨论 / 点评，编号顺延、左右交错 -->
      <section
        v-for="block in storyBlocks"
        :id="`nm-section-${block.key}`"
        :key="block.key"
        class="nm-feature"
        :data-nm-section="block.key"
        :data-nm-index="sectionIndex[block.key]"
      >
        <div class="nm-feature-grid">
          <div class="nm-feature-num-col">
            <span class="nm-feature-num">{{ sectionIndex[block.key] }}</span>
          </div>
          <div class="nm-feature-main">
            <header class="nm-feature-head">
              <h2 class="nm-feature-title">{{ block.label }}</h2>
              <span class="nm-feature-rule" aria-hidden="true" />
              <span class="nm-feature-badge">{{ block.badge }}</span>
            </header>

            <div class="nm-feature-body">
              <NarrativeBlockContent :block-key="block.key" :data="data" />
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- ========== 封底：墨黑反转色 ========== -->
    <footer class="nm-colophon">
      <div class="nm-colophon-inner">
        <div class="nm-barcode nm-barcode-invert" aria-hidden="true" />
        <p class="nm-colophon-text">叙事医学 · 人文关怀 · 共情实践</p>
        <p class="nm-colophon-sub">NARRATIVE MEDICINE · HEALING THROUGH STORIES · MMXXVI</p>
      </div>
    </footer>
  </article>
</template>

<script lang="ts">
import type { NarrativeTemplateMeta } from '~/types/narrative'

// 模板元数据：新增模板时在此声明，index.vue 通过 import.meta.glob 自动发现
export const templateMeta: NarrativeTemplateMeta = {
  id: 'magazine',
  label: '刊物',
  description: '墨黑封面、纸白内页、钴蓝点缀与交错编号章节',
  icon: 'i-lucide-newspaper',
  swatch: ['#2563eb', '#0e0f12', '#fafaf9'],
  order: 4,
}
</script>

<script setup lang="ts">
import type { NarrativeSectionKey, NarrativeSheetData } from '~/types/narrative'
import NarrativeBlockContent from '../BlockContent.vue'

const props = defineProps<{ data: NarrativeSheetData }>()

// 病例单独呈现为 01 号跨页；其余区块按显示开关过滤后顺延编号
const storyBlocks = computed(() => NARRATIVE_BLOCKS.filter((block) => block.key !== 'case' && props.data.show[block.key]))

// 病例头部字段拆分：姓名 / 性别 / 年龄进身份条，主诉进导语，其余进档案行
const caseIdentity = computed(() => props.data.caseHeaders.filter(([field]) => field !== '主诉'))
const caseChiefComplaint = computed(() => props.data.caseHeaders.find(([field]) => field === '主诉')?.[1] ?? '')
const caseDossier = computed(() => props.data.caseOthers)

// 统一编号：按实际显示的区块顺序分配 01、02、03……
const sectionIndex = computed(() => {
  const index: Partial<Record<NarrativeSectionKey, string>> = {}
  let n = 1
  if (props.data.show.case) index.case = String(n++).padStart(2, '0')
  for (const block of storyBlocks.value) index[block.key] = String(n++).padStart(2, '0')
  return index
})
</script>

<style>
/* ========== 刊物视觉令牌（供页面共享结构消费） ========== */
.nm-sheet[data-nm-template='magazine'] {
  --nm-paper-from: #fafaf9;
  --nm-paper-to: #f2f2f0;
  --nm-sheet-shadow: 0 44px 90px -44px rgb(14 15 18 / 45%);
  --nm-sheet-ring: rgb(14 15 18 / 8%);
  --nm-sheet-radius: 0;

  --nm-title-bg: none;
  --nm-title-color: #0e0f12;
  --nm-title-font: ui-sans-serif, system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  --nm-title-weight: 800;
  --nm-title-tracking: -0.035em;
  --nm-title-shadow: none;
  --nm-muted: #6b7280;

  --nm-decor-opacity: 0;
  --nm-text: #2b2e35;
  --nm-title-strong: #0e0f12;
  --nm-md-text: #2b2e35;
  --nm-gap: 0;
  --nm-card-bg: transparent;
  --nm-card-blur: 0px;
  --nm-card-radius: 0;
  --nm-card-shadow: none;
  --nm-card-head-bg: transparent;
  --nm-card-head-border: transparent;
  --nm-icon-radius: 0;
  --nm-icon-shadow: none;
  --nm-badge-radius: 0;

  --nm-accent-width: 0;
  --nm-accent-height: 0;
  --nm-accent-opacity: 0;

  --nm-avatar-ring: #0e0f12;
  --nm-avatar-shadow: none;
  --nm-mask-bg: rgb(250 250 249 / 90%);
  --nm-illus-bg: linear-gradient(150deg, #e7e7e4, #fafaf9, #dededa);
  --nm-bubble-shadow: none;
  --nm-bubble-hover-shadow: none;
  --nm-item-shadow: none;
  --nm-item-hover-shadow: none;
  --nm-highlight-bg: #eef1f6;
  --nm-footer-line: linear-gradient(to right, transparent, rgb(250 250 249 / 30%), transparent);
  --nm-footer-text: #fafaf9;

  --nm-page-anim: none;
  --nm-block-anim: none;
  --nm-avatar-anim: none;
  --nm-illus-hover-transform: none;
  --nm-illus-hover-shadow: none;
  --nm-bubble-hover-transform: none;
  --nm-item-hover-transform: none;

  /* 章节主色：石墨 / 钴蓝 / 青 / 紫 / 品红，冷调单色系点缀 */
  --nm-case-from: #0e0f12;
  --nm-case-via: #3a3f47;
  --nm-case-to: #0e0f12;
  --nm-case-tone: #0e0f12;

  --nm-story-from: #2563eb;
  --nm-story-via: #3b82f6;
  --nm-story-to: #2563eb;
  --nm-story-tone: #1d4ed8;

  --nm-conversation-from: #0d9488;
  --nm-conversation-via: #14b8a6;
  --nm-conversation-to: #0d9488;
  --nm-conversation-tone: #0f766e;

  --nm-discussion-from: #7c3aed;
  --nm-discussion-via: #8b5cf6;
  --nm-discussion-to: #7c3aed;
  --nm-discussion-tone: #6d28d9;

  --nm-comment-from: #db2777;
  --nm-comment-via: #ec4899;
  --nm-comment-to: #db2777;
  --nm-comment-tone: #be185d;
}

/* ========== 纸面与书脊 ========== */
.nm-sheet[data-nm-template='magazine'] {
  background: linear-gradient(180deg, #fbfbfa 0%, var(--nm-paper-from) 55%, var(--nm-paper-to) 100%);
}

/* 书脊竖排刊名：贯穿全页的右缘细字 */
.nm-spine {
  position: absolute;
  top: 22rem;
  right: 0.55rem;
  z-index: 20;
  writing-mode: vertical-rl;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.52rem;
  font-weight: 600;
  letter-spacing: 0.5em;
  text-transform: uppercase;
  color: #0e0f12;
  opacity: 0.32;
  pointer-events: none;
  user-select: none;
}

/* ========== 封面：墨黑反转色 ========== */
.nm-cover {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(ellipse 120% 70% at 50% -20%, rgb(37 99 235 / 16%), transparent 55%),
    linear-gradient(165deg, #16181d 0%, #0e0f12 60%, #0a0b0e 100%);
  color: #fafaf9;
  animation: nm-magazine-cover 900ms ease-out both;
}

@keyframes nm-magazine-cover {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 封面颗粒：SVG 噪点内联，无外部资源 */
.nm-cover-grain {
  opacity: 0.5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");
}

.nm-cover-inner {
  display: flex;
  flex-direction: column;
  gap: 2.4rem;
  padding: 1.6rem 1.5rem 1.8rem;
}

.nm-cover-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.9rem;
  border-bottom: 1px solid rgb(250 250 249 / 18%);
}

.nm-wordmark {
  font-size: 1.05rem;
  font-weight: 800;
  letter-spacing: 0.3em;
  color: #fafaf9;
}

.nm-cover-meta {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: rgb(250 250 249 / 55%);
}

.nm-cover-main {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1.5rem;
  padding: 1.2rem 0 0.6rem;
}

.nm-cover-title-col {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1rem;
}

.nm-kicker {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.36em;
  text-transform: uppercase;
  color: #7da2ff;
}

.nm-cover-title {
  font-size: clamp(2.4rem, 7vw, 4.6rem);
  font-weight: 800;
  line-height: 1.03;
  letter-spacing: -0.035em;
  color: #fafaf9;
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.nm-cover-sub {
  max-width: 30rem;
  font-size: 0.88rem;
  line-height: 1.8;
  letter-spacing: 0.06em;
  color: rgb(250 250 249 / 62%);
}

/* 巨型描边期号 */
.nm-cover-folio {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.2rem;
  margin-top: 0.3rem;
}

.nm-folio-outline {
  font-size: clamp(3.4rem, 9vw, 6.5rem);
  font-weight: 800;
  line-height: 0.85;
  letter-spacing: -0.05em;
  color: transparent;
  -webkit-text-stroke: 1.5px rgb(250 250 249 / 45%);
}

.nm-folio-caption {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.5em;
  text-transform: uppercase;
  color: rgb(250 250 249 / 45%);
}

/* 封面底栏：条形码 + 版本行 */
.nm-cover-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.2rem;
  padding-top: 1.1rem;
  border-top: 1px solid rgb(250 250 249 / 18%);
}

/* 条形码：纯 CSS 条纹，装饰性 */
.nm-barcode {
  width: 7.5rem;
  height: 1.6rem;
  background: repeating-linear-gradient(
    90deg,
    rgb(250 250 249 / 85%) 0 2px,
    transparent 2px 4px,
    rgb(250 250 249 / 85%) 4px 7px,
    transparent 7px 9px,
    rgb(250 250 249 / 85%) 9px 10px,
    transparent 10px 13px,
    rgb(250 250 249 / 85%) 13px 16px,
    transparent 16px 18px
  );
}

.nm-barcode-invert {
  background: repeating-linear-gradient(
    90deg,
    rgb(250 250 249 / 85%) 0 2px,
    transparent 2px 4px,
    rgb(250 250 249 / 85%) 4px 7px,
    transparent 7px 9px,
    rgb(250 250 249 / 85%) 9px 10px,
    transparent 10px 13px,
    rgb(250 250 249 / 85%) 13px 16px,
    transparent 16px 18px
  );
}

.nm-cover-edition {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: rgb(250 250 249 / 55%);
  text-align: right;
}

/* ========== 引言跨页 ========== */
.nm-quote {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
  padding: 2.4rem 1.5rem 2.2rem;
  animation: nm-magazine-rise 800ms ease-out both;
  animation-delay: 120ms;
}

.nm-quote-mark {
  flex-shrink: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 4.6rem;
  font-weight: 800;
  line-height: 0.7;
  color: transparent;
  -webkit-text-stroke: 1.2px #2563eb;
  opacity: 0.75;
}

.nm-quote-text {
  max-width: 40rem;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.05rem;
  font-style: italic;
  line-height: 1.95;
  letter-spacing: 0.02em;
  color: #0e0f12;
}

/* ========== 内页章节 ========== */
.nm-features {
  display: flex;
  flex-direction: column;
  padding: 0 1.5rem 2.6rem;
}

.nm-feature {
  position: relative;
  padding: 2.2rem 0;
  border-top: 1px solid rgb(14 15 18 / 14%);
  scroll-margin-top: 2rem;
  animation: nm-magazine-rise 800ms ease-out both;
}

.nm-feature:first-child {
  border-top: none;
}

.nm-feature-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.9rem;
}

/* 编号列：移动端横排于内容上方 */
.nm-feature-num-col {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
}

/* 巨型描边编号：镂空数字是本页最具记忆点的编辑元素 */
.nm-feature-num {
  font-size: 3.2rem;
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.05em;
  color: transparent;
  -webkit-text-stroke: 1.2px #0e0f12;
  opacity: 0.85;
}

.nm-feature-main {
  min-width: 0;
}

.nm-feature-head {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  margin-bottom: 1.5rem;
}

.nm-feature-title {
  flex-shrink: 0;
  font-size: 1.35rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: #0e0f12;
}

/* 标题右侧延展细线：连接标题与徽标的编辑式横线 */
.nm-feature-rule {
  flex: 1;
  height: 1px;
  background: rgb(14 15 18 / 20%);
}

.nm-feature-badge {
  flex-shrink: 0;
  padding: 0.26rem 0.65rem;
  border: 1px solid rgb(14 15 18 / 25%);
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.54rem;
  font-weight: 600;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: #0e0f12;
  white-space: nowrap;
}

/* 桌面端：编号列加宽，偶数章节左右交错 */
@media (min-width: 768px) {
  .nm-feature-grid {
    grid-template-columns: 6.5rem minmax(0, 1fr);
    gap: 1.6rem;
  }

  .nm-feature:nth-child(even) .nm-feature-grid {
    grid-template-columns: minmax(0, 1fr) 6.5rem;
  }

  .nm-feature:nth-child(even) .nm-feature-num-col {
    order: 2;
    justify-content: flex-end;
  }

  .nm-feature:nth-child(even) .nm-feature-main {
    order: 1;
  }

  .nm-feature-num {
    font-size: 5rem;
  }
}

/* ========== 病例档案：与故事章节同构，内容列内再分身份条 / 导语 / 档案行 ========== */
/* 标题行、巨型编号列、左右交错全部复用 .nm-feature 结构，排版语言与故事章节一致 */
.nm-case {
  padding: 2.2rem 0 2.4rem;
}

.nm-case .nm-feature-body {
  display: flex;
  flex-direction: column;
  gap: 1.7rem;
}

/* 身份条：姓名 / 性别 / 年龄 三格细分栏，上下粗线收口 */
.nm-idstrip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 2px solid #0e0f12;
  border-bottom: 1px solid rgb(14 15 18 / 14%);
}

.nm-idcell {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.95rem 1rem 0.95rem 0;
}

.nm-idcell + .nm-idcell {
  padding-left: 1rem;
  border-left: 1px solid rgb(14 15 18 / 12%);
}

.nm-idlabel {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.56rem;
  font-weight: 600;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: #2563eb;
}

.nm-idvalue {
  font-size: 1.05rem;
  font-weight: 700;
  line-height: 1.5;
  color: #0e0f12;
  overflow-wrap: anywhere;
}

/* 主诉导语 + 患者头像：左文右像的通栏双栏 */
.nm-case-lead {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.4rem;
}

/* 主诉导语：钴蓝竖线贴左缘，与身份条、档案行标签的左缘对齐 */
.nm-complaint {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-left: 0.9rem;
  border-left: 3px solid #2563eb;
}

.nm-complaint-label {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: #2563eb;
}

.nm-complaint-text {
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.18rem;
  font-weight: 600;
  line-height: 1.85;
  letter-spacing: 0.01em;
  color: #0e0f12;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* 患者档案：方形头像 + 落款 */
.nm-patient {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.nm-avatar {
  border-radius: 0;
  box-shadow: 6px 6px 0 rgb(14 15 18 / 10%);
}

.nm-avatar-ring {
  box-shadow:
    inset 0 0 0 1px rgb(14 15 18 / 16%),
    0 0 0 1px rgb(250 250 249 / 80%);
}

.nm-avatar-mask {
  background: var(--nm-mask-bg, rgb(250 250 249 / 90%));
  color: #2563eb;
}

.nm-patient-caption {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.52rem;
  font-weight: 600;
  letter-spacing: 0.4em;
  text-transform: uppercase;
  color: #6b7280;
}

/* 杂志式垂直阅读流：每个字段是一个小节——kicker 标签 + 衬线正文。
   单栏左对齐，靠留白与字重建立层级，没有竖线 / 双栏 / 对齐难题。 */
.nm-dossier {
  border-top: 2px solid #0e0f12;
}

.nm-dossier-entry {
  padding: 1.6rem 0 1.7rem;
  border-bottom: 1px solid rgb(14 15 18 / 9%);
}

.nm-dossier-entry:last-child {
  border-bottom: none;
  padding-bottom: 0.2rem;
}

.nm-dossier-label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 0.8rem;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: #2563eb;
}

/* 标签前的钴蓝短划线：杂志 kicker 的视觉锚点 */
.nm-dossier-label::before {
  content: '';
  flex-shrink: 0;
  width: 1.2rem;
  height: 2px;
  background: #2563eb;
}

.nm-dossier-value {
  margin: 0;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 1.02rem;
  line-height: 1.95;
  letter-spacing: 0.01em;
  color: #2b2e35;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* 桌面端：身份条三格、导语双栏；档案区保持单栏杂志阅读流 */
@media (min-width: 640px) {
  .nm-case-lead {
    grid-template-columns: minmax(0, 1fr) 13rem;
    gap: 2rem;
    align-items: start;
  }

  .nm-dossier-value {
    max-width: 48rem;
    font-size: 1.05rem;
  }
}

/* ========== 封底：墨黑反转色 ========== */
.nm-colophon {
  position: relative;
  background: linear-gradient(165deg, #16181d 0%, #0e0f12 65%, #0a0b0e 100%);
  color: #fafaf9;
}

.nm-colophon-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.9rem;
  padding: 2.2rem 1.5rem 2.4rem;
  text-align: center;
}

.nm-colophon-text {
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.42em;
  color: #fafaf9;
}

.nm-colophon-sub {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.54rem;
  font-weight: 600;
  letter-spacing: 0.34em;
  text-transform: uppercase;
  color: rgb(250 250 249 / 50%);
}

/* ========== BlockContent 重着色（刊物作用域内） ========== */
.nm-sheet[data-nm-template='magazine'] .nm-field-label {
  color: #2563eb;
  letter-spacing: 0.1em;
}

.nm-sheet[data-nm-template='magazine'] .nm-field-value {
  color: #2b2e35;
}

.nm-sheet[data-nm-template='magazine'] .nm-placeholder {
  color: #2b2e35;
}

.nm-sheet[data-nm-template='magazine'] .nm-placeholder-muted {
  color: #6b7280;
}

.nm-sheet[data-nm-template='magazine'] .nm-avatar {
  background: #f2f2f0;
  box-shadow: 6px 6px 0 rgb(14 15 18 / 10%);
}

.nm-sheet[data-nm-template='magazine'] .nm-illus {
  border: 1px solid rgb(14 15 18 / 14%) !important;
  border-radius: 0;
}

.nm-sheet[data-nm-template='magazine'] .nm-illus:hover {
  border-color: rgb(37 99 235 / 45%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='magazine'] .nm-illus-icon {
  color: #2563eb;
}

.nm-sheet[data-nm-template='magazine'] .nm-illus-label {
  color: #6b7280;
}

/* 对话气泡：信笺式 */
.nm-sheet[data-nm-template='magazine'] .nm-bubble {
  border: 1px solid rgb(14 15 18 / 12%) !important;
  border-radius: 0;
  background: linear-gradient(150deg, rgb(255 255 255 / 88%), rgb(250 250 249 / 72%)) !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='magazine'] .nm-bubble:hover {
  border-color: rgb(37 99 235 / 38%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='magazine'] .nm-bubble-label {
  color: #2563eb;
}

/* 讨论双栏 */
.nm-sheet[data-nm-template='magazine'] .nm-discussion-item {
  border: 1px solid rgb(14 15 18 / 12%) !important;
  border-radius: 0;
  background: linear-gradient(150deg, rgb(255 255 255 / 82%), rgb(250 250 249 / 62%)) !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='magazine'] .nm-discussion-item:hover {
  border-color: rgb(124 58 237 / 40%) !important;
  transform: none !important;
  box-shadow: none !important;
}

.nm-sheet[data-nm-template='magazine'] .nm-discussion-label {
  color: #7c3aed;
}

/* 点评高亮块 */
.nm-sheet[data-nm-template='magazine'] .nm-highlight {
  border: 1px solid rgb(37 99 235 / 28%) !important;
  border-radius: 0;
  background: linear-gradient(150deg, #eef1f6, #fafaf9) !important;
}

/* Markdown 正文：首字下沉的杂志式开篇 */
.nm-sheet[data-nm-template='magazine'] .nm-md p,
.nm-sheet[data-nm-template='magazine'] .story-md p {
  color: #2b2e35;
}

.nm-sheet[data-nm-template='magazine'] .story-md > p:first-of-type,
.nm-sheet[data-nm-template='magazine'] .nm-md > p:first-of-type {
  text-indent: 0;
}

.nm-sheet[data-nm-template='magazine'] .story-md > p:first-of-type::first-letter,
.nm-sheet[data-nm-template='magazine'] .nm-md > p:first-of-type::first-letter {
  float: left;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-size: 3.1em;
  font-weight: 800;
  line-height: 0.82;
  padding: 0.1em 0.14em 0 0;
  color: #0e0f12;
}

.nm-sheet[data-nm-template='magazine'] .nm-md strong,
.nm-sheet[data-nm-template='magazine'] .story-md strong {
  color: #0e0f12;
}

.nm-sheet[data-nm-template='magazine'] .nm-md h1,
.nm-sheet[data-nm-template='magazine'] .nm-md h2,
.nm-sheet[data-nm-template='magazine'] .nm-md h3,
.nm-sheet[data-nm-template='magazine'] .story-md h1,
.nm-sheet[data-nm-template='magazine'] .story-md h2,
.nm-sheet[data-nm-template='magazine'] .story-md h3 {
  color: #0e0f12;
  font-family: ui-sans-serif, system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.nm-sheet[data-nm-template='magazine'] .nm-md blockquote {
  border-left-color: rgb(37 99 235 / 45%);
  color: #3a3f47;
  font-family: Georgia, 'Songti SC', 'Noto Serif SC', serif;
  font-style: italic;
}

.nm-sheet[data-nm-template='magazine'] .nm-md code {
  background: rgb(14 15 18 / 6%);
  color: #0e0f12;
}

/* ========== 响应式 ========== */
@media (min-width: 640px) {
  .nm-cover-inner {
    padding: 2rem 2.2rem 2.2rem;
  }

  .nm-quote {
    padding: 2.8rem 2.2rem 2.4rem;
  }

  .nm-features {
    padding: 0 2.2rem 3rem;
  }
}

@media (max-width: 767px) {
  .nm-spine {
    display: none;
  }

  .nm-cover-folio {
    display: none;
  }

  .nm-quote-mark {
    font-size: 3.4rem;
  }

  .nm-quote-text {
    font-size: 0.95rem;
  }

  .nm-cover-title {
    font-size: clamp(2rem, 9vw, 2.8rem);
  }

  .nm-feature-title {
    font-size: 1.2rem;
  }

  .nm-feature-num {
    font-size: 2.6rem;
  }

  /* 身份条移动端纵向堆叠，竖线分隔改为横线 */
  .nm-idstrip {
    grid-template-columns: minmax(0, 1fr);
  }

  .nm-idcell {
    padding: 0.8rem 0;
  }

  .nm-idcell + .nm-idcell {
    padding-left: 0;
    border-left: none;
    border-top: 1px solid rgb(14 15 18 / 12%);
  }
}

/* ========== 降级动画 ========== */
@media (prefers-reduced-motion: reduce) {
  .nm-cover,
  .nm-quote,
  .nm-feature {
    animation: none;
  }

  .nm-avatar img {
    transition: none;
  }
}

@keyframes nm-magazine-rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
