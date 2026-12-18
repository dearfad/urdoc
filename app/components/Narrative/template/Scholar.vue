<template>
  <!-- 显示模板「学术手札」：靛蓝墨色 × 鎏金点缀的学术典藏版式。
       巨型刊号水印、衬线巨标题、渐隐鎏金分隔线、章节编号系统与左侧锚点目录，
       正文双栏编辑式排版，随滚动浮现。
       根节点必须保留 id="nm-sheet" 与 data-nm-template，供截屏与全屏定位。
       全部样式内嵌于本文件，不依赖全局 CSS；
       BlockContent 复用的 nm-* 类在 .nm-scholar 作用域内以普通后代选择器重着色。 -->
  <article
    id="nm-sheet"
    class="nm-sheet nm-scholar relative mx-auto flex w-full max-w-4xl flex-col"
    data-nm-template="scholar"
    aria-label="叙事医学界面"
  >
    <!-- 装饰层：鎏金光晕 + 巨型刊号水印 + 侧缘竖排刊名 -->
    <div class="nm-glow nm-glow-top pointer-events-none absolute -top-40 left-1/2 h-80 w-[95%] -translate-x-1/2 rounded-full blur-3xl" />
    <div class="nm-glow nm-glow-left pointer-events-none absolute top-1/3 -left-28 h-72 w-72 rounded-full blur-3xl" />
    <div class="nm-glow nm-glow-right pointer-events-none absolute -right-24 bottom-16 h-64 w-64 rounded-full blur-3xl" />

    <span class="nm-watermark" aria-hidden="true">NM</span>
    <span class="nm-spine" aria-hidden="true">叙事医学 · NARRATIVE MEDICINE</span>

    <div class="relative z-10 flex flex-1 flex-col gap-8 px-4 py-8 sm:px-8 sm:py-10 md:px-12 md:py-12 lg:px-14">
      <!-- 刊头：巨型标题 + 巨型刊号 + 鎏金渐隐分隔 -->
      <header class="nm-masthead flex flex-col gap-5">
        <div class="flex items-start justify-between gap-4">
          <div class="flex flex-col gap-2">
            <span class="nm-kicker">NARRATIVE MEDICINE · 叙事医学手札</span>
            <h1 class="nm-hero-title">{{ data.diseaseName || '未设定疾病' }}</h1>
          </div>
          <span class="nm-folio" aria-hidden="true">№ 01</span>
        </div>

        <!-- 鎏金渐隐分隔线 -->
        <div class="nm-rule" aria-hidden="true">
          <span class="nm-rule-line" />
          <UIcon name="i-lucide-sparkles" class="nm-rule-gem" />
          <span class="nm-rule-line nm-rule-line-rev" />
        </div>

        <p class="nm-hero-sub">
          以叙事之名，看见疾病中完整的人——病史、故事、对话与思辨在此交汇，
          共同构成一份值得被细读的临床人文档案。
        </p>
      </header>

      <div class="nm-body flex items-start gap-8 lg:gap-10">
        <!-- 锚点目录：移动端隐藏，桌面端由脚本驱动跟随滚动。
             滚动容器（.nm-page / 全屏容器）自身滚动时 sticky 失效，
             故目录同时标记 data-scroll-rail，供全屏 CSS 改为随卡片滚动的 sticky 目录。 -->
        <nav
          class="nm-toc hidden w-36 shrink-0 flex-col gap-1 lg:flex"
          data-scroll-rail="toc"
          aria-label="章节目录"
        >
          <p class="nm-toc-title">目 录</p>
          <button
            v-for="(block, index) in visibleBlocks"
            :key="block.key"
            type="button"
            class="nm-toc-item"
            :aria-current="activeSection === block.key ? 'true' : undefined"
            @click="scrollToSection(block.key)"
          >
            <span class="nm-toc-num">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="flex flex-col text-left">
              <span class="nm-toc-label">{{ block.label }}</span>
              <span class="nm-toc-sub">{{ block.badge }}</span>
            </span>
          </button>
        </nav>

        <!-- 章节列表 -->
        <div class="nm-blocks nm-content flex min-w-0 flex-1 flex-col">
          <section
            v-for="(block, index) in visibleBlocks"
            :id="`nm-section-${block.key}`"
            :key="block.key"
            class="nm-block nm-chapter group relative"
            :data-nm-section="block.key"
            :data-nm-index="String(index + 1).padStart(2, '0')"
            :style="`--nm-delay:${index * 90}ms`"
          >
            <header class="nm-chapter-head flex items-end justify-between gap-4">
              <div class="flex items-baseline gap-3">
                <span class="nm-chapter-num" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
                <div class="flex flex-col gap-0.5">
                  <h2 class="nm-chapter-title">{{ block.label }}</h2>
                  <p class="nm-chapter-sub">{{ block.hint }}</p>
                </div>
              </div>
              <span class="nm-chapter-badge">{{ block.badge }}</span>
            </header>

            <div class="nm-chapter-body">
              <NarrativeBlockContent :block-key="block.key" :data="data" />
            </div>
          </section>
        </div>
      </div>

      <!-- 页脚：鎏金细线 + 双语落款 -->
      <footer class="mt-4 flex flex-col items-center gap-3 text-center">
        <span class="nm-footer-rule" aria-hidden="true" />
        <p class="nm-footer-text">叙事医学 · 人文关怀 · 共情实践</p>
        <p class="nm-footer-sub">NARRATIVE MEDICINE · HEALING THROUGH STORIES</p>
      </footer>
    </div>
  </article>
