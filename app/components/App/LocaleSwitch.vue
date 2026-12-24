<template>
  <UDropdownMenu :items="items">
    <UButton
      :aria-label="t('locale.switch')"
      :class="['cursor-pointer', buttonClass]"
      :size="size ?? 'lg'"
      icon="i-lucide-languages"
      color="neutral"
      variant="ghost"
    />
  </UDropdownMenu>

  <UModal
    v-model:open="confirmOpen"
    :title="t('locale.switchConfirmTitle')"
    :description="t('locale.switchConfirmDescription')"
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer="{ close }">
      <UButton :label="t('common.cancel')" color="neutral" variant="ghost" @click="close" />
      <UButton :label="t('locale.switchConfirm')" color="error" variant="solid" @click="handleConfirmSwitch(close)" />
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

defineProps<{
  buttonClass?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
}>()

const DEFAULT_LOCALE = 'zh'
/** 与 nuxt.config.ts 中 detectBrowserLanguage.cookieKey 保持一致 */
const LOCALE_COOKIE_KEY = 'i18n_redirected'

const { locale, locales, t } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const route = useRoute()
const record = useRecordStore()

const confirmOpen = ref(false)
const pendingLocale = ref<string | null>(null)

const items = computed<DropdownMenuItem[][]>(() => [
  [
    { label: t('locale.label'), type: 'label' },
    ...(locales.value as { code: string }[]).map((item) => ({
      label: t(`locale.${item.code}`),
      icon: item.code === locale.value ? 'i-lucide-check' : undefined,
      onSelect: () => switchTo(item.code),
    })),
  ],
])

function switchTo(code: string) {
  if (code === locale.value) {
    // alwaysRedirect 以 cookie 值为准，选中当前语言时顺便校正 cookie
    document.cookie = `${LOCALE_COOKIE_KEY}=${code}; Path=/; Max-Age=31536000; SameSite=Lax`
    return
  }
  // 取消时不改 cookie、不清记录，仅暂存目标语言等待确认
  pendingLocale.value = code
  confirmOpen.value = true
}

async function handleConfirmSwitch(close: () => void) {
  const code = pendingLocale.value
  if (!code) return
  close()
  // 语言决定记录语言，切换时连同自定义要点与病历教科书设定一起清空，避免中英内容混杂
  record.reset({ clearInputs: true })
  // 等待 Pinia unstorage 订阅把清空后的状态写入本地存储，再整页导航
  await nextTick()
  // alwaysRedirect 以 cookie 值为准，整页跳转前同步落盘，避免下次访问被旧值改写
  document.cookie = `${LOCALE_COOKIE_KEY}=${code}; Path=/; Max-Age=31536000; SameSite=Lax`

  const candidate = switchLocalePath(code)
  const keepsWrongPrefix = code === DEFAULT_LOCALE && /^\/[a-z]{2}(?=[/?#]|$)/.test(candidate)
  const target = candidate && !keepsWrongPrefix ? candidate : fallbackLocalePath(code)
  await navigateTo(target, { external: true })
}

/** switchLocalePath 在个别路由下可能返回空，按 prefix_except_default 规则构造目标路径 */
function fallbackLocalePath(code: string) {
  const base = route.fullPath.replace(/^\/[a-z]{2}(?=[/?#]|$)/, '') || '/'
  return code === DEFAULT_LOCALE ? base : `/${code}${base === '/' ? '' : base}`
}
</script>
