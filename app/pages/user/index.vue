<template>
  <UDashboardPanel id="pages-user">
    <template #header>
      <UDashboardNavbar :title="t('user.title')">
        <template #leading>
          <UTooltip :text="t('common.sidebar')">
            <UDashboardSidebarCollapse />
          </UTooltip>
        </template>
        <template #right>
          <AppHeader />
        </template>
      </UDashboardNavbar>
      <UDashboardToolbar>
        <UBreadcrumb :items="items" />
      </UDashboardToolbar>
    </template>
    <template #body>
      <div class="divide-border-muted divide-y">
        <!-- Hero 区域 - 用户信息概览 -->
        <div class="px-6 py-8 lg:px-8">
          <div class="flex items-center gap-4">
            <div
              class="from-primary to-primary/70 flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-lg"
            >
              <Icon name="i-lucide-user" class="size-8 text-white" />
            </div>
            <div>
              <h1 class="text-highlighted text-2xl font-bold">
                {{ loggedIn ? session.user?.name || t('user.teacher') : t('user.welcome') }}
              </h1>
              <p class="text-muted mt-1">
                {{ loggedIn ? t('user.loggedIn') : t('user.loginHint') }}
              </p>
            </div>
          </div>
        </div>

        <!-- 功能区域 -->
        <div class="px-6 py-8 lg:px-8">
          <UCard>
            <template #header>
              <div class="bg-elevated flex items-center gap-3 py-2">
                <Icon name="i-lucide-shield" class="text-primary size-5" />
                <span class="text-highlighted font-semibold">{{ t('user.accountManagement') }}</span>
              </div>
            </template>
            <div class="space-y-6">
              <!-- 已登录状态 -->
              <div v-if="loggedIn" class="space-y-6">
                <div class="bg-elevated/50 flex items-center gap-4 rounded-xl p-4">
                  <div class="bg-primary/10 flex size-12 shrink-0 items-center justify-center rounded-full">
                    <Icon name="i-lucide-user" class="text-primary size-6" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="text-highlighted text-lg font-semibold">
                      {{ session.user?.name || t('user.teacher') }}
                    </div>
                    <div class="text-muted mt-1 flex flex-wrap items-center gap-2 text-sm">
                      <UBadge :color="session.user?.role === 'teacher' ? 'primary' : 'secondary'" variant="subtle">
                        {{ session.user?.role === 'student' ? t('user.student') : t('user.teacher') }}
                      </UBadge>
                      <span v-if="session.user?.role === 'student'">
                        {{ t('user.studentNumber') }}：{{ session.user?.studentNumber }}
                      </span>
                    </div>
                  </div>
                  <div
                    class="bg-success/10 text-success flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                  >
                    <Icon name="i-lucide-check-circle" class="size-3.5" />
                    <span>{{ t('user.online') }}</span>
                  </div>
                </div>

                <div class="flex flex-col gap-3 sm:flex-row">
                  <UButton
                    :label="t('user.logout')"
                    color="error"
                    variant="outline"
                    size="lg"
                    icon="i-lucide-log-out"
                    class="sm:w-auto"
                    @click="showLogoutConfirm = true"
                  />
                </div>
              </div>

              <!-- 未登录状态 - 身份切换登录 -->
              <div v-else>
                <UTabs :items="loginTabs" :content="true" class="w-full">
                  <template #content="{ item }">
                    <!-- 学生登录：姓名 + 学号，免密 -->
                    <UForm
                      v-if="item.value === 'student'"
                      :state="student"
                      class="mt-5 space-y-5"
                      @submit.prevent="handleLogin('student')"
                    >
                      <UFormField name="name" :label="t('user.name')">
                        <UInput
                          v-model="student.name"
                          :placeholder="t('user.namePlaceholder')"
                          size="lg"
                          icon="i-lucide-user"
                          :disabled="loading"
                        />
                      </UFormField>

                      <UFormField name="studentNumber" :label="t('user.studentNumber')">
                        <UInput
                          v-model="student.studentNumber"
                          :placeholder="t('user.studentNumberPlaceholder')"
                          size="lg"
                          icon="i-lucide-hash"
                          :disabled="loading"
                        />
                      </UFormField>

                      <UAlert
                        v-if="error"
                        :description="error"
                        color="error"
                        variant="subtle"
                        icon="i-lucide-alert-circle"
                      />

                      <UButton
                        type="submit"
                        :label="t('user.login')"
                        :loading="loading"
                        block
                        size="lg"
                        icon="i-lucide-log-in"
                      />
                    </UForm>

                    <!-- 教师登录：仅密码，密码由服务端环境变量配置 -->
                    <UForm v-else :state="teacher" class="mt-5 space-y-5" @submit.prevent="handleLogin('teacher')">
                      <UFormField name="password" :label="t('user.password')">
                        <UInput
                          v-model="teacher.password"
                          type="password"
                          :placeholder="t('user.passwordPlaceholder')"
                          size="lg"
                          icon="i-lucide-lock"
                          :disabled="loading"
                        />
                      </UFormField>

                      <UAlert
                        v-if="error"
                        :description="error"
                        color="error"
                        variant="subtle"
                        icon="i-lucide-alert-circle"
                      />

                      <UButton
                        type="submit"
                        :label="t('user.login')"
                        :loading="loading"
                        block
                        size="lg"
                        icon="i-lucide-log-in"
                      />
                    </UForm>
                  </template>
                </UTabs>
              </div>
            </div>
          </UCard>
        </div>
      </div>
    </template>
  </UDashboardPanel>

  <!-- 退出登录确认对话框 -->
  <UModal v-model:open="showLogoutConfirm">
    <template #header>
      <div class="flex items-center gap-3">
        <Icon name="i-lucide-alert-triangle" class="text-warning size-5" />
        <span class="text-highlighted font-semibold">{{ t('user.confirmLogout') }}</span>
      </div>
    </template>
    <template #body>
      <p class="text-muted">{{ t('user.logoutConfirmText') }}</p>
    </template>
    <template #footer>
      <div class="flex justify-end gap-3">
        <UButton :label="t('common.cancel')" variant="ghost" color="neutral" @click="showLogoutConfirm = false" />
        <UButton :label="t('user.logout')" color="error" icon="i-lucide-log-out" @click="handleLogout" />
      </div>
    </template>
  </UModal>
