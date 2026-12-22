<template>
  <ProjectPageShell id="pages-project-narrative-medicine" :title="t('sidebar.narrativeMedicine')" flush>
    <div class="nm-page min-h-full w-full overflow-auto py-6 sm:py-8 md:py-10" :data-nm-template="templateId">
      <div class="mx-auto w-full max-w-4xl px-3 sm:px-4 md:px-6">
        <!-- 视口工具：独立于 #nm-sheet，避免被截入导出图片 -->
        <div class="nm-topbar mb-5 flex items-center justify-between gap-3 sm:mb-7">
          <div class="nm-masthead hidden min-w-0 items-center gap-3 sm:flex">
            <span class="nm-masthead-mark" aria-hidden="true" />
            <span class="nm-masthead-text truncate font-serif text-[11px] tracking-[0.3em] italic"
              >NARRATIVE MEDICINE</span
            >
          </div>
          <div class="nm-view-tools flex shrink-0 items-center">
            <ButtonCapture
              capture-id="nm-sheet"
              :label="t('common.capture')"
              size="sm"
              class="nm-view-tool h-10 sm:h-9"
            />
            <span class="nm-view-tool-divider mx-1 h-3.5 w-px" aria-hidden="true" />
            <ButtonFullscreen target-id="nm-sheet" size="sm" class="nm-view-tool h-10 sm:h-9" />
          </div>
        </div>

        <!-- 输入台面：疾病设定 + 生成叙事 / 读取 / 模板 / 设定 -->
        <section class="nm-desk mb-6 sm:mb-8" :aria-label="t('narrative.diseaseSetting')">
          <header class="nm-desk-head">
            <span class="nm-desk-bar" aria-hidden="true" />
            <h2 class="nm-desk-title">{{ t('narrative.diseaseSetting') }}</h2>
            <span class="nm-desk-rule" aria-hidden="true" />
            <span class="nm-desk-meta">CASE COMPOSER</span>
          </header>

          <div class="nm-desk-main">
            <div class="nm-desk-field">
              <UIcon name="i-lucide-stethoscope" class="nm-desk-icon size-5 shrink-0" aria-hidden="true" />
              <label for="nm-disease-input" class="sr-only">{{ t('narrative.diseaseSetting') }}</label>
              <UInput
                id="nm-disease-input"
                v-model="disease"
                size="lg"
                variant="none"
                :placeholder="t('narrative.diseasePlaceholder')"
                class="min-w-0 flex-1"
                :ui="{
                  base: 'nm-desk-input h-full w-full bg-transparent text-base focus:outline-none',
                }"
              />
            </div>

            <!-- 主操作：生成叙事 -->
            <UButton
              size="xl"
              icon="i-lucide-sparkles"
              variant="solid"
              color="neutral"
              :loading="isGenerating"
              :ui="{ base: 'nm-desk-primary' }"
              class="h-14 w-full shrink-0 justify-center px-8 text-base font-semibold tracking-[0.2em] transition-colors duration-300 sm:w-auto sm:min-w-52"
              @click="generateNarrative"
            >
              {{ t('narrative.generate') }}
            </UButton>
          </div>

          <div class="nm-desk-links">
            <!-- 读取公开记录（records 中 public = true） -->
            <UButton
              size="lg"
              icon="i-lucide-download"
              variant="ghost"
              color="neutral"
              title="读取 records 中 public 为 true 的公开记录"
              :loading="isPublicRecordsLoading"
              class="nm-desk-link min-w-0"
              @click="openPublicRecords"
            >
              {{ t('flow.read') }}
            </UButton>

            <span class="nm-desk-dot" aria-hidden="true">·</span>

            <!-- 显示模板选择器（内联，位于 #nm-sheet 之外，避免被截入图片） -->
            <UPopover
              v-model:open="isTemplateOpen"
              :content="{ align: 'end', side: 'bottom', sideOffset: 10 }"
              class="nm-desk-item"
            >
              <UButton size="lg" icon="i-lucide-palette" variant="ghost" color="neutral" class="nm-desk-link min-w-0">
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

            <span class="nm-desk-dot" aria-hidden="true">·</span>

            <!-- 生成 / 显示设定（内联） -->
            <UPopover
              :open="isSettingsOpen"
              :content="{ align: 'end', side: 'bottom', sideOffset: 10 }"
              :ui="{ content: 'bg-transparent shadow-none ring-0 rounded-none' }"
              class="nm-desk-item"
              @update:open="isSettingsOpen = $event"
            >
              <UButton
                size="lg"
                icon="i-lucide-settings"
                variant="ghost"
                color="neutral"
                class="nm-desk-link group min-w-0"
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
                    <div
                      class="flex items-center gap-3 bg-linear-to-r from-rose-50/90 via-white to-fuchsia-50/70 px-4 py-3.5"
                    >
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
                  <div
                    class="grid grid-cols-[1fr_3.5rem_3.5rem] items-center gap-1 border-b border-rose-100/70 bg-rose-50/40 px-4 py-2"
                  >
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
                          <p
                            class="truncate text-[10px]"
                            :class="isShowBlocked(item) ? 'text-amber-500' : 'text-gray-400'"
                          >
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
        </section>

        <!-- 叙事医学内容容器（截屏目标：叙事单页）
             四套模板各自为一个单文件组件，由 Narrative/index.vue 按 templateId 分流 -->
        <Narrative :data="data" />
      </div>

      <!-- 公开记录读取弹窗（位于 #nm-sheet 之外，避免被截入图片） -->
      <UModal
        v-model:open="isPublicRecordsOpen"
        title="读取公开记录"
        description="仅列出 public 为 true 的公开记录，选择一条后覆盖当前病例、故事等内容。"
        :ui="{ footer: 'justify-end' }"
      >
        <template #body>
          <div v-if="isPublicRecordsLoading" class="text-muted flex items-center justify-center gap-2 py-8 text-sm">
            <UIcon name="i-lucide-loader-circle" class="size-4 animate-spin" />
            正在读取公开记录…
          </div>
          <div v-else-if="publicRecords.length" class="max-h-72 space-y-1 overflow-y-auto">
            <button
              v-for="row in publicRecords"
              :key="row.id"
              type="button"
              class="border-default hover:bg-elevated flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors"
              :class="
                selectedPublicRecordId === row.id ? 'border-primary bg-primary/5 ring-primary/30 ring-1' : 'bg-default'
              "
              @click="selectedPublicRecordId = row.id"
            >
              <UIcon name="i-lucide-file-text" class="text-muted size-4 shrink-0" />
              <span class="min-w-0 flex-1">
                <span class="text-highlighted block truncate text-xs font-medium">记录 #{{ row.id }}</span>
                <span class="text-muted block truncate text-[11px]">{{ savedRecordPreview(row) }}</span>
              </span>
              <UIcon
                v-if="selectedPublicRecordId === row.id"
                name="i-lucide-circle-check"
                class="text-primary size-4 shrink-0"
              />
            </button>
          </div>
          <p v-else class="text-muted text-sm">暂无公开记录</p>
        </template>
        <template #footer="{ close }">
          <UButton label="取消" color="neutral" variant="ghost" @click="close" />
          <UButton
            label="读取所选记录"
            icon="i-lucide-download"
            color="primary"
            :disabled="selectedPublicRecordId === null"
            @click="confirmReadPublicRecord(close)"
          />
        </template>
      </UModal>
    </div>
  </ProjectPageShell>
