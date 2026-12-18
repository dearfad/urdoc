<template>
  <!-- 深色胶片风叙事单页：自包含组件，全部样式在本文件 <style> 内实现。
       区块渲染复用 Section.vue 及其数据块（数据契约，与模板视觉解耦）。
       根节点必须保留 id="nm-sheet" 与 data-nm-template="film"，
       供 ButtonCapture 截屏定位与页面 data-nm-template 分流。 -->
  <article
    id="nm-sheet"
    class="ns-sheet relative mx-auto flex w-full max-w-4xl flex-col overflow-hidden"
    data-nm-template="film"
    aria-label="叙事医学界面（深色胶片模板）"
  >
    <!-- 暗房灯光：顶部暖金光晕 + 两侧冷光 -->
    <div class="ns-glow ns-glow-top pointer-events-none absolute -top-32 left-1/2 h-72 w-[90%] -translate-x-1/2 rounded-full blur-3xl" />
    <div class="ns-glow ns-glow-left pointer-events-none absolute top-1/3 -left-24 h-64 w-64 rounded-full blur-3xl" />
    <div class="ns-glow ns-glow-right pointer-events-none absolute -right-20 bottom-24 h-56 w-56 rounded-full blur-3xl" />

    <!-- 胶片颗粒噪点层 -->
    <div class="ns-grain pointer-events-none absolute inset-0" aria-hidden="true" />

    <div class="ns-body relative z-10 flex flex-1 flex-col px-5 py-8 sm:px-9 sm:py-10 md:px-12 md:py-12">
      <!-- 刊头：胶片片头卡 -->
      <header class="ns-head flex flex-col gap-5">
        <div class="ns-slate">
          <div class="ns-slate-strip flex items-center justify-between gap-3">
            <span class="ns-slate-code">ROLL 03 · FRAME 001</span>
            <span class="ns-slate-code">ISO 400 · f/2.8</span>
          </div>
          <div class="ns-slate-main">
            <p class="ns-kicker">NARRATIVE MEDICINE</p>
            <h1 v-if="data.diseaseName" class="ns-title">{{ data.diseaseName }}</h1>
            <p class="ns-title-fallback" v-else>未设定疾病</p>
            <p class="ns-nameplate">叙事医学 · 暗房手记</p>
          </div>
          <div class="ns-slate-perf flex items-center justify-between" aria-hidden="true">
            <span v-for="i in 12" :key="i" class="ns-perf-hole" />
          </div>
        </div>
      </header>

      <!-- 区块时间轴：左侧竖线串联，右侧内容卡片 -->
      <div class="ns-track mt-10 flex flex-col">
        <section
          v-for="(block, index) in visibleBlocks"
          :key="block.key"
          class="ns-stop group relative grid grid-cols-[2.25rem_1fr] gap-3 sm:grid-cols-[3rem_1fr] sm:gap-5"
          :class="{ 'ns-stop-last': index === visibleBlocks.length - 1 }"
        >
          <!-- 时间轴节点 -->
          <div class="ns-rail flex flex-col items-center">
            <span class="ns-node flex size-9 items-center justify-center rounded-full sm:size-11">
              <UIcon :name="block.icon" class="text-base sm:text-lg" />
            </span>
            <span v-if="index < visibleBlocks.length - 1" class="ns-wire w-px flex-1" />
          </div>

          <!-- 区块内容：胶片帧卡片 -->
          <div class="ns-frame min-w-0 overflow-hidden">
            <div class="ns-frame-head flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
              <div class="flex items-baseline gap-3">
                <span class="ns-index font-mono">{{ String(index + 1).padStart(2, '0') }}</span>
                <h2 class="ns-block-label">{{ block.label }}</h2>
              </div>
              <span class="ns-badge font-mono">{{ block.badge }}</span>
            </div>
            <div class="ns-frame-body px-4 py-5 sm:px-6 sm:py-6">
              <NarrativeBlockContent :block-key="block.key" :data="data" />
            </div>
            <div class="ns-frame-foot flex items-center justify-between px-4 py-2.5 sm:px-6" aria-hidden="true">
              <span class="ns-foot-code font-mono">EXP.{{ String(index + 1).padStart(3, '0') }}A</span>
              <span class="ns-foot-hint">{{ block.hint }}</span>
            </div>
          </div>
        </section>
      </div>

      <!-- 页脚：胶片尾条 -->
      <footer class="ns-foot mt-12 flex flex-col items-center gap-3 text-center">
        <div class="ns-foot-perf flex items-center justify-center gap-1.5" aria-hidden="true">
          <span v-for="i in 20" :key="i" class="ns-perf-hole ns-perf-hole-sm" />
        </div>
        <p class="ns-foot-text">叙事医学 · 人文关怀 · 共情实践</p>
        <p class="ns-foot-sub">每一段病史，都值得被完整显影</p>
      </footer>
    </div>
  </article>
