<template>
  <div>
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
    <UDropdownMenu v-if="loggedIn" :items="userMenuItems">
      <UButton
        :label="userName"
        :aria-label="userName"
        icon="i-lucide-user"
        trailing-icon="i-lucide-chevron-down"
        color="neutral"
        variant="ghost"
        size="md"
      />
    </UDropdownMenu>
    <UTooltip v-else :text="t('user.login')">
      <UButton
        :to="localePath('/user')"
        icon="i-lucide-log-in"
        :aria-label="t('user.login')"
        color="neutral"
        variant="ghost"
      />
    </UTooltip>
  </div>
</template>

<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()
const toast = useToast()
const { session, loggedIn, clear } = useUserSession()

const userName = computed(() => {
  const user = session.value?.user
  if (user?.name) return user.name
  return user?.role === 'student' ? t('user.student') : t('user.teacher')
})

const userMenuItems = computed(() => [
  [
    {
      label: t('user.logout'),
      icon: 'i-lucide-log-out',
      onSelect: handleLogout,
    },
  ],
])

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
