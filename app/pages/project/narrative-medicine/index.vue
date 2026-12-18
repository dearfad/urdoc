<template>
  <ProjectPageShell
    id="pages-project-narrative-medicine"
    :title="t('sidebar.narrativeMedicine')"
    flush
  >
    <div class="nm-page min-h-full w-full overflow-auto py-6 sm:py-8 md:py-10" :data-nm-template="templateId">
      <!-- 截屏 / 全屏按钮：内容页右上角（位于被截取元素之外，避免截图中包含按钮） -->
      <div class="mx-auto mb-2 flex w-full max-w-4xl items-center justify-end gap-1 px-3 sm:px-4">
        <ButtonCapture capture-id="nm-sheet" :label="t('common.capture')" />
        <ButtonFullscreen target-id="nm-sheet" />
      </div>

      <div class="mx-auto w-full px-3 sm:px-4">
        <!-- 顶部控制区：疾病设定 + 生成叙事 / 模板 / 设定（位于卡片之外） -->
        <div class="mb-6 flex flex-col items-center gap-4 sm:mb-8">
          <div class="nm-control-label flex items-center gap-2 text-sm font-medium sm:text-base">
            <div class="nm-control-line-left h-px w-10" />
            <div class="nm-control-line-right h-px w-10" />
            <UIcon name="i-lucide-stethoscope" class="text-lg sm:text-xl" />
            <span>{{ t('narrative.diseaseSetting') }}</span>
            <div class="nm-control-line-right h-px w-10" />
            <div class="nm-control-line-left h-px w-10" />
          </div>

          <div class="flex w-full max-w-2xl flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <UInput
              v-model="disease"
              size="xl"
              icon="i-lucide-search"
              :placeholder="t('narrative.diseasePlaceholder')"
              class="group relative min-w-0 flex-1"
              :ui="{ base: 'nm-control-input pl-11 pr-4 py-3 text-base shadow-sm', leading: 'pl-4' }"
            />
            <div class="flex flex-wrap items-stretch gap-2 sm:flex-nowrap sm:gap-2.5">
              <!-- 主操作：生成叙事 -->
              <UButton
                size="xl"
                icon="i-lucide-sparkles"
                variant="solid"
                :loading="isGenerating"
                :ui="{ base: 'nm-generate-btn text-white' }"
                class="min-w-32 flex-1 justify-center rounded-xl font-semibold transition-all duration-300 hover:-translate-y-0.5 sm:flex-none"
                @click="generateNarrative"
              >
                {{ t('narrative.generate') }}
              </UButton>

              <!-- 显示模板选择器（内联，位于 #nm-sheet 之外，避免被截入图片） -->
              <UPopover v-model:open="isTemplateOpen" :content="{ align: 'end', side: 'bottom', sideOffset: 10 }">
                <UButton size="xl" icon="i-lucide-palette" variant="ghost" class="nm-control-btn shrink-0 rounded-xl border">
                  模板
                </UButton>
                <template #content>
                  <div
                    class="border-default w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border bg-white/95 p-2 shadow-[0_24px_64px_-24px_rgba(15,23,42,0.35)] backdrop-blur-xl sm:w-72"
                  >
                    <p class="text-muted px-2 py-1.5 text-[11px] font-semibold tracking-wide">显示模板</p>
                    <button
                      v-for="item in templates"
                      :key="item.id"
                      type="button"
                      class="hover:bg-elevated flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors"
                      :aria-pressed="item.id === templateId"
                      @click="selectTemplate(item.id)"
                    >
                      <span
                        class="h-8 w-11 shrink-0 rounded-lg ring-1 ring-black/5"
                        :style="{
                          background: `linear-gradient(135deg, ${item.swatch[0]} 0 46%, ${item.swatch[1]} 46% 78%, ${item.swatch[2]} 78% 100%)`,
                        }"
                      />
                      <span class="flex min-w-0 flex-1 flex-col">
                        <span class="truncate text-sm font-semibold text-gray-900">{{ item.label }}</span>
                        <span class="text-muted truncate text-[11px]">{{ item.description }}</span>
                      </span>
                      <UIcon
                        v-if="item.id === templateId"
                        name="i-lucide-check"
                        class="text-primary shrink-0 text-base"
                        aria-hidden="true"
                      />
                    </button>
                    <p class="text-muted border-default mt-1 border-t px-2 pt-2 text-[11px] leading-relaxed">
                      模板可改变配色、排版与区块布局，内容与截屏结果保持一致；选择会被记住。
                    </p>
                  </div>
                </template>
              </UPopover>

              <!-- 生成 / 显示设定（内联） -->
              <UPopover
                :open="isSettingsOpen"
                :content="{ align: 'end', side: 'bottom', sideOffset: 10 }"
                :ui="{ content: 'bg-transparent shadow-none ring-0 rounded-none' }"
                class="flex shrink-0"
                @update:open="isSettingsOpen = $event"
              >
                <UButton
                  size="xl"
                  icon="i-lucide-settings"
                  variant="ghost"
                  class="nm-control-btn group shrink-0 justify-center rounded-xl border"
                  :ui="{ leadingIcon: 'transition-transform duration-500 group-hover:rotate-90' }"
                >
                  设定
                </UButton>
                <template #content>
                  <UCard
                    :ui="{
                      root: 'w-76 max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-rose-100/80 bg-white/95 shadow-[0_24px_64px_-24px_rgba(244,114,182,0.55)] ring-1 ring-white/70 backdrop-blur-xl sm:w-84',
                      header: 'p-0 sm:p-0',
                      body: 'p-0 sm:p-0',
                      footer: 'p-0 sm:p-0',
                    }"
                  >
                    <template #header>
                      <div class="flex items-center gap-3 bg-linear-to-r from-rose-50/90 via-white to-fuchsia-50/70 px-4 py-3.5">
                        <div
                          class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-rose-500 to-fuchsia-500 shadow-lg shadow-rose-500/20"
                        >
                          <UIcon name="i-lucide-settings" class="text-lg text-white" />
                        </div>
                        <div class="min-w-0 flex-1">
                          <h3 class="text-sm font-bold text-gray-900 sm:text-base">叙事设定</h3>
                          <p class="text-[11px] text-rose-500/80">选择需要生成与显示的内容</p>
                        </div>
                        <UButton
                          icon="i-lucide-rotate-ccw"
                          variant="ghost"
                          size="xs"
                          color="neutral"
                          title="恢复默认"
                          aria-label="恢复默认设定"
                          @click="narrativeStore.restoreDefaults()"
                        />
                      </div>
                    </template>

                    <!-- 列头：点击可一键切换整列开关 -->
                    <div class="grid grid-cols-[1fr_3.5rem_3.5rem] items-center gap-1 border-b border-rose-100/70 bg-rose-50/40 px-4 py-2">
                      <span class="text-[11px] font-semibold tracking-wide text-gray-500">内容</span>
                      <button
                        type="button"
                        class="rounded-md py-1 text-center text-[11px] font-semibold tracking-wide text-rose-600 transition-colors hover:bg-rose-100/70"
                        title="点击切换全部生成项"
                        @click="toggleAll('generate')"
                      >
                        生成
                      </button>
                      <button
                        type="button"
                        class="rounded-md py-1 text-center text-[11px] font-semibold tracking-wide text-sky-600 transition-colors hover:bg-sky-100/70"
                        title="点击切换全部显示项"
                        @click="toggleAll('show')"
                      >
                        显示
                      </button>
                    </div>

                    <!-- 各区块的生成 / 显示开关 -->
                    <div class="max-h-[min(56vh,22rem)] divide-y divide-rose-50 overflow-y-auto px-2 py-1">
                      <div
                        v-for="item in settingSections"
                        :key="item.key"
                        class="grid grid-cols-[1fr_3.5rem_3.5rem] items-center gap-1 rounded-lg px-2 py-2 transition-colors hover:bg-rose-50/60"
                      >
                        <div class="flex min-w-0 items-center gap-2">
                          <UIcon :name="item.icon" class="shrink-0 text-base" :class="item.tone" />
                          <div class="min-w-0">
                            <p class="truncate text-sm font-medium text-gray-800">{{ item.label }}</p>
                            <p class="truncate text-[10px]" :class="isShowBlocked(item) ? 'text-amber-500' : 'text-gray-400'">
                              {{ settingHint(item) }}
                            </p>
                          </div>
                        </div>
                        <div class="flex justify-center">
                          <USwitch
                            :model-value="narrativeStore.generate[item.key]"
                            color="error"
                            size="lg"
                            :aria-label="`生成${item.label}`"
                            @update:modelValue="(v) => setFlag('generate', item.key, v)"
                          />
                        </div>
                        <div class="flex justify-center">
                          <USwitch
                            :model-value="narrativeStore.show[item.key]"
                            :disabled="isShowDisabled(item)"
                            color="error"
                            size="lg"
                            :aria-label="`显示${item.label}`"
                            @update:modelValue="(v) => setFlag('show', item.key, v)"
                          />
                        </div>
                      </div>
                    </div>

                    <template #footer>
                      <div
                        class="flex items-start gap-2 border-t border-rose-100/70 bg-rose-50/40 px-4 py-3 text-[11px] leading-relaxed text-gray-500"
                      >
                        <UIcon name="i-lucide-info" class="mt-0.5 shrink-0 text-sm text-rose-400" />
                        <span>
                          默认仅生成并显示病例与故事；生成顺序由各页面顶部的「生成流程」设定决定，未生成部分保留占位内容。显示设定同时作用于截屏。
                        </span>
                      </div>
                    </template>
                  </UCard>
                </template>
              </UPopover>
            </div>
          </div>
        </div>

        <!-- 叙事医学内容容器（截屏目标：叙事单页）
             四套模板各自为一个单文件组件，由 Narrative/index.vue 按 templateId 分流 -->
        <Narrative :data="data" />
      </div>
    </div>
  </ProjectPageShell>
