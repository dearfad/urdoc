<template>
  <div class="flex items-center">
    <UTooltip :text="t('header.theme')">
      <UColorModeButton />
    </UTooltip>
    <UTooltip :text="t('header.docs')">
      <UButton
        :to="localePath('/docs')"
        icon="i-lucide-file-text"
        :aria-label="t('header.docs')"
        color="neutral"
        variant="ghost"
      />
    </UTooltip>
    <UTooltip text="GitHub">
      <UButton
        to="https://github.com/dearfad/urdoc"
        target="_blank"
        icon="i-simple-icons-github"
        aria-label="GitHub"
        color="neutral"
        variant="ghost"
      />
    </UTooltip>
    <AppLocaleSwitch size="md" />
    <UDropdownMenu v-if="loggedIn" :items="userMenuItems" :ui="{ item: 'items-center' }">
      <UButton
        :label="userName"
        :aria-label="userName"
        icon="i-mdi-account"
        trailing-icon="i-lucide-chevron-down"
        color="neutral"
        variant="ghost"
        size="md"
        class="min-h-11 sm:min-h-0"
        :ui="{ label: 'font-medium text-base', leadingIcon: userLeadingIconClass }"
      />
    </UDropdownMenu>
    <UTooltip v-else :text="t('user.login')">
      <UButton
        :to="localePath('/user')"
        icon="i-mdi-login"
        :label="t('user.login')"
        :aria-label="t('user.login')"
        color="neutral"
        variant="ghost"
        class="min-h-11 sm:min-h-0"
        :ui="{ label: 'font-medium text-base', leadingIcon: 'size-6 text-primary' }"
      />
    </UTooltip>
  </div>
</template>

<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

const { t } = useI18n()
const localePath = useLocalePath()
const toast = useToast()
const { session, loggedIn, clear } = useUserSession()

const userName = computed(() => {
  const user = session.value?.user
  // 学生保留原始姓名；教师 / 管理员用随语言切换的角色名，会话里写入的中文名不再直接展示
  if (user?.role === 'student') return user.name
  if (user?.role === 'admin') return t('user.admin')
  return t('user.teacher')
})

// 角色以图标色区分：学生蓝、教师绿、管理员橙，与管理菜单的 warning 语义一致
const userLeadingIconClass = computed(() => {
  switch (session.value?.user?.role) {
    case 'student':
      return 'size-6 text-primary'
    case 'admin':
      return 'size-6 text-warning'
    default:
      return 'size-6 text-secondary'
  }
})

// 设置与管理同属账户/系统级入口，收进用户头像菜单；设置对教师/管理员可见，管理仅管理员可见
const canManage = computed(() => canAccessAdmin(session.value?.user?.role))
const canConfigure = computed(() => canAccessSettings(session.value?.user?.role))

const userMenuItems = computed<DropdownMenuItem[][]>(() => {
  const groups: DropdownMenuItem[][] = []
  const accountItems: DropdownMenuItem[] = []

  if (canConfigure.value) {
    accountItems.push({
      label: t('sidebar.settings'),
      icon: 'i-lucide-settings',
      to: localePath('/settings'),
      class: 'min-h-11',
    })
  }

  if (canManage.value) {
    accountItems.push({
      label: t('sidebar.admin'),
      icon: 'i-lucide-shield-check',
      to: localePath('/admin'),
      color: 'warning',
      class: 'min-h-11',
    })
  }

  if (accountItems.length) groups.push(accountItems)
  groups.push([
    {
      label: t('user.logout'),
      icon: 'i-lucide-log-out',
      onSelect: handleLogout,
      class: 'min-h-11',
    },
  ])

  return groups
})

async function handleLogout() {
  try {
    await clear()
  } catch {
    toast.add({
      title: t('user.logoutFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}
</script>