</template>

<script lang="ts">
import type { NarrativeTemplateMeta } from '~/types/narrative'

// 模板元数据：新增模板时在此声明，index.vue 通过 import.meta.glob 自动发现
export const templateMeta: NarrativeTemplateMeta = {
  id: 'scholar',
  label: '学术手札',
  description: '靛蓝鎏金、章节编号与锚点目录',
  icon: 'i-lucide-feather',
  swatch: ['#c9a227', '#1e2a5a', '#f6f2e4'],
  order: 1,
}
</script>

<script setup lang="ts">
import type { NarrativeSheetData } from '~/types/narrative'
import NarrativeBlockContent from '../BlockContent.vue'

const props = defineProps<{ data: NarrativeSheetData }>()

// 区块清单是数据契约，与模板无关；只按显示开关过滤
const visibleBlocks = computed(() => NARRATIVE_BLOCKS.filter((block) => props.data.show[block.key]))

// 锚点目录：滚动监听当前章节，点击平滑滚动到对应区块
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
  visibleBlocks.value.forEach((block) => {
    const el = document.getElementById(`nm-section-${block.key}`)
    if (el) observer!.observe(el)
  })
  if (visibleBlocks.value.length) activeSection.value = visibleBlocks.value[0]!.key
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<style>
/* ========== 学术手札视觉令牌（供页面共享结构消费） ========== */
.nm-sheet[data-nm-template='scholar'] {
  --nm-paper-from: #fbfaf6;
  --nm-paper-to: #f3f1ea;
  --nm-sheet-shadow: 0 40px 90px -38px rgb(23 32 74 / 45%);
  --nm-sheet-ring: rgb(201 162 39 / 30%);
  --nm-sheet-radius: 1rem;

  --nm-title-bg: linear-gradient(100deg, #1e2a5a 0%, #2c3a78 45%, #8a6d1f 100%);
  --nm-title-weight: 800;
  --nm-title-tracking: -0.02em;
  --nm-title-shadow: none;
  --nm-nameplate-font: ui-serif, Georgia, 'Times New Roman', serif;
  --nm-nameplate-bg: none;
  --nm-nameplate-color: #1e2a5a;
  --nm-nameplate-tracking: 0.3em;
  --nm-nameplate-sub-tracking: 0.5em;
  --nm-muted: #6b7280;

  --nm-decor-opacity: 0;
  --nm-text: #333c55;
  --nm-title-strong: #1a2350;
  --nm-md-text: #333c55;
  --nm-gap: 2.25rem;
  --nm-card-bg: transparent;
  --nm-card-blur: 0px;
  --nm-card-radius: 0;
  --nm-card-shadow: none;
  --nm-icon-radius: 9999px;
  --nm-icon-shadow: none;

  --nm-accent-width: 0;
  --nm-accent-height: 0;
  --nm-accent-opacity: 0;

  --nm-avatar-ring: rgb(201 162 39 / 55%);
  --nm-mask-bg: rgb(251 250 246 / 88%);
  --nm-illus-bg: linear-gradient(150deg, #eef0f6, #f8f7f2, #f0ead8);
  --nm-bubble-shadow: none;
  --nm-bubble-hover-shadow: 0 18px 40px -28px rgb(30 42 90 / 55%);
  --nm-item-shadow: none;
  --nm-item-hover-shadow: 0 18px 40px -28px rgb(30 42 90 / 45%);
  --nm-highlight-bg: linear-gradient(150deg, #f6f2e4, #fbfaf6);
  --nm-footer-line: linear-gradient(to right, transparent, rgb(201 162 39 / 55%), transparent);
  --nm-footer-text: #8a7a3f;

  /* 章节主色：靛蓝 → 鎏金 → 青灰的学术渐变色系 */
  --nm-case-from: #1e2a5a;
  --nm-case-via: #33417e;
  --nm-case-to: #1e2a5a;
  --nm-case-tone: #1e2a5a;

  --nm-story-from: #8a6d1f;
  --nm-story-via: #c9a227;
  --nm-story-to: #8a6d1f;
  --nm-story-tone: #7c621c;

  --nm-conversation-from: #155e75;
  --nm-conversation-via: #0e7490;
  --nm-conversation-to: #155e75;
  --nm-conversation-tone: #155e75;

  --nm-discussion-from: #3f6212;
  --nm-discussion-via: #4d7c0f;
  --nm-discussion-to: #3f6212;
  --nm-discussion-tone: #3f6212;

  --nm-comment-from: #5b21b6;
  --nm-comment-via: #6d28d9;
  --nm-comment-to: #5b21b6;
  --nm-comment-tone: #5b21b6;
}

/* ========== 纸面与装饰 ========== */
.nm-scholar {
  background:
    radial-gradient(ellipse 90% 55% at 50% -8%, rgb(201 162 39 / 7%), transparent 62%),
    linear-gradient(165deg, #fdfcf9 0%, var(--nm-paper-from) 40%, var(--nm-paper-to) 100%);
  /* fill-mode 用 backwards 而非 both：入场动画播完即不再保留 transform，
     否则会残留 scale(1) 使目录的 position: sticky 失效 */
  animation: nm-scholar-in 900ms ease-out backwards;
}

@keyframes nm-scholar-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.99);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* 目录列：为 sticky 提供跟随空间，同时不拉伸撑高列盒 */
.nm-scholar .nm-body {
  position: relative;
}

/* ========== 全屏模式：目录防遮挡 ==========
   进入全屏时 #nm-sheet 被 ButtonFullscreen 移入 .urdoc-fs-shell，
   滚动发生在 shell 上、目标元素内部不再滚动，sticky 目录失去参照，
   旧的 fixed 定位会脱离版心（left 缺省停在静态位置），横向压住正文。
   这里改为在目标元素内部重建一个 sticky 目录（left: 0 使其对齐
   .nm-body 目录列的左缘），并加纸面色底、边框与阴影，
   确保目录滚动经过正文时互不透叠、间距合理。 */
html.urdoc-fs-active .nm-sheet.urdoc-fullscreen-target .nm-body {
  position: relative;
}

html.urdoc-fs-active .nm-sheet.urdoc-fullscreen-target [data-scroll-rail='toc'] {
  position: sticky;
  top: 2.5rem;
  left: 0;
  z-index: 40;
  align-self: flex-start;
  padding: 0.6rem 0.75rem 0.75rem;
  border: 1px solid rgb(30 42 90 / 12%);
  border-radius: 0.75rem;
  background: linear-gradient(150deg, #fdfcf9 0%, #f6f4ea 100%);
  box-shadow: 0 20px 44px -26px rgb(23 32 74 / 50%);
  backdrop-filter: blur(6px);
  max-height: calc(100vh - 4.5rem);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgb(201 162 39 / 45%) transparent;
}

/* 全屏时目录内部滚动条隐藏溢出，避免目录自身过长时压到正文 */
html.urdoc-fs-active .nm-sheet.urdoc-fullscreen-target [data-scroll-rail='toc']::-webkit-scrollbar {
  width: 5px;
}
html.urdoc-fs-active .nm-sheet.urdoc-fullscreen-target [data-scroll-rail='toc']::-webkit-scrollbar-thumb {
  border-radius: 9999px;
  background: rgb(201 162 39 / 40%);
}

/* 全屏时目录锚点跳转需为 sticky 目录预留顶部空间 */
html.urdoc-fs-active .nm-sheet.urdoc-fullscreen-target .nm-block {
  scroll-margin-top: 4.5rem;
}

/* 全屏时隐藏侧缘竖排刊名：
   它随卡片滚动会滑入目录列，与目录条目文字重叠；
   全屏深色外壳下该装饰也不参与版心，隐藏后正文与目录完全互不遮挡。 */
html.urdoc-fs-active .nm-sheet.urdoc-fullscreen-target .nm-spine {
  display: none;
}

.nm-glow {
  filter: blur(64px);
}
.nm-glow-top {
  background: radial-gradient(circle, rgb(201 162 39 / 12%), transparent 70%);
}
.nm-glow-left {
  background: radial-gradient(circle, rgb(30 42 90 / 10%), transparent 70%);
}
.nm-glow-right {
  background: radial-gradient(circle, rgb(201 162 39 / 9%), transparent 70%);
}

/* 巨型刊号水印：右侧竖排淡墨 */
.nm-watermark {
  position: absolute;
  top: 6rem;
  right: -1.5rem;
  z-index: 0;
  font-family: ui-serif, Georgia, serif;
  font-size: 11rem;
  font-weight: 900;
  line-height: 0.85;
  letter-spacing: -0.05em;
  writing-mode: vertical-rl;
  color: #1e2a5a;
  opacity: 0.045;
  pointer-events: none;
  user-select: none;
}

/* 侧缘竖排刊名：左缘细金线 + 竖排文字 */
.nm-spine {
  position: absolute;
  top: 14rem;
  left: 1.1rem;
  z-index: 1;
  writing-mode: vertical-rl;
  font-family: ui-serif, Georgia, serif;
  font-size: 0.6rem;
  letter-spacing: 0.55em;
  color: #8a7a3f;
  opacity: 0.75;
  pointer-events: none;
  user-select: none;
}
.nm-spine::before {
  content: '';
  position: absolute;
  top: -3rem;
  left: 50%;
  width: 1px;
  height: 2.25rem;
  transform: translateX(-50%);
  background: linear-gradient(to bottom, transparent, rgb(201 162 39 / 60%));
}

/* ========== 刊头 ========== */
.nm-masthead {
  animation: nm-scholar-rise 700ms ease-out both;
  animation-delay: 80ms;
}

.nm-kicker {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  color: #8a6d1f;
}

.nm-hero-title {
  margin-top: 0.35rem;
  font-family: ui-serif, Georgia, 'Times New Roman', serif;
  font-size: clamp(2rem, 5.5vw, 3.4rem);
  font-weight: 800;
  line-height: 1.12;
  letter-spacing: -0.015em;
  text-wrap: balance;
  background: linear-gradient(100deg, #1e2a5a 0%, #2c3a78 55%, #6d5a1e 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.nm-folio {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.4rem;
  padding: 0.35rem 0.9rem;
  border: 1px solid rgb(201 162 39 / 45%);
  border-radius: 9999px;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.3em;
  color: #8a6d1f;
  background: linear-gradient(135deg, rgb(201 162 39 / 8%), rgb(30 42 90 / 4%));
  white-space: nowrap;
}

.nm-rule {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
}
.nm-rule-line {
  height: 1px;
  flex: 1;
  background: linear-gradient(to right, transparent, rgb(201 162 39 / 55%));
}
.nm-rule-line-rev {
  background: linear-gradient(to left, transparent, rgb(201 162 39 / 55%));
}
.nm-rule-gem {
  font-size: 0.85rem;
  color: #c9a227;
}

.nm-hero-sub {
  max-width: 42rem;
  font-size: 0.9rem;
  line-height: 1.9;
  color: #55607a;
  text-indent: 2em;
}

/* ========== 锚点目录 ========== */
.nm-toc {
  /* 跟随滚动：sticky 相对最近滚动容器（.nm-page）定位，
     父容器不能加 align-self: stretch，否则会被拉满内容高度而无法浮动 */
  position: sticky;
  top: 2.5rem;
  align-self: flex-start;
  animation: nm-scholar-rise 700ms ease-out both;
  animation-delay: 160ms;
}

.nm-toc-title {
  margin-bottom: 0.6rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgb(201 162 39 / 30%);
  font-family: ui-serif, Georgia, serif;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.5em;
  color: #1e2a5a;
}

.nm-toc-item {
  display: flex;
  align-items: baseline;
  gap: 0.55rem;
  padding: 0.45rem 0.6rem;
  border-radius: 0.5rem;
  border-left: 2px solid transparent;
  transition: all 300ms ease;
  cursor: pointer;
}
.nm-toc-item:hover {
  background: rgb(201 162 39 / 8%);
}
.nm-toc-item[aria-current='true'] {
  border-left-color: #c9a227;
  background: linear-gradient(to right, rgb(201 162 39 / 12%), transparent);
}
.nm-toc-item[aria-current='true'] .nm-toc-label {
  color: #1e2a5a;
  font-weight: 700;
}
.nm-toc-item[aria-current='true'] .nm-toc-num {
  color: #8a6d1f;
}

.nm-toc-num {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.62rem;
  color: #a3aabc;
  letter-spacing: 0.08em;
}
.nm-toc-label {
  font-size: 0.82rem;
  font-weight: 500;
  color: #4a5468;
}
.nm-toc-sub {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.55rem;
  letter-spacing: 0.28em;
  color: #a3aabc;
  text-transform: uppercase;
}

/* ========== 章节卡片 ========== */
.nm-chapter {
  padding: 1.75rem 1.5rem 1.9rem;
  border: 1px solid rgb(30 42 90 / 10%);
  border-radius: 0.9rem;
  background: linear-gradient(160deg, rgb(255 255 255 / 85%), rgb(251 250 246 / 65%));
  box-shadow: 0 22px 50px -38px rgb(23 32 74 / 45%);
  backdrop-filter: blur(4px);
  transition:
    transform 400ms ease,
    box-shadow 400ms ease,
    border-color 400ms ease;
  animation: nm-scholar-rise 700ms ease-out both;
  animation-delay: var(--nm-delay, 0ms);
  scroll-margin-top: 2rem;
}
.nm-chapter:hover {
  transform: translateY(-3px);
  border-color: rgb(201 162 39 / 35%);
  box-shadow: 0 30px 60px -34px rgb(23 32 74 / 50%);
}

/* 章节右上角巨型编号水印 */
.nm-chapter::before {
  content: attr(data-nm-index);
  position: absolute;
  top: 0.5rem;
  right: 1rem;
  z-index: 0;
  font-family: ui-serif, Georgia, serif;
  font-size: 4.5rem;
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.04em;
  color: #1e2a5a;
  opacity: 0.05;
  pointer-events: none;
  user-select: none;
}

@keyframes nm-scholar-rise {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.nm-chapter-head {
  position: relative;
  z-index: 1;
  padding-bottom: 1rem;
  margin-bottom: 1.25rem;
  border-bottom: 1px solid rgb(30 42 90 / 8%);
}

.nm-chapter-num {
  font-family: ui-serif, Georgia, serif;
  font-size: 1.6rem;
  font-weight: 800;
  line-height: 1;
  background: linear-gradient(135deg, #1e2a5a, #8a6d1f);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.nm-chapter-title {
  font-family: ui-serif, Georgia, 'Times New Roman', serif;
  font-size: 1.3rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #1a2350;
}

.nm-chapter-sub {
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  color: #6b7280;
}

.nm-chapter-badge {
  padding: 0.25rem 0.7rem;
  border: 1px solid rgb(201 162 39 / 40%);
  border-radius: 9999px;
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  font-weight: 600;
  letter-spacing: 0.3em;
  color: #8a6d1f;
  text-transform: uppercase;
  white-space: nowrap;
}

.nm-chapter-body {
  position: relative;
  z-index: 1;
}

/* ========== 页脚 ========== */
.nm-footer-rule {
  width: 100%;
  max-width: 28rem;
  height: 1px;
  background: linear-gradient(to right, transparent, rgb(201 162 39 / 50%), transparent);
}
.nm-footer-text {
  font-family: ui-serif, Georgia, serif;
  font-size: 0.85rem;
  letter-spacing: 0.5em;
  color: #4a5468;
}
.nm-footer-sub {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.58rem;
  letter-spacing: 0.4em;
  color: #a3aabc;
  text-transform: uppercase;
}

/* ========== BlockContent 重着色（.nm-scholar 作用域内） ==========
   BlockContent.vue 沿用 nm-* 类名；这里只重着色为学术典藏配色，
   不修改任何共享组件。本 <style> 不加 scoped，故用后代选择器即可命中
   子组件内部节点（与 Film.vue 的 :deep 等价，但不触发 deep 伪类警告）。 */
/* 病例字段 */
.nm-scholar .nm-field-label {
  color: #8a6d1f;
  letter-spacing: 0.1em;
}

.nm-scholar .nm-field-value {
  color: #333c55;
}

/* 占位文字 */
.nm-scholar .nm-placeholder {
  color: #333c55;
}

.nm-scholar .nm-placeholder-muted {
  color: #6b7280;
}

/* 患者头像：鎏金取景环 */
.nm-scholar .nm-avatar {
  box-shadow:
    0 0 0 2px rgb(255 255 255 / 90%),
    0 0 0 4px rgb(201 162 39 / 55%),
    0 18px 40px -20px rgb(23 32 74 / 45%) !important;
}

.nm-scholar .nm-avatar::after {
  background: radial-gradient(circle, rgb(201 162 39 / 22%) 0%, transparent 70%);
}

.nm-scholar .nm-avatar-ring {
  box-shadow: inset 0 0 0 1px rgb(201 162 39 / 30%);
}

.nm-scholar .nm-avatar-mask {
  color: #8a6d1f;
}

/* 故事插图 */
.nm-scholar .nm-illus {
  border: 1px solid rgb(30 42 90 / 12%) !important;
  border-radius: 0.6rem;
}

.nm-scholar .nm-illus:hover {
  border-color: rgb(201 162 39 / 45%) !important;
}

.nm-scholar .nm-illus-icon {
  color: #8a6d1f;
}

.nm-scholar .nm-illus-label {
  color: #6b7280;
}

/* 对话气泡：信笺式 */
.nm-scholar .nm-bubble {
  border: 1px solid rgb(30 42 90 / 12%) !important;
  background: linear-gradient(150deg, rgb(255 255 255 / 90%), rgb(246 244 236 / 80%)) !important;
  border-radius: 0.75rem;
}

.nm-scholar .nm-bubble:hover {
  border-color: rgb(201 162 39 / 40%) !important;
}

.nm-scholar .nm-bubble-label {
  color: #8a6d1f;
}

/* 讨论双栏 */
.nm-scholar .nm-discussion-item {
  border: 1px solid rgb(30 42 90 / 12%) !important;
  background: linear-gradient(150deg, rgb(255 255 255 / 85%), rgb(246 244 236 / 70%)) !important;
  border-radius: 0.6rem;
}

.nm-scholar .nm-discussion-item:hover {
  border-color: rgb(201 162 39 / 40%) !important;
}

.nm-scholar .nm-discussion-label {
  color: #8a6d1f;
}

/* 点评高亮块 */
.nm-scholar .nm-highlight {
  border: 1px solid rgb(201 162 39 / 35%) !important;
  border-radius: 0.75rem;
  background: linear-gradient(150deg, #f6f2e4, #fbfaf6) !important;
}

/* Markdown 正文 */
.nm-scholar .nm-md p,
.nm-scholar .story-md p {
  color: #333c55;
}

.nm-scholar .nm-md strong,
.nm-scholar .story-md strong {
  color: #1a2350;
}

.nm-scholar .nm-md h1,
.nm-scholar .nm-md h2,
.nm-scholar .nm-md h3,
.nm-scholar .story-md h1,
.nm-scholar .story-md h2,
.nm-scholar .story-md h3 {
  color: #1a2350;
}

.nm-scholar .nm-md blockquote {
  border-left-color: rgb(201 162 39 / 55%);
  color: #55607a;
}

.nm-scholar .nm-md code {
  background: rgb(201 162 39 / 10%);
  color: #7c621c;
}

/* ========== 响应式 ========== */
@media (max-width: 1023px) {
  .nm-watermark {
    font-size: 7rem;
    top: 4rem;
  }

  .nm-spine {
    display: none;
  }

  .nm-chapter {
    padding: 1.4rem 1.15rem 1.5rem;
  }

  .nm-chapter::before {
    font-size: 3.5rem;
  }
}

/* ========== 降级动画 ========== */
@media (prefers-reduced-motion: reduce) {
  .nm-scholar,
  .nm-masthead,
  .nm-toc,
  .nm-chapter {
    animation: none;
  }

  .nm-chapter:hover,
  .nm-scholar .nm-bubble:hover,
  .nm-scholar .nm-discussion-item:hover {
    transform: none;
    transition: none;
  }
}
</style>