</template>

<script lang="ts">
import type { NarrativeTemplateMeta } from '~/types/narrative'

// 模板元数据：新增模板时在此声明，index.vue 通过 import.meta.glob 自动发现
export const templateMeta: NarrativeTemplateMeta = {
  id: 'film',
  label: '深色胶片',
  description: '暗房显影、片头卡与金色时间轴',
  icon: 'i-lucide-film',
  swatch: ['#d4a95c', '#1c2733', '#0d1117'],
  order: 3,
}
</script>

<script setup lang="ts">
import type { NarrativeSheetData } from '~/types/narrative'
import NarrativeBlockContent from '../BlockContent.vue'

const props = defineProps<{ data: NarrativeSheetData }>()

// 区块清单是数据契约，与模板无关；这里只按显示开关过滤
const visibleBlocks = computed(() => NARRATIVE_BLOCKS.filter((block) => props.data.show[block.key]))
</script>

<style scoped>
/* ========== 深色胶片视觉令牌 ========== */
.ns-sheet {
  --ns-bg: #0d1117;
  --ns-ink: #e6e1d6;
  --ns-ink-dim: #9aa4b2;
  --ns-gold: #d4a95c;
  --ns-gold-soft: rgba(212, 169, 92, 0.14);
  --ns-frame-bg: rgba(255, 255, 255, 0.035);
  --ns-frame-border: rgba(230, 225, 214, 0.12);
  --ns-frame-head: rgba(212, 169, 92, 0.07);

  background:
    radial-gradient(ellipse 80% 50% at 50% -10%, rgba(212, 169, 92, 0.08), transparent 60%),
    linear-gradient(180deg, #10151c 0%, var(--ns-bg) 45%, #0a0e13 100%);
  border-radius: 1.25rem;
  color: var(--ns-ink);
  box-shadow:
    0 40px 90px -40px rgba(0, 0, 0, 0.8),
    0 0 0 1px rgba(230, 225, 214, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
  animation: ns-fade-in 0.9s ease-out both;
}

@keyframes ns-fade-in {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.99);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* ========== 暗房灯光与颗粒 ========== */
.ns-glow-top {
  background: radial-gradient(circle, rgba(212, 169, 92, 0.16), transparent 70%);
}
.ns-glow-left {
  background: radial-gradient(circle, rgba(56, 130, 169, 0.1), transparent 70%);
}
.ns-glow-right {
  background: radial-gradient(circle, rgba(160, 84, 60, 0.09), transparent 70%);
}

/* 噪点：SVG feTurbulence 内联为 data URI，无外部资源 */
.ns-grain {
  opacity: 0.5;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");
  mix-blend-mode: overlay;
}

/* ========== 刊头：胶片片头卡 ========== */
.ns-slate {
  border: 1px solid var(--ns-frame-border);
  border-radius: 0.9rem;
  overflow: hidden;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.015));
  backdrop-filter: blur(6px);
}

.ns-slate-strip {
  padding: 0.55rem 1rem;
  background: var(--ns-gold-soft);
  border-bottom: 1px solid var(--ns-frame-border);
}

.ns-slate-code {
  font-family: ui-monospace, 'SFMono-Regular', monospace;
  font-size: 0.62rem;
  letter-spacing: 0.22em;
  color: var(--ns-gold);
  text-transform: uppercase;
}

.ns-slate-main {
  padding: 1.6rem 1.4rem 1.4rem;
  text-align: center;
}

.ns-kicker {
  font-size: 0.62rem;
  letter-spacing: 0.5em;
  color: var(--ns-ink-dim);
  text-transform: uppercase;
}