</template>

<script setup lang="ts">
import type { NarrativeFlags, NarrativeSectionKey, NarrativeSettingKind } from '~/types/narrative'
import type { SavedRecord } from '~/types/record'
import { NARRATIVE_SETTING_SECTIONS, type NarrativeSettingSection } from '~/utils/narrativeSections'
import { savedRecordPreview } from '~/utils/recordContent'
import Narrative from '~/components/Narrative/index.vue'

definePageMeta({
  title: '叙事生成',
})

const { t } = useI18n()
const toast = useToast()
const recordStore = useRecordStore()

// 公开记录（public = true）读取
const isPublicRecordsOpen = ref(false)
const isPublicRecordsLoading = ref(false)
const publicRecords = ref<SavedRecord[]>([])
const selectedPublicRecordId = ref<number | null>(null)

async function openPublicRecords() {
  isPublicRecordsOpen.value = true
  isPublicRecordsLoading.value = true
  selectedPublicRecordId.value = null
  try {
    const response = await $fetch<{ records: SavedRecord[] }>('/api/records', { query: { public: 'true' } })
    // 即便返回列表受会话影响，也只在前端保留 public = true 的记录
    publicRecords.value = (response.records ?? []).filter((row) => row.public === true)
  } catch (error: any) {
    publicRecords.value = []
    toast.add({
      title: error?.data?.statusMessage || error?.data?.message || error?.statusMessage || '读取公开记录失败',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    isPublicRecordsLoading.value = false
  }
}

function confirmReadPublicRecord(close: () => void) {
  const row = publicRecords.value.find((item) => item.id === selectedPublicRecordId.value)
  if (!row || !recordStore.applySavedRecord(row)) {
    toast.add({ title: '所选记录暂无可读取的内容', color: 'warning', icon: 'i-lucide-info' })
    return
  }
  close()
  toast.add({ title: `已读取公开记录 #${row.id} 的内容`, color: 'success', icon: 'i-lucide-circle-check' })
}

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
  --nm-serif: Georgia, 'Times New Roman', serif;
  --nm-ink: #1c1917;
  --nm-ink-soft: #6b6257;
  --nm-ink-line: rgb(30 27 24 / 18%);
  --nm-gold: #c9a227;
  --nm-gold-light: #e6cd8f;
  --nm-gold-ink: #17130c;
  /* 档案台面：面板底、墨色、细线、点缀色 */
  --nm-desk-paper: linear-gradient(180deg, rgb(255 253 248 / 94%), rgb(250 246 236 / 88%));
  --nm-desk-ink: #211d18;
  --nm-desk-muted: #8b8071;
  --nm-desk-line: rgb(33 29 24 / 14%);
  --nm-desk-accent: #b0862a;
  --nm-desk-on-ink: #fdfbf6;
  --nm-desk-shadow: 0 26px 60px -40px rgb(33 29 24 / 45%);
  background: var(--nm-page-bg, linear-gradient(to bottom right, #f6f4ee, #eef0f6, #f4f1e8));
}

/* 顶部：衬线字标 + 无框工具 */
.nm-masthead {
  color: var(--nm-desk-muted, #8b8071);
}
.nm-masthead-mark {
  width: 1.75rem;
  height: 1px;
  background: var(--nm-desk-accent, #b0862a);
}
.nm-masthead-text {
  font-family: var(--nm-serif, Georgia, 'Times New Roman', serif);
}
.nm-view-tool-divider {
  background: var(--nm-desk-line, rgb(33 29 24 / 14%));
}
.nm-view-tool {
  color: var(--nm-desk-muted, #8b8071);
  font-weight: 500;
  letter-spacing: 0.08em;
  border-radius: 0.375rem;
  transition:
    color 200ms ease,
    background-color 200ms ease;
}
.nm-view-tool:hover,
.nm-view-tool:focus-visible {
  color: var(--nm-desk-ink, #211d18);
  background: color-mix(in srgb, var(--nm-desk-ink, #211d18) 6%, transparent);
}

/* 档案台面：双线框纸面 + 衬线标题 + 下划线输入 + 墨色主按钮 */
.nm-desk {
  position: relative;
  padding: 1.75rem 1.5rem 1.25rem;
  border: 1px solid var(--nm-desk-line);
  border-radius: 0.75rem;
  background: var(--nm-desk-paper);
  box-shadow: var(--nm-desk-shadow);
  backdrop-filter: blur(10px);
}
/* 内侧再描一道细线，形成档案袋式的双框 */
.nm-desk::before {
  content: '';
  position: absolute;
  inset: 0.375rem;
  border: 1px solid var(--nm-desk-line);
  border-radius: 0.5rem;
  opacity: 0.5;
  pointer-events: none;
}

/* 标题行：竖线 + 衬线标题 + 细线 + 拉丁小标 */
.nm-desk-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-bottom: 1.25rem;
}
.nm-desk-bar {
  width: 2px;
  height: 1.05rem;
  background: var(--nm-desk-accent);
}
.nm-desk-title {
  font-family: var(--nm-serif, Georgia, 'Times New Roman', serif);
  font-size: 0.9375rem;
  font-weight: 500;
  letter-spacing: 0.28em;
  color: var(--nm-desk-ink);
  white-space: nowrap;
}
.nm-desk-rule {
  height: 1px;
  flex: 1;
  background: var(--nm-desk-line);
}
.nm-desk-meta {
  font-family: var(--nm-serif, Georgia, 'Times New Roman', serif);
  font-size: 0.625rem;
  letter-spacing: 0.32em;
  color: var(--nm-desk-muted);
  white-space: nowrap;
}

/* 输入行：浅槽承载输入，无多余线条 */
.nm-desk-main {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.nm-desk-field {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  height: 3.5rem;
  min-width: 0;
  padding: 0 1rem;
  border-radius: 0.5rem;
  background: color-mix(in srgb, var(--nm-desk-ink) 4%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nm-desk-ink) 5%, transparent);
  transition:
    background-color 240ms ease,
    box-shadow 240ms ease;
}
.nm-desk-field:focus-within {
  background: color-mix(in srgb, var(--nm-desk-ink) 6%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nm-desk-accent) 35%, transparent);
}
.nm-desk-icon {
  color: var(--nm-desk-muted);
  transition: color 240ms ease;
}
.nm-desk-field:focus-within .nm-desk-icon {
  color: var(--nm-desk-accent);
}
.nm-desk-input {
  color: var(--nm-desk-ink);
  font-family: var(--nm-serif, Georgia, 'Times New Roman', serif);
  font-size: 1.0625rem;
  letter-spacing: 0.04em;
}
.nm-desk-input::placeholder {
  color: var(--nm-desk-muted);
  font-family: var(--nm-serif, Georgia, 'Times New Roman', serif);
}

/* 主操作：实心墨色，唯一高对比块面 */
.nm-desk-primary {
  color: var(--nm-desk-on-ink);
  background: var(--nm-desk-ink);
  transition:
    background-color 240ms ease,
    box-shadow 240ms ease;
}
.nm-desk-primary:hover,
.nm-desk-primary:active {
  background: var(--nm-desk-accent);
  color: var(--nm-desk-on-ink);
  box-shadow: 0 14px 26px -16px color-mix(in srgb, var(--nm-desk-accent) 70%, transparent);
}

/* 次操作：纯文字 + 中点分隔，无边框无底色 */
.nm-desk-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid var(--nm-desk-line);
}
.nm-desk-item {
  display: flex;
  min-width: 0;
}
.nm-desk-link {
  min-height: 2.75rem;
  padding: 0 0.75rem;
  color: var(--nm-desk-muted);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.18em;
  border-radius: 0.375rem;
  transition:
    color 200ms ease,
    background-color 200ms ease;
}
.nm-desk-link svg {
  color: var(--nm-desk-accent);
}
.nm-desk-link:hover,
.nm-desk-link:focus-visible {
  color: var(--nm-desk-ink);
  background: color-mix(in srgb, var(--nm-desk-ink) 6%, transparent);
}
.nm-desk-dot {
  color: var(--nm-desk-accent);
  font-size: 0.875rem;
  line-height: 1;
}

@media (min-width: 640px) {
  .nm-desk {
    padding: 2rem 2.25rem 1.5rem;
  }
  .nm-desk-main {
    flex-direction: row;
    align-items: center;
    gap: 2rem;
  }
  .nm-desk-field {
    flex: 1 1 0%;
  }
  .nm-desk-links {
    justify-content: flex-end;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nm-desk-field,
  .nm-desk-icon,
  .nm-desk-link,
  .nm-desk-primary {
    transition: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .nm-view-tool {
    transition: none;
  }
}

/* 学术手札：靛蓝纸页 + 鎏金点缀 */
.nm-page[data-nm-template='scholar'] {
  --nm-page-bg: linear-gradient(165deg, #eef0f6 0%, #f6f4ee 55%, #ece9df 100%);
  --nm-desk-paper: linear-gradient(180deg, rgb(252 252 254 / 94%), rgb(244 246 252 / 88%));
  --nm-desk-ink: #1e2a5a;
  --nm-desk-muted: #6d7599;
  --nm-desk-line: rgb(30 42 90 / 16%);
  --nm-desk-accent: #b08a25;
  --nm-desk-on-ink: #fdfcf8;
  --nm-desk-shadow: 0 26px 60px -40px rgb(23 32 74 / 42%);
}

/* 朱砂：暖纸 + 朱砂点缀 */
.nm-page[data-nm-template='vermilion'] {
  --nm-page-bg: #f1ece3;
  --nm-desk-paper: linear-gradient(180deg, rgb(255 252 246 / 94%), rgb(248 241 230 / 88%));
  --nm-desk-ink: #3b1116;
  --nm-desk-muted: #8f6f6b;
  --nm-desk-line: rgb(59 17 22 / 15%);
  --nm-desk-accent: #a8323c;
  --nm-desk-on-ink: #fdf8f2;
  --nm-desk-shadow: 0 26px 60px -40px rgb(59 17 22 / 38%);
}

/* 刊物：冷石墨 + 钴蓝点缀 */
.nm-page[data-nm-template='magazine'] {
  --nm-page-bg: #e6e6e4;
  --nm-gold: #b8c4d6;
  --nm-gold-light: #dbe3ee;
  --nm-gold-ink: #12161c;
  --nm-desk-paper: linear-gradient(180deg, rgb(255 255 255 / 94%), rgb(246 246 244 / 90%));
  --nm-desk-ink: #14161a;
  --nm-desk-muted: #71767e;
  --nm-desk-line: rgb(20 22 26 / 15%);
  --nm-desk-accent: #2f5fb8;
  --nm-desk-on-ink: #fbfbfc;
  --nm-desk-shadow: 0 26px 60px -40px rgb(20 22 26 / 40%);
}

/* 深色胶片：暗房金点缀 */
.nm-page[data-nm-template='film'] {
  --nm-page-bg: linear-gradient(180deg, #10151c 0%, #0a0e13 100%);
  --nm-ink: #f3ead9;
  --nm-ink-soft: #b8a481;
  --nm-ink-line: rgb(212 169 92 / 22%);
  --nm-gold: #d4a95c;
  --nm-gold-light: #f0d49b;
  --nm-gold-ink: #141a21;
  --nm-desk-paper: linear-gradient(180deg, rgb(23 30 39 / 92%), rgb(13 17 23 / 88%));
  --nm-desk-ink: #e9dfcb;
  --nm-desk-muted: #a89a80;
  --nm-desk-line: rgb(212 169 92 / 24%);
  --nm-desk-accent: #d4a95c;
  --nm-desk-on-ink: #141a21;
  --nm-desk-shadow: 0 28px 64px -40px rgb(0 0 0 / 80%);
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
