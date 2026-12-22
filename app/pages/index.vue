<template>
  <div class="home min-h-screen bg-(--paper-bg) text-(--paper-ink) selection:bg-(--paper-raised)">
    <!-- 页眉 -->
    <header class="border-b border-(--paper-line)">
      <div class="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6 sm:px-8 lg:px-12">
        <div class="flex items-center gap-4">
          <span class="text-base font-semibold">URDOC</span>
          <span class="h-4 w-px bg-(--paper-line)" aria-hidden="true" />
          <span class="mono text-xs text-(--paper-muted)">CSTAR · 01—05</span>
        </div>
        <AppLocaleSwitch
          button-class="min-h-11 min-w-11 rounded-lg text-(--paper-secondary) hover:bg-(--paper-raised) hover:text-(--paper-ink)"
        />
      </div>
    </header>

    <!-- 主内容：文字与病例预览不对称两栏 -->
    <main class="mx-auto w-full max-w-6xl px-6 pt-12 pb-16 sm:px-8 lg:px-12 lg:pt-20 lg:pb-24">
      <div
        class="animate-enter grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16"
      >
        <!-- 标题与行动 -->
        <section aria-labelledby="home-title" class="flex flex-col items-start">
          <p class="mono text-xs text-(--paper-muted)">CSTAR · 虚拟病例研究</p>
          <h1
            id="home-title"
            class="mt-6 text-[36px] leading-[1.2] font-semibold tracking-[-0.01em] text-balance sm:text-[48px] lg:text-[56px]"
          >
            {{ t('home.title') }}
          </h1>
          <p class="mt-3 text-sm text-(--paper-muted) sm:text-base">{{ t('home.subtitle') }}</p>
          <p class="mt-6 max-w-xl text-base leading-[1.7] text-(--paper-secondary)">
            {{ t('home.description') }}
          </p>
          <div class="mt-8 flex flex-wrap items-center gap-3">
            <UButton v-for="link in links" :key="link.label" v-bind="link" size="lg" class="min-h-11 rounded-lg" />
          </div>
        </section>

        <!-- CSTAR 流程与病例预览 -->
        <section aria-label="CSTAR 流程与病例预览" class="flex flex-col">
          <ol class="grid grid-cols-1 border-t border-(--paper-line) sm:grid-cols-5">
            <li
              v-for="(stage, index) in stages"
              :key="stage.letter"
              class="grid grid-cols-[32px_28px_1fr] items-center gap-2 border-b border-(--paper-line) py-3 sm:grid-cols-1 sm:items-start sm:gap-1 sm:border-b-0 sm:border-l sm:py-0 sm:pl-4 sm:first:border-l-0"
            >
              <span
                class="mono text-xs"
                :class="index === 0 ? 'text-(--paper-accent)' : 'text-(--paper-muted)'"
              >
                0{{ index + 1 }}
              </span>
              <span
                class="text-xl leading-none font-semibold"
                :class="index === 0 ? 'text-(--paper-accent)' : 'text-(--paper-ink)'"
              >
                {{ stage.letter }}
              </span>
              <span class="text-sm text-(--paper-secondary)">{{ t(stage.label) }}</span>
              <span
                v-if="index === 0"
                class="mt-2 hidden h-0.5 w-8 bg-(--paper-accent) sm:block"
                aria-hidden="true"
              />
            </li>
          </ol>

          <article class="paper-sheet mt-4 rounded-xl p-6 sm:p-8" aria-label="虚拟病例预览">
            <div
              class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-(--paper-line) pb-4"
            >
              <h2 class="mono text-sm font-medium text-(--paper-accent)">CASE / 001</h2>
              <p class="mono text-xs text-(--paper-muted)">CSTAR · 教学病例</p>
            </div>

            <p class="mt-5 text-xl font-semibold text-(--paper-ink) sm:text-2xl">反复心悸两周</p>

            <dl class="mt-5 divide-y divide-(--paper-line)">
              <div
                v-for="field in caseFields"
                :key="field.label"
                class="grid grid-cols-[64px_1fr] gap-4 py-3 sm:grid-cols-[72px_1fr]"
              >
                <dt class="text-sm text-(--paper-muted)">{{ field.label }}</dt>
                <dd class="text-sm leading-[1.7] text-(--paper-secondary)">{{ field.value }}</dd>
              </div>
            </dl>

            <div
              class="mono mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-(--paper-line) pt-4 text-xs text-(--paper-muted)"
            >
              <span>C → S → T → A → R</span>
              <span>步骤 01 / 05</span>
            </div>
          </article>
        </section>
      </div>
    </main>

    <!-- 研究方向 -->
    <footer class="border-t border-(--paper-line)">
      <div
        class="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-6 text-sm text-(--paper-muted) sm:px-8 lg:px-12"
      >
        <span>{{ t('sidebar.narrativeMedicine') }}</span>
        <span>{{ t('sidebar.clinicalSimulation') }}</span>
        <span>{{ t('sidebar.pedagogicalResearch') }}</span>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'

definePageMeta({
  layout: 'landing',
})

const { t } = useI18n()
const localePath = useLocalePath()

const stages = [
  { letter: 'C', label: 'sidebar.generateCase' },
  { letter: 'S', label: 'sidebar.writeStory' },
  { letter: 'T', label: 'sidebar.testTheory' },
  { letter: 'A', label: 'sidebar.interactivePractice' },
  { letter: 'R', label: 'sidebar.evaluateAbility' },
] as const

const caseFields = [
  { label: '患者', value: '女 · 28 岁' },
  { label: '主诉', value: '反复心悸 2 周，活动后加重' },
  { label: '现病史', value: '近 2 周无诱因出现心悸，每次持续数分钟，休息后可缓解；无胸痛、晕厥' },
  { label: '体征', value: '心率 96 次/分，律齐，未闻及病理性杂音' },
] as const

const links = computed<ButtonProps[]>(() => [
  {
    label: t('home.start'),
    to: localePath('/dashboard'),
    icon: 'i-lucide-square-play',
    color: 'neutral',
    variant: 'solid',
  },
  {
    label: t('home.docs'),
    to: localePath('/docs/index'),
    color: 'neutral',
    variant: 'outline',
    trailingIcon: 'i-lucide-arrow-right',
  },
])
</script>

<style scoped>
.home {
  --paper-bg: #f7f4ee;
  --paper-sheet: #fdfbf7;
  --paper-raised: #efe9df;
  --paper-line: rgba(31, 27, 22, 0.12);
  --paper-ink: #1f1b16;
  --paper-secondary: #5e554a;
  --paper-muted: #7b7266;
  --paper-accent: #1b4d63;

  font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
  line-height: 1.6;
  line-break: strict;
}

.mono {
  font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Mono', 'Noto Sans SC', monospace;
  font-variant-numeric: tabular-nums;
}

.paper-sheet {
  background: var(--paper-sheet);
  border: 1px solid var(--paper-line);
  box-shadow: 0 8px 24px rgba(31, 27, 22, 0.06);
}

@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-enter {
  animation: enter 400ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@media (prefers-reduced-motion: reduce) {
  .animate-enter {
    animation: none;
  }
}
</style>