</template>

<script lang="ts" setup>
import type { BreadcrumbItem } from '@nuxt/ui'

definePageMeta({
  title: '用户',
})

const { t } = useI18n()
const localePath = useLocalePath()

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('user.title'), icon: 'i-lucide-user', to: localePath('/user') },
])

const { fetch: fetchSession, clear, session, loggedIn } = useUserSession()
const toast = useToast()

const loginTabs = computed(() => [
  { label: t('user.studentLogin'), value: 'student', icon: 'i-lucide-graduation-cap' },
  { label: t('user.teacherLogin'), value: 'teacher', icon: 'i-lucide-briefcase' },
])

const student = reactive({ name: '', studentNumber: '' })
const teacher = reactive({ password: '' })
const error = ref('')
const loading = ref(false)
const showLogoutConfirm = ref(false)

async function handleLogout() {
  showLogoutConfirm.value = false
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

async function handleLogin(role: 'student' | 'teacher') {
  loading.value = true
  error.value = ''

  const body =
    role === 'student'
      ? { role, name: student.name, studentNumber: student.studentNumber }
      : { role, password: teacher.password }

  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body,
    })
    await fetchSession()

    if (role === 'student') {
      student.name = ''
      student.studentNumber = ''
    } else {
      teacher.password = ''
    }
  } catch (e: any) {
    error.value = e.data?.message || e.data?.statusMessage || e.statusMessage || t('user.loginFailed')
  } finally {
    loading.value = false
  }
}
</script>