</template>

<script setup lang="ts">
import type { NarrativeFlags, NarrativeSectionKey, NarrativeSettingKind } from '~/types/narrative'
import { NARRATIVE_SETTING_SECTIONS, type NarrativeSettingSection } from '~/utils/narrativeSections'
import Narrative from '~/components/Narrative/index.vue'

definePageMeta({
  title: '叙事生成',
})

const { t } = useI18n()

const narrativeStore = useNarrativeStore()
const { disease, data, showPlan, isSettingsOpen, isGenerating, generateNarrative } = useNarrativeViewModel()

// 模板选择以注册表解析结果为准，本地脏值或已下线模板自动回退默认模板
const templateId = computed(() => resolveNarrativeTemplate(narrativeStore.templateId).id)
const templates = NARRATIVE_TEMPLATES
const isTemplateOpen = ref(false)
const settingSections = NARRATIVE_SETTING_SECTIONS

function selectTemplate(id: string) {
  narrativeStore.setTemplate(id)
  isTemplateOpen.value = false
}

// 显示开关依附所属卡片：所属卡片未显示时禁用并给出提示
function isShowDisabled(section: NarrativeSettingSection): boolean {
  if (!section.showDependsOn) return false
  return !showPlan.value[section.showDependsOn]
}
function isShowBlocked(section: NarrativeSettingSection): boolean {
  return isShowDisabled(section)
}
function settingHint(section: NarrativeSettingSection): string {
  return isShowDisabled(section) ? '需先显示所属卡片' : section.hint
}