.ns-title {
  margin-top: 0.8rem;
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  font-weight: 800;
  letter-spacing: 0.02em;
  line-height: 1.25;
  background: linear-gradient(180deg, #f5efe2, var(--ns-gold));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  text-wrap: balance;
}

.ns-title-fallback {
  margin-top: 0.8rem;
  font-size: clamp(1.4rem, 3.5vw, 2rem);
  font-weight: 700;
  color: var(--ns-ink-dim);
}

.ns-nameplate {
  margin-top: 0.7rem;
  font-size: 0.72rem;
  letter-spacing: 0.35em;
  color: var(--ns-ink-dim);
}

/* 片头孔：上下两条齿孔带 */
.ns-slate-perf {
  padding: 0.5rem 1rem;
  border-top: 1px dashed rgba(230, 225, 214, 0.14);
}

.ns-perf-hole {
  width: 0.85rem;
  height: 0.4rem;
  border-radius: 0.15rem;
  background: rgba(230, 225, 214, 0.14);
}

.ns-perf-hole-sm {
  width: 0.55rem;
  height: 0.28rem;
}

/* ========== 区块时间轴 ========== */
.ns-track {
  position: relative;
}

.ns-stop {
  padding-bottom: 1.75rem;
}

.ns-stop-last {
  padding-bottom: 0;
}

.ns-node {
  border: 1px solid rgba(212, 169, 92, 0.45);
  background: linear-gradient(160deg, rgba(212, 169, 92, 0.18), rgba(212, 169, 92, 0.05));
  color: var(--ns-gold);
  box-shadow: 0 0 18px -6px rgba(212, 169, 92, 0.5);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.ns-stop:hover .ns-node {
  transform: scale(1.08);
  box-shadow: 0 0 26px -4px rgba(212, 169, 92, 0.65);
}

.ns-wire {
  margin-top: 0.4rem;
  background: linear-gradient(180deg, rgba(212, 169, 92, 0.4), rgba(230, 225, 214, 0.1));
}

/* ========== 胶片帧卡片 ========== */
.ns-frame {
  border: 1px solid var(--ns-frame-border);
  border-radius: 0.9rem;
  background: var(--ns-frame-bg);
  backdrop-filter: blur(8px);
  transition: border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
}

.ns-stop:hover .ns-frame {
  border-color: rgba(212, 169, 92, 0.35);
  box-shadow: 0 18px 44px -28px rgba(212, 169, 92, 0.35);
  transform: translateY(-2px);
}

.ns-frame-head {
  background: var(--ns-frame-head);
  border-bottom: 1px solid var(--ns-frame-border);
}

.ns-index {
  font-size: 0.7rem;
  color: var(--ns-gold);
  letter-spacing: 0.1em;
}

.ns-block-label {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--ns-ink);
}

.ns-badge {
  font-size: 0.6rem;
  letter-spacing: 0.25em;
  color: var(--ns-ink-dim);
  border: 1px solid var(--ns-frame-border);
  border-radius: 999px;
  padding: 0.2rem 0.6rem;
  text-transform: uppercase;
}

.ns-frame-foot {
  border-top: 1px dashed rgba(230, 225, 214, 0.1);
}

.ns-foot-code {
  font-size: 0.58rem;
  letter-spacing: 0.2em;
  color: rgba(212, 169, 92, 0.55);
}

.ns-foot-hint {
  font-size: 0.62rem;
  letter-spacing: 0.12em;
  color: var(--ns-ink-dim);
}

/* ========== 复用区块的内容重着色 ==========
   BlockContent.vue 沿用 nm-* 类名，这里在 .ns-sheet 作用域内
   用高优先级选择器覆盖为深色胶片配色，不修改任何共享组件。 */
.ns-sheet :deep(.nm-card-root),
.ns-sheet :deep(.nm-card-head),
.ns-sheet :deep(.nm-card-body) {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
}

/* 卡片头部（图标 + 标题 + 徽章）由本组件的帧头替代，整体隐藏避免重复标题 */
.ns-sheet :deep(.nm-card-head) {
  display: none !important;
}

.ns-sheet :deep(.nm-icon) {
  background: linear-gradient(160deg, rgba(212, 169, 92, 0.3), rgba(212, 169, 92, 0.08)) !important;
  box-shadow: none !important;
}

/* 区块顶部装饰线：改为金色细线，替代学术手札的章节分隔 */
.ns-sheet :deep(.nm-block-accent) {
  background: linear-gradient(90deg, transparent, rgba(212, 169, 92, 0.55), transparent) !important;
  height: 1px !important;
}

/* 病例字段 */
.ns-sheet :deep(.nm-field-label) {
  color: var(--ns-gold) !important;
  letter-spacing: 0.08em;
}

.ns-sheet :deep(.nm-field-value) {
  color: var(--ns-ink) !important;
}

/* 头像：金色取景环 */
.ns-sheet :deep(.nm-avatar) {
  background: #161c24 !important;
  box-shadow: 0 0 0 2px rgba(212, 169, 92, 0.5), 0 18px 40px -20px rgba(0, 0, 0, 0.8) !important;
}

.ns-sheet :deep(.nm-avatar-ring) {
  box-shadow: inset 0 0 0 1px rgba(230, 225, 214, 0.15);
}

.ns-sheet :deep(.nm-avatar-mask) {
  background: rgba(13, 17, 23, 0.82) !important;
  color: var(--ns-ink) !important;
}

/* 页面容器背景：film 模板下 nm-page 为深色，避免浅色页面底色透出 */
:global(.nm-page[data-nm-template='film']) {
  background: linear-gradient(180deg, #10151c 0%, #0a0e13 100%);
}

/* 控制区文字与按钮适配深色底 */
:global(.nm-page[data-nm-template='film'] .nm-control-label) {
  color: var(--ns-ink, #e6e1d6);
}

:global(.nm-page[data-nm-template='film'] .nm-control-line-left),
:global(.nm-page[data-nm-template='film'] .nm-control-line-right) {
  background: linear-gradient(90deg, transparent, rgba(212, 169, 92, 0.5));
}

:global(.nm-page[data-nm-template='film'] .nm-control-line-right) {
  background: linear-gradient(90deg, rgba(212, 169, 92, 0.5), transparent);
}

:global(.nm-page[data-nm-template='film'] .nm-control-input) {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(230, 225, 214, 0.16);
  color: #e6e1d6;
}

:global(.nm-page[data-nm-template='film'] .nm-control-btn) {
  border-color: rgba(230, 225, 214, 0.16);
  color: #e6e1d6;
}

:global(.nm-page[data-nm-template='film'] .nm-generate-btn) {
  background: linear-gradient(135deg, #b8863b, #d4a95c);
}

/* 占位文字 */
.ns-sheet :deep(.nm-placeholder) {
  color: var(--ns-ink-dim) !important;
}

.ns-sheet :deep(.nm-placeholder-muted) {
  color: rgba(154, 164, 178, 0.75) !important;
}

/* Markdown 正文（故事 / 对话 / 讨论 / 点评） */
.ns-sheet :deep(.nm-md p),
.ns-sheet :deep(.story-md p),
.ns-sheet :deep(.nm-md li),
.ns-sheet :deep(.story-md li) {
  color: var(--ns-ink) !important;
}

.ns-sheet :deep(.nm-md strong),
.ns-sheet :deep(.story-md strong) {
  color: var(--ns-gold) !important;
}

.ns-sheet :deep(.nm-md h1),
.ns-sheet :deep(.nm-md h2),
.ns-sheet :deep(.nm-md h3),
.ns-sheet :deep(.story-md h1),
.ns-sheet :deep(.story-md h2),
.ns-sheet :deep(.story-md h3) {
  color: var(--ns-ink) !important;
}

.ns-sheet :deep(.nm-md blockquote) {
  border-left-color: rgba(212, 169, 92, 0.5) !important;
  color: var(--ns-ink-dim) !important;
}

.ns-sheet :deep(.nm-md code) {
  background: rgba(230, 225, 214, 0.08) !important;
  color: var(--ns-gold) !important;
}

/* 对话气泡 */
.ns-sheet :deep(.nm-bubble) {
  background: rgba(255, 255, 255, 0.045) !important;
  border: 1px solid var(--ns-frame-border) !important;
  box-shadow: none !important;
  color: var(--ns-ink) !important;
}

.ns-sheet :deep(.nm-bubble:hover) {
  transform: translateY(-2px) !important;
  border-color: rgba(212, 169, 92, 0.35) !important;
  box-shadow: 0 14px 32px -22px rgba(212, 169, 92, 0.4) !important;
}

.ns-sheet :deep(.nm-bubble-label) {
  color: var(--ns-gold) !important;
}

/* 讨论双栏与点评高亮块 */
.ns-sheet :deep(.nm-discussion-item) {
  background: rgba(255, 255, 255, 0.04) !important;
  border: 1px solid var(--ns-frame-border) !important;
}

.ns-sheet :deep(.nm-discussion-label) {
  color: var(--ns-gold) !important;
}

.ns-sheet :deep(.nm-highlight) {
  background: linear-gradient(160deg, rgba(212, 169, 92, 0.1), rgba(212, 169, 92, 0.03)) !important;
  border: 1px solid rgba(212, 169, 92, 0.28) !important;
}

/* 插图占位与图注 */
.ns-sheet :deep(.nm-illus) {
  background: rgba(255, 255, 255, 0.04) !important;
  border-color: var(--ns-frame-border) !important;
}

.ns-sheet :deep(.nm-illus-label),
.ns-sheet :deep(.nm-illus-icon) {
  color: var(--ns-ink-dim) !important;
}

/* ========== 页脚 ========== */
.ns-foot-perf {
  opacity: 0.6;
}

.ns-foot-text {
  font-size: 0.72rem;
  letter-spacing: 0.42em;
  color: var(--ns-ink-dim);
  text-transform: uppercase;
}

.ns-foot-sub {
  font-size: 0.78rem;
  letter-spacing: 0.12em;
  color: rgba(212, 169, 92, 0.65);
}

/* ========== 响应式与降级 ========== */
@media (max-width: 640px) {
  .ns-sheet {
    border-radius: 0.9rem;
  }

  .ns-slate-main {
    padding: 1.2rem 1rem 1rem;
  }

  .ns-stop {
    grid-template-columns: 2rem 1fr;
    gap: 0.75rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ns-sheet {
    animation: none;
  }

  .ns-stop:hover .ns-node,
  .ns-stop:hover .ns-frame,
  .ns-sheet :deep(.nm-bubble:hover) {
    transform: none;
    transition: none;
  }
}
</style>