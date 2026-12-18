<template>
  <UButton
    icon="i-lucide-maximize"
    variant="ghost"
    :aria-label="label"
    :aria-pressed="isFullscreen"
    @click="toggle"
  >
    {{ label }}
  </UButton>
</template>

<script setup lang="ts">
// 浏览器全屏切换按钮：把目标元素放入一个铺满视口的深色容器后全屏该容器，
// 目标元素在容器内限宽居中并可滚动。文案按当前语言内置，不依赖 i18n 词条。
const { locale } = useI18n()

const props = defineProps<{
  /** 要全屏的元素 id；缺省时全屏整个文档 */
  targetId?: string
  /** 全屏时内容的最大宽度（CSS 长度）；缺省时按屏幕分辨率分级：1K 1280px / 2K 1600px / 4K 1920px */
  maxWidth?: string
}>()

const isFullscreen = ref(false)

const label = computed(() => {
  const zh = !locale.value.startsWith('en')
  if (isFullscreen.value) return zh ? '退出全屏' : 'Exit Fullscreen'
  return zh ? '全屏' : 'Fullscreen'
})

// 记录全屏现场：容器、目标元素、目标元素原来的父节点与相邻节点，退出时原样还原。
interface FullscreenSession {
  shell: HTMLDivElement
  target: HTMLElement
  parent: HTMLElement | null
  next: Node | null
}
let session: FullscreenSession | null = null

// 按屏幕分辨率分级计算全屏内容宽度：1K 1280px / 2K 1600px / 4K 1920px，
// 小屏保持 768px。用 screen.width（物理屏幕）而非视口，分级稳定不受窗口大小影响。
function resolveFullscreenMaxWidth(): string {
  const w = window.screen.width
  if (w >= 3840) return '1920px'
  if (w >= 2560) return '1600px'
  if (w >= 1920) return '1280px'
  return '768px'
}

function toggle() {
  if (document.fullscreenElement) {
    document.exitFullscreen()
    return
  }

  const target = (
    props.targetId ? document.getElementById(props.targetId) : document.documentElement
  ) as HTMLElement | null
  if (!target) return

  // 无具体目标时直接全屏整个文档，无需包裹。
  if (!props.targetId || target === document.documentElement) {
    document.documentElement.requestFullscreen()
    return
  }

  // 创建铺满视口的深色容器，把目标元素移入其中。
  // 关键：全屏的是容器而非目标元素本身，因此目标元素宽度不受浏览器
  // 对 :fullscreen 元素施加的 UA 强约束，可用普通 CSS 可靠限宽居中。
  const shell = document.createElement('div')
  shell.className = 'urdoc-fs-shell'
  const parent = target.parentElement
  const next = target.nextSibling
  shell.appendChild(target)
  document.body.appendChild(shell)
  target.classList.add('urdoc-fullscreen-target')
  // 宽度用内联 !important 写到目标上，确保覆盖模板自身的 Tailwind max-w-4xl：
  // 显式传参优先，否则按屏幕分辨率分级。
  target.style.setProperty('max-width', props.maxWidth || resolveFullscreenMaxWidth(), 'important')

  session = { shell, target, parent, next }
  const request = shell.requestFullscreen()
  if (request) request.catch(() => restore())
}

// 退出全屏：把目标元素移回原位置，移除容器并清理内联样式。
function restore() {
  if (!session) return
  const current = session
  session = null

  current.target.classList.remove('urdoc-fullscreen-target')
  current.target.style.removeProperty('max-width')
  if (current.next && current.next.parentNode === current.parent) {
    current.parent?.insertBefore(current.target, current.next)
  } else {
    current.parent?.appendChild(current.target)
  }
  current.shell.remove()

  isFullscreen.value = false
  document.documentElement.classList.remove('urdoc-fs-active')
}

function syncState() {
  const el = document.fullscreenElement
  document.documentElement.classList.toggle('urdoc-fs-active', !!el)
  isFullscreen.value = !!el
  if (!el) restore()
}

onMounted(() => {
  document.addEventListener('fullscreenchange', syncState)
})

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', syncState)
  if (document.fullscreenElement) document.exitFullscreen()
  restore()
})
</script>

<style>
/* 全屏期间锁定页面滚动，避免背景页面晃动。 */
html.urdoc-fs-active {
  overflow: hidden;
  background: #0a0e13;
}

html.urdoc-fs-active body {
  overflow: hidden;
}

/* 真正被全屏的容器：铺满视口、深色背景、可纵向滚动、水平居中其内容。 */
.urdoc-fs-shell:fullscreen {
  width: 100vw;
  height: 100vh;
  background: #0a0e13;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  scrollbar-width: thin;
  scrollbar-color: rgba(148, 163, 184, 0.4) transparent;
}

/* 卡片（目标元素）在容器内居中并清除圆角/阴影。
   最大宽度由 JS 按分辨率用内联 !important 写入（见 toggle / resolveFullscreenMaxWidth），
   确保覆盖模板自身的 Tailwind max-w-4xl。 */
.urdoc-fs-shell:fullscreen > .urdoc-fullscreen-target {
  width: 100%;
  margin: 0 auto;
  border-radius: 0 !important;
  box-shadow: none !important;
}

/* 全屏时目标内部的绝对定位装饰层（光晕、颗粒）改为固定，随视口而非内容滚动。 */
.urdoc-fs-shell:fullscreen .ns-glow,
.urdoc-fs-shell:fullscreen .ns-grain {
  position: fixed;
}

/* 全屏内容宽度由 JS 按屏幕分辨率分级后内联写入目标元素
   （见 resolveFullscreenMaxWidth：1K 1280px / 2K 1600px / 4K 1920px，小屏 768px）。 */
</style>
