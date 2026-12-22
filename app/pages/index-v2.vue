<template>
  <div class="relative min-h-screen overflow-hidden bg-[#fafafa] selection:bg-teal-200/60">
    <!-- 环境光晕 -->
    <div
      class="pointer-events-none absolute inset-0"
      style="
        background-image:
          radial-gradient(ellipse 60% 45% at 50% 50%, rgba(20, 184, 166, 0.14) 0%, transparent 60%),
          radial-gradient(ellipse 60% 50% at 20% 20%, rgba(6, 182, 212, 0.1) 0%, transparent 50%),
          radial-gradient(ellipse 60% 50% at 80% 80%, rgba(16, 185, 129, 0.08) 0%, transparent 50%);
      "
    />

    <!-- 精密微点网格 -->
    <div
      class="pointer-events-none absolute inset-0 opacity-70"
      style="
        background-image: radial-gradient(rgba(24, 24, 27, 0.05) 1px, transparent 1px);
        background-size: 32px 32px;
        mask-image: radial-gradient(ellipse 65% 55% at 50% 50%, black 55%, transparent 100%);
        -webkit-mask-image: radial-gradient(ellipse 65% 55% at 50% 50%, black 55%, transparent 100%);
      "
    />

    <!-- 光学镜头同心环 -->
    <div
      class="animate-ring-rotate pointer-events-none absolute top-1/2 left-1/2 size-[80vmin] rounded-full border border-zinc-200/70"
    >
      <div class="absolute inset-[12%] rounded-full border border-zinc-200/60" />
      <div class="absolute inset-[26%] rounded-full border border-zinc-200/50" />
      <div class="absolute inset-[42%] rounded-full border border-zinc-300/40" />
      <div
        class="absolute inset-[58%] rounded-full bg-linear-to-br from-teal-200/40 via-emerald-200/30 to-cyan-200/40 blur-2xl"
      />
    </div>

    <!-- 浮动粒子 -->
    <span
      class="animate-float pointer-events-none absolute top-[22%] left-[18%] size-0.75 rounded-full bg-teal-500/40"
      style="animation-delay: 0s"
    />
    <span
      class="animate-float pointer-events-none absolute top-[35%] right-[15%] size-0.5 rounded-full bg-teal-500/35"
      style="animation-delay: 1.2s"
    />
    <span
      class="animate-float pointer-events-none absolute bottom-[28%] left-[12%] size-0.75 rounded-full bg-emerald-500/30"
      style="animation-delay: 2.5s"
    />
    <span
      class="animate-float pointer-events-none absolute right-[22%] bottom-[20%] size-0.5 rounded-full bg-cyan-500/35"
      style="animation-delay: 3.8s"
    />
    <span
      class="animate-float pointer-events-none absolute top-[12%] left-[45%] size-[1.5px] rounded-full bg-teal-500/30"
      style="animation-delay: 0.8s"
    />
    <span
      class="animate-float pointer-events-none absolute right-[40%] bottom-[15%] size-[2.5px] rounded-full bg-emerald-500/35"
      style="animation-delay: 2s"
    />

    <!-- 语言切换 -->
    <div class="absolute top-4 right-4 z-20 sm:top-6 sm:right-6">
      <AppLocaleSwitch
        button-class="min-h-11 min-w-11 rounded-full border border-zinc-200 bg-white/80 text-zinc-600 shadow-sm backdrop-blur-md transition-colors duration-200 hover:bg-white hover:text-zinc-900"
      />
    </div>

    <!-- 内容层 -->
    <div
      class="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center px-6 py-20 text-center sm:py-24"
    >
      <!-- 顶部标识 -->
      <div
        class="animate-reveal flex items-center gap-3 rounded-full border border-zinc-200 bg-white/80 px-5 py-2 text-[11px] font-medium tracking-[0.25em] text-zinc-500 uppercase shadow-sm backdrop-blur-md"
        style="animation-delay: 0.1s"
      >
        <span class="flex items-center gap-2">
          <span class="size-1.25 animate-pulse rounded-full bg-teal-500 shadow-[0_0_12px_rgba(20,184,166,0.4)]" />
          URDOC
        </span>
        <span class="text-zinc-300">·</span>
        <span class="text-zinc-400">CSTAR</span>
      </div>

      <!-- 标题区 -->
      <header class="mt-10 sm:mt-12">
        <h1 class="animate-reveal" style="animation-delay: 0.2s">
          <span
            class="block text-4xl leading-[1.15] font-bold tracking-tight text-balance text-zinc-900 sm:text-6xl lg:text-7xl xl:text-8xl"
          >
            {{ t('home.title') }}
          </span>
          <span class="mt-4 block text-xs font-light tracking-[0.3em] text-zinc-500 uppercase sm:mt-5 sm:text-sm">
            {{ t('home.subtitle') }}
          </span>
        </h1>
        <p
          class="animate-reveal mx-auto mt-6 max-w-2xl text-base leading-relaxed font-light text-balance text-zinc-600 sm:mt-8 sm:text-lg"
          style="animation-delay: 0.35s"
        >
          {{ t('home.description') }}
        </p>
      </header>

      <!-- 流光分隔线 -->
      <div
        class="animate-reveal relative mt-10 h-px w-24 overflow-hidden rounded-full bg-zinc-200"
        style="animation-delay: 0.5s"
      >
        <div
          class="animate-shimmer absolute inset-0 w-1/2 rounded-full bg-linear-to-r from-transparent to-teal-500/60"
        />
      </div>

      <!-- CSTAR 框架 -->
      <section class="mt-12 w-full max-w-4xl" aria-labelledby="cstar-heading">
        <h2 id="cstar-heading" class="sr-only">CSTAR</h2>
        <ol class="flex flex-wrap items-stretch justify-center gap-4">
          <li
            v-for="(stage, index) in stages"
            :key="stage.letter"
            class="animate-reveal group relative flex w-[calc(50%-0.5rem)] flex-col items-center rounded-xl border border-zinc-200 bg-white/80 px-3 py-5 shadow-sm backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-teal-400/60 hover:bg-white hover:shadow-md sm:w-[calc(33.333%-0.667rem)] lg:w-40"
            :style="{ animationDelay: `${0.6 + index * 0.08}s` }"
          >
            <span class="text-[10px] font-medium tracking-[0.2em] text-zinc-500">0{{ index + 1 }}</span>
            <span class="mt-2 text-3xl font-semibold text-teal-600 transition-colors group-hover:text-teal-700">
              {{ stage.letter }}
            </span>
            <span class="mt-3 text-sm font-medium text-zinc-700">{{ t(stage.label) }}</span>
            <span
              class="mt-4 h-px w-8 bg-linear-to-r from-transparent via-teal-500/50 to-transparent transition-all group-hover:w-12 group-hover:via-teal-500/80"
            />
          </li>
        </ol>
      </section>

      <!-- 行动按钮 -->
      <div class="animate-reveal mt-10 flex flex-wrap items-center justify-center gap-4" style="animation-delay: 1s">
        <UButton v-for="link in links" :key="link.label" v-bind="link" size="lg" class="min-h-11" />
      </div>

      <!-- 研究方向 -->
      <footer
        class="animate-reveal mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[11px] tracking-[0.12em] text-zinc-500"
        style="animation-delay: 1.15s"
      >
        <span>{{ t('sidebar.narrativeMedicine') }}</span>
        <span class="text-zinc-300">·</span>
        <span>{{ t('sidebar.clinicalSimulation') }}</span>
        <span class="text-zinc-300">·</span>
        <span>{{ t('sidebar.pedagogicalResearch') }}</span>
      </footer>
    </div>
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

const links = computed<ButtonProps[]>(() => [
  {
    label: t('home.start'),
    to: localePath('/dashboard'),
    icon: 'i-lucide-square-play',
  },
  {
    label: t('home.docs'),
    to: 'http://localhost:3000/docs/index',
    color: 'neutral',
    variant: 'subtle',
    trailingIcon: 'i-lucide-arrow-right',
  },
])

</script>

<style scoped>
@keyframes reveal {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0) translateX(0);
    opacity: 0.3;
  }
  25% {
    transform: translateY(-20px) translateX(8px);
    opacity: 0.8;
  }
  50% {
    transform: translateY(-8px) translateX(-6px);
    opacity: 0.4;
  }
  75% {
    transform: translateY(-28px) translateX(4px);
    opacity: 0.6;
  }
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(200%);
  }
}

@keyframes ring-rotate {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

.animate-reveal {
  animation: reveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) backwards;
}

.animate-float {
  animation: float 6s ease-in-out infinite;
}

.animate-shimmer {
  animation: shimmer 3s ease-in-out infinite;
}

.animate-ring-rotate {
  animation: ring-rotate 180s linear infinite;
}
</style>