function setFlag(kind: NarrativeSettingKind, key: NarrativeSectionKey, value: boolean) {
  narrativeStore[kind][key] = value
}

// 列头点击：在「全开」与「全关」之间切换
function toggleAll(kind: NarrativeSettingKind) {
  const flags = narrativeStore[kind]
  const allOn = (Object.keys(flags) as NarrativeSectionKey[]).every((key) => flags[key])
  narrativeStore.setAll(kind, !allOn)
}
</script>

<style>
/* ========== 页面级控件样式（随模板主色变化，位于截屏根节点之外） ========== */
.nm-page {
  background: var(--nm-page-bg, linear-gradient(to bottom right, #f6f4ee, #eef0f6, #f4f1e8));
}

.nm-control-label {
  color: var(--nm-control, #e11d48);
}
.nm-control-line-left {
  background: linear-gradient(to left, var(--nm-control-line, rgb(251 113 133 / 60%)), transparent);
}
.nm-control-line-right {
  background: linear-gradient(to right, var(--nm-control-line, rgb(251 113 133 / 60%)), transparent);
}
.nm-control-input {
  transition: box-shadow 300ms ease;
}
.nm-control-input:focus {
  box-shadow:
    0 0 0 4px var(--nm-control-soft, rgb(236 72 153 / 8%)),
    0 0 0 2px var(--nm-control-ring, rgb(251 113 133 / 60%));
}
.nm-generate-btn {
  background: var(--nm-control-strong, #f43f5e);
  box-shadow: var(--nm-control-shadow, 0 10px 15px -3px rgb(244 63 94 / 25%));
}
.nm-generate-btn:hover,
.nm-generate-btn:active {
  background: var(--nm-control-hover, #e11d48);
  box-shadow: var(--nm-control-shadow-hover, 0 18px 30px -12px rgb(244 63 94 / 35%));
}
/* 模板 / 设定按钮是 UButton 子组件，类名落在其根节点上，全局样式直接命中 */
.nm-control-btn {
  color: var(--nm-control, #e11d48);
  background: var(--nm-control-btn-bg, rgb(255 255 255 / 75%));
  border-color: var(--nm-control-btn-border, rgb(254 205 211 / 80%));
  font-weight: 500;
  box-shadow: var(--nm-control-btn-shadow, 0 8px 22px -16px rgb(244 114 182 / 90%));
  backdrop-filter: blur(4px);
  transition: all 300ms ease;
}
.nm-control-btn:hover {
  background: var(--nm-control-btn-hover, rgb(255 241 242 / 90%));
  border-color: var(--nm-control-btn-border-hover, rgb(253 164 175 / 90%));
}

/* 学术手札：靛蓝鎏金控件 */
.nm-page[data-nm-template='scholar'] {
  --nm-page-bg: linear-gradient(165deg, #eef0f6 0%, #f6f4ee 55%, #ece9df 100%);
  --nm-control: #1e2a5a;
  --nm-control-strong: #1e2a5a;
  --nm-control-hover: #16204a;
  --nm-control-line: rgb(201 162 39 / 55%);
  --nm-control-ring: rgb(201 162 39 / 45%);
  --nm-control-soft: rgb(201 162 39 / 10%);
  --nm-control-shadow: 0 10px 20px -10px rgb(23 32 74 / 45%);
  --nm-control-shadow-hover: 0 16px 28px -12px rgb(23 32 74 / 50%);
  --nm-control-btn-bg: rgb(255 255 255 / 85%);
  --nm-control-btn-border: rgb(30 42 90 / 18%);
  --nm-control-btn-hover: #fdfcf9;
  --nm-control-btn-border-hover: rgb(201 162 39 / 55%);
  --nm-control-btn-shadow: 0 8px 22px -16px rgb(23 32 74 / 45%);
}

/* 朱砂：朱砂红 + 鎏金控件 */
.nm-page[data-nm-template='vermilion'] {
  --nm-page-bg: #f1ece3;
  --nm-control: #9f1239;
  --nm-control-strong: #9f1239;
  --nm-control-hover: #881337;
  --nm-control-line: rgb(201 162 39 / 55%);
  --nm-control-ring: rgb(159 18 57 / 45%);
  --nm-control-soft: rgb(159 18 57 / 8%);
  --nm-control-shadow: 0 10px 22px -12px rgb(159 18 57 / 35%);
  --nm-control-shadow-hover: 0 16px 30px -14px rgb(159 18 57 / 40%);
  --nm-control-btn-bg: rgb(255 255 255 / 88%);
  --nm-control-btn-border: rgb(159 18 57 / 22%);
  --nm-control-btn-hover: #fdf8f3;
  --nm-control-btn-border-hover: rgb(201 162 39 / 55%);
  --nm-control-btn-shadow: 0 8px 20px -16px rgb(159 18 57 / 30%);
}

/* 刊物：冷石墨 + 钴蓝控件（与墨黑封面对应） */
.nm-page[data-nm-template='magazine'] {
  --nm-page-bg: #e6e6e4;
  --nm-control: #1d4ed8;
  --nm-control-strong: #0e0f12;
  --nm-control-hover: #1d4ed8;
  --nm-control-line: rgb(14 15 18 / 40%);
  --nm-control-ring: rgb(37 99 235 / 45%);
  --nm-control-soft: rgb(37 99 235 / 8%);
  --nm-control-shadow: 0 10px 22px -12px rgb(14 15 18 / 30%);
  --nm-control-shadow-hover: 0 16px 30px -14px rgb(37 99 235 / 35%);
  --nm-control-btn-bg: rgb(255 255 255 / 88%);
  --nm-control-btn-border: rgb(14 15 18 / 20%);
  --nm-control-btn-hover: #fafaf9;
  --nm-control-btn-border-hover: rgb(14 15 18 / 40%);
  --nm-control-btn-shadow: 0 8px 20px -16px rgb(14 15 18 / 28%);
}

/* 深色胶片：页面深色底 */
.nm-page[data-nm-template='film'] {
  --nm-page-bg: linear-gradient(180deg, #10151c 0%, #0a0e13 100%);
}

/* ========== 叙事单页共享结构样式 ==========
   只消费 --nm-* 视觉令牌，令牌取值由各模板单文件组件注入。
   本块不加 scoped：#nm-sheet 与 BlockContent 等子组件共用同一套 nm-* 钩子，
   同时保证 ButtonCapture 克隆 #nm-sheet 子树时样式随元素保留。 */

.nm-sheet {
  position: relative;
  background: radial-gradient(circle at top, var(--nm-paper-from, #ffffff), var(--nm-paper-to, #fff7fa));
  border-radius: var(--nm-sheet-radius, 0.75rem);
  box-shadow:
    var(--nm-sheet-shadow, 0 25px 60px -20px rgb(244 114 182 / 25%)),
    0 0 0 1px var(--nm-sheet-ring, rgb(255 255 255 / 70%));
  color: var(--nm-text, #374151);
  animation: var(--nm-page-anim, nm-page-fade-in 900ms ease-out both);
}

@keyframes nm-page-fade-in {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.99);
    filter: blur(2px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

/* 纸张装饰光晕 */
.nm-decor {
  opacity: var(--nm-decor-opacity, 1);
}
.nm-decor-1 {
  background: var(--nm-decor-1, linear-gradient(to right, #f0abfc66, #fde68a66, #a5f3fc66));
}
.nm-decor-2 {
  background: var(--nm-decor-2, linear-gradient(to bottom right, #fecdd34d, #fed7aa4d));
}
.nm-decor-3 {
  background: var(--nm-decor-3, linear-gradient(to top right, #a5f3fc4d, #ddd6fe4d));
}

/* 刊头文字 */
.nm-title {
  font-family: var(--nm-title-font, inherit);
  font-weight: var(--nm-title-weight, 800);
  letter-spacing: var(--nm-title-tracking, normal);
  background-image: var(--nm-title-bg, none);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--nm-title-color, transparent);
  filter: var(--nm-title-shadow, drop-shadow(0 3px 6px rgb(0 0 0 / 18%)));
}
.nm-nameplate-line {
  background: var(--nm-nameplate-line, linear-gradient(to right, transparent, #94a3b8b3, transparent));
}
.nm-nameplate {
  font-family: var(--nm-nameplate-font, ui-serif, Georgia, serif);
  font-weight: var(--nm-nameplate-weight, 700);
  letter-spacing: var(--nm-nameplate-tracking, 0.25em);
  background-image: var(--nm-nameplate-bg, none);
  -webkit-background-clip: text;
  background-clip: text;
  color: var(--nm-nameplate-color, #111827);
}
.nm-nameplate-sub {
  color: var(--nm-muted, #64748b);
  letter-spacing: var(--nm-nameplate-sub-tracking, 0.45em);
}

/* 区块容器与卡片 */
.nm-blocks {
  gap: var(--nm-gap, 1.25rem);
}
.nm-block {
  position: relative;
  border-radius: var(--nm-card-radius, 0.75rem);
  animation: var(--nm-block-anim, nm-card-rise 700ms ease-out both);
  animation-delay: var(--nm-delay, 0ms);
}
.nm-block::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--nm-card-radius, 0.75rem);
  box-shadow: var(--nm-card-shadow, 0 30px 60px -40px rgb(236 72 153 / 40%));
  pointer-events: none;
}

/* 各区块把模板提供的 5 组主色映射到统一的 accent 变量 */
.nm-block {
  --nm-accent-from: var(--nm-case-from, #fb7185);
  --nm-accent-via: var(--nm-case-via, #e879f9);
  --nm-accent-to: var(--nm-case-to, #f472b6);
  --nm-accent-tone: var(--nm-case-tone, #e11d48);
}
.nm-block[data-nm-section='story'] {
  --nm-accent-from: var(--nm-story-from, #fbbf24);
  --nm-accent-via: var(--nm-story-via, #fb923c);
  --nm-accent-to: var(--nm-story-to, #fb7185);
  --nm-accent-tone: var(--nm-story-tone, #d97706);
}
.nm-block[data-nm-section='conversation'] {
  --nm-accent-from: var(--nm-conversation-from, #22d3ee);
  --nm-accent-via: var(--nm-conversation-via, #38bdf8);
  --nm-accent-to: var(--nm-conversation-to, #60a5fa);
  --nm-accent-tone: var(--nm-conversation-tone, #0891b2);
}
.nm-block[data-nm-section='discussion'] {
  --nm-accent-from: var(--nm-discussion-from, #34d399);
  --nm-accent-via: var(--nm-discussion-via, #2dd4bf);
  --nm-accent-to: var(--nm-discussion-to, #22d3ee);
  --nm-accent-tone: var(--nm-discussion-tone, #059669);
}
.nm-block[data-nm-section='comment'] {
  --nm-accent-from: var(--nm-comment-from, #a78bfa);
  --nm-accent-via: var(--nm-comment-via, #c084fc);
  --nm-accent-to: var(--nm-comment-to, #e879f9);
  --nm-accent-tone: var(--nm-comment-tone, #7c3aed);
}

.nm-block-accent {
  position: absolute;
  z-index: 1;
  inset: 0 auto auto 0;
  width: var(--nm-accent-width, 100%);
  height: var(--nm-accent-height, 3px);
  background: linear-gradient(
    var(--nm-accent-angle, 90deg),
    var(--nm-accent-from),
    var(--nm-accent-via),
    var(--nm-accent-to)
  );
  opacity: var(--nm-accent-opacity, 0.9);
}

.nm-card-root {
  background: var(--nm-card-bg, rgb(255 255 255 / 90%));
  backdrop-filter: blur(var(--nm-card-blur, 8px));
  border: var(--nm-card-border-width, 0) solid var(--nm-card-border-color, transparent);
  border-radius: var(--nm-card-radius, 0.75rem);
}
.nm-card-head {
  border-color: var(--nm-card-head-border, color-mix(in srgb, var(--nm-accent-from) 20%, white));
  background: var(
    --nm-card-head-bg,
    linear-gradient(
      to right,
      color-mix(in srgb, var(--nm-accent-from) 12%, white),
      #ffffff,
      color-mix(in srgb, var(--nm-accent-via) 10%, white)
    )
  );
}
.nm-icon {
  border-radius: var(--nm-icon-radius, 0.5rem);
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--nm-accent-from) 88%, #000000),
    color-mix(in srgb, var(--nm-accent-via) 88%, #000000)
  );
  box-shadow: var(--nm-icon-shadow, 0 10px 15px -3px color-mix(in srgb, var(--nm-accent-from) 20%, transparent));
}
.nm-block-title {
  color: var(--nm-title-strong, #111827);
}
.nm-block-sub {
  color: var(--nm-accent-tone);
  opacity: 0.8;
}
.nm-badge {
  background: color-mix(in srgb, var(--nm-accent-from) 12%, transparent);
  color: color-mix(in srgb, var(--nm-accent-tone) 85%, #111827);
  border-radius: var(--nm-badge-radius, 9999px);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nm-accent-from) 25%, transparent);
}

/* 区块内容 */
.nm-field-label {
  color: var(--nm-accent-tone);
}
.nm-field-value {
  color: var(--nm-text, #374151);
}
.nm-placeholder {
  color: var(--nm-text, #374151);
}
.nm-placeholder-muted {
  color: var(--nm-muted, #6b7280);
}

/* 患者头像 */
.nm-avatar {
  position: relative;
  box-shadow: var(--nm-avatar-shadow, 0 10px 15px -3px rgb(0 0 0 / 10%));
  animation: var(--nm-avatar-anim, nm-float-gentle 6s ease-in-out infinite);
}
.nm-avatar::after {
  content: '';
  position: absolute;
  inset: -6px;
  border-radius: 9999px;
  background: radial-gradient(circle, color-mix(in srgb, var(--nm-accent-from) 18%, transparent) 0%, transparent 70%);
  filter: blur(12px);
  opacity: 0.8;
}
.nm-avatar-ring {
  box-shadow:
    0 0 0 2px #ffffff,
    0 0 0 4px var(--nm-avatar-ring, rgb(254 205 211 / 60%));
}
.nm-avatar-mask {
  background: var(--nm-mask-bg, rgb(255 255 255 / 80%));
  color: var(--nm-accent-tone);
}

@keyframes nm-float-gentle {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-6px);
  }
}
@keyframes nm-card-rise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 故事插图 */
.nm-illus {
  position: relative;
  transition:
    transform 400ms ease,
    box-shadow 400ms ease;
}
.nm-illus:hover {
  transform: var(--nm-illus-hover-transform, translateY(-4px) scale(1.01));
  box-shadow: var(--nm-illus-hover-shadow, 0 18px 40px -24px rgb(249 115 22 / 50%));
}
.nm-illus-empty {
  background: var(--nm-illus-bg, linear-gradient(to bottom right, #fef3c7, #ffedd5, #ffe4e6));
}
.nm-illus-icon {
  color: var(--nm-accent-tone);
}
.nm-illus-label {
  color: color-mix(in srgb, var(--nm-accent-tone) 80%, transparent);
}

/* 对话气泡 / 讨论项 / 重点框 */
.nm-bubble {
  border: 1px solid color-mix(in srgb, var(--nm-accent-from) 22%, white);
  background: linear-gradient(to bottom right, color-mix(in srgb, var(--nm-accent-from) 12%, white), #ffffff);
  box-shadow: var(--nm-bubble-shadow, 0 20px 40px -30px rgb(14 165 233 / 40%));
  transition:
    transform 400ms ease,
    box-shadow 400ms ease;
}
.nm-bubble:hover {
  transform: var(--nm-bubble-hover-transform, translateY(-2px));
  box-shadow: var(--nm-bubble-hover-shadow, 0 24px 44px -28px rgb(14 165 233 / 45%));
}
.nm-bubble-label {
  color: color-mix(in srgb, var(--nm-accent-tone) 85%, #111827);
}
.nm-discussion-item {
  border: 1px solid color-mix(in srgb, var(--nm-accent-from) 22%, white);
  background: linear-gradient(to bottom right, color-mix(in srgb, var(--nm-accent-from) 10%, white), #ffffff);
  box-shadow: var(--nm-item-shadow, none);
  transition:
    transform 400ms ease,
    box-shadow 400ms ease;
}
.nm-discussion-item:hover {
  transform: var(--nm-item-hover-transform, translateY(-3px));
  box-shadow: var(--nm-item-hover-shadow, 0 18px 38px -26px rgb(16 185 129 / 45%));
}
.nm-discussion-label {
  color: color-mix(in srgb, var(--nm-accent-tone) 85%, #111827);
}
.nm-highlight {
  border: 1px solid color-mix(in srgb, var(--nm-accent-from) 22%, white);
  background: var(
    --nm-highlight-bg,
    linear-gradient(
      to bottom right,
      color-mix(in srgb, var(--nm-accent-from) 10%, white),
      #ffffff,
      color-mix(in srgb, var(--nm-accent-via) 8%, white)
    )
  );
}

/* Markdown 正文 */
.story-md p {
  text-indent: 2em;
}
.nm-md p {
  margin-top: 0.75rem;
  margin-bottom: 0.75rem;
  line-height: 1.8;
  color: var(--nm-md-text, #374151);
}
.nm-md p:first-child {
  margin-top: 0;
}
.nm-md p:last-child {
  margin-bottom: 0;
}
.nm-md strong {
  font-weight: 600;
  color: var(--nm-title-strong, #111827);
}

/* 页脚 */
.nm-footer-line {
  background: var(--nm-footer-line, linear-gradient(to right, transparent, #f0abfc99, transparent));
}
.nm-footer-text {
  color: var(--nm-footer-text, rgb(251 113 133 / 70%));
}

/* 头像生成中遮罩的淡入淡出 */
.nm-fade-enter-active,
.nm-fade-leave-active {
  transition: opacity 300ms ease;
}
.nm-fade-enter-from,
.nm-fade-leave-to {
  opacity: 0;
}

/* 打印规则收敛到叙事单页根节点 */
@media print {
  .nm-sheet {
    box-shadow: none !important;
    border-radius: 0 !important;
    animation: none !important;
  }
  .nm-sheet .nm-decor {
    display: none !important;
  }
  .nm-sheet .nm-block,
  .nm-sheet .nm-avatar,
  .nm-sheet .nm-illus,
  .nm-sheet .nm-bubble,
  .nm-sheet .nm-discussion-item {
    animation: none !important;
    transform: none !important;
    box-shadow: none !important;
  }
  .nm-sheet .nm-block,
  .nm-sheet .nm-illus,
  .nm-sheet .nm-bubble,
  .nm-sheet .nm-discussion-item {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>
