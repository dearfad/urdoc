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
      <div class="p-4 sm:p-6 lg:p-8">
        <!-- 欢迎横幅 -->
        <section
          class="animate-rise relative overflow-hidden rounded-2xl border border-muted bg-elevated/40 px-5 py-7 sm:px-8 sm:py-9"
          style="animation-delay: 0.02s"
        >
          <div class="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/15 blur-3xl"></div>
          <div class="pointer-events-none absolute -bottom-28 left-1/4 size-56 rounded-full bg-secondary/10 blur-3xl"></div>

          <div class="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex items-center gap-4 sm:gap-5">
              <div class="relative shrink-0">
                <div
                  class="from-primary to-primary/70 flex size-16 items-center justify-center rounded-2xl bg-linear-to-br shadow-lg shadow-primary/20 sm:size-20"
                >
                  <Icon name="i-lucide-user" class="size-8 text-white sm:size-10" />
                </div>
                <span
                  v-if="loggedIn"
                  class="border-default bg-success absolute -bottom-1 -right-1 size-4 rounded-full border-[3px]"
                ></span>
              </div>
              <div class="min-w-0">
                <p class="text-primary mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
                  <Icon name="i-lucide-shield-check" class="size-3.5" />
                  {{ t('user.heroEyebrow') }}
                </p>
                <h1 class="text-highlighted text-2xl font-bold tracking-tight sm:text-3xl">
                  {{ loggedIn ? displayUserName() : t('user.heroTitle') }}
                </h1>
                <p class="text-muted mt-2 max-w-xl text-sm leading-relaxed sm:text-base">
                  {{ loggedIn ? t('user.loggedIn') : t('user.heroDescription') }}
                </p>
              </div>
            </div>

            <UBadge
              v-if="loggedIn"
              :label="t('user.sessionActive')"
              color="success"
              variant="subtle"
              icon="i-lucide-circle-check"
              size="lg"
              class="w-fit shrink-0"
            />
          </div>
        </section>

        <!-- 账户 / 登录卡片 -->
        <section class="animate-rise mt-6" style="animation-delay: 0.08s">
          <UCard :ui="{ header: 'p-0 sm:p-0', body: 'p-5 sm:p-7' }">
            <template #header>
              <div class="bg-elevated flex items-center gap-3 border-b border-muted px-5 py-4 sm:px-7">
                <div class="bg-primary/10 flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Icon name="i-lucide-shield" class="text-primary size-5" />
                </div>
                <div class="min-w-0">
                  <h2 class="text-highlighted font-semibold leading-tight">
                    {{ t('user.accountManagement') }}
                  </h2>
                  <p class="text-muted text-xs">
                    {{ loggedIn ? t('user.accountOverviewDescription') : t('user.authCardDescription') }}
                  </p>
                </div>
              </div>
            </template>

            <!-- 已登录状态 -->
            <div v-if="loggedIn" class="space-y-6">
              <div class="bg-elevated/50 rounded-xl border border-muted p-4 sm:p-5">
                <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div class="flex items-center gap-4">
                    <div
                      class="from-primary/15 to-secondary/15 flex size-14 shrink-0 items-center justify-center rounded-full bg-linear-to-br ring-1 ring-primary/20"
                    >
                      <Icon name="i-lucide-user" class="text-primary size-7" />
                    </div>
                    <div class="min-w-0">
                      <div class="text-highlighted flex flex-wrap items-center gap-2 text-lg font-semibold">
                        {{ displayUserName() }}
                        <UBadge :color="roleBadgeColor(session.user?.role)" variant="subtle" size="sm">
                          {{ roleLabel(session.user?.role) }}
                        </UBadge>
                      </div>
                      <div class="text-muted mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                        <span v-if="session.user?.role === 'student'" class="inline-flex items-center gap-1.5">
                          <Icon name="i-lucide-hash" class="size-3.5" />
                          {{ t('user.studentNumber') }}：{{ session.user?.studentNumber }}
                        </span>
                        <span class="text-success inline-flex items-center gap-1.5">
                          <Icon name="i-lucide-circle-check" class="size-3.5" />
                          {{ t('user.online') }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="border-t border-muted pt-5">
                <UButton
                  :label="t('user.logout')"
                  color="error"
                  variant="outline"
                  size="lg"
                  icon="i-lucide-log-out"
                  @click="showLogoutConfirm = true"
                />
                <p class="text-muted mt-3 text-xs">{{ t('user.logoutHint') }}</p>
              </div>
            </div>

            <!-- 未登录状态 - 身份切换登录 -->
            <div v-else class="mx-auto max-w-xl">
              <UTabs v-model="activeLoginTab" :items="loginTabs" :content="true" class="w-full">
                <template #content="{ item }">
                  <div class="pt-6">
                    <UAlert
                      :description="loginHint.description"
                      :icon="loginHint.icon"
                      :color="loginHint.color"
                      variant="soft"
                      class="mb-6"
                    />

                    <!-- 学生登录：姓名 + 学号，免密 -->
                    <UForm
                      v-if="item.value === 'student'"
                      :state="student"
                      class="space-y-5"
                      @submit="handleLogin('student')"
                    >
                      <UFormField name="name" :label="t('user.name')" required>
                        <UInput
                          v-model="student.name"
                          :placeholder="t('user.namePlaceholder')"
                          size="lg"
                          icon="i-lucide-user"
                          autocomplete="name"
                          class="w-full"
                          :disabled="loading"
                        />
                      </UFormField>

                      <UFormField name="studentNumber" :label="t('user.studentNumber')" required>
                        <UInput
                          v-model="student.studentNumber"
                          :placeholder="t('user.studentNumberPlaceholder')"
                          size="lg"
                          icon="i-lucide-hash"
                          class="w-full"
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
                    <UForm
                      v-else-if="item.value === 'teacher'"
                      :state="teacher"
                      class="space-y-5"
                      @submit="handleLogin('teacher')"
                    >
                      <UFormField name="password" :label="t('user.password')" required>
                        <UInput
                          v-model="teacher.password"
                          type="password"
                          :placeholder="t('user.passwordPlaceholder')"
                          size="lg"
                          icon="i-lucide-lock"
                          autocomplete="current-password"
                          class="w-full"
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

                    <!-- 管理员登录：仅密码，密码由 NUXT_ADMIN_PASSWORD 配置 -->
                    <UForm v-else :state="admin" class="space-y-5" @submit="handleLogin('admin')">
                      <UFormField name="password" :label="t('user.password')" required>
                        <UInput
                          v-model="admin.password"
                          type="password"
                          :placeholder="t('user.passwordPlaceholder')"
                          size="lg"
                          icon="i-lucide-lock-keyhole"
                          autocomplete="current-password"
                          class="w-full"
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
                  </div>
                </template>
              </UTabs>

              <div
                class="text-muted mt-6 flex items-center justify-center gap-2 border-t border-muted pt-5 text-center text-xs"
              >
                <Icon name="i-lucide-shield-check" class="text-success size-4 shrink-0" />
                <span>{{ t('user.loginSecurityHint') }}</span>
              </div>
            </div>
          </UCard>
        </section>
      </div>
    </template>
  </UDashboardPanel>

  <!-- 退出登录确认对话框 -->
  <UModal v-model:open="showLogoutConfirm">
    <template #header>
      <div class="flex items-center gap-3">
        <div class="bg-warning/10 flex size-9 items-center justify-center rounded-lg">
          <Icon name="i-lucide-alert-triangle" class="text-warning size-5" />
        </div>
        <span class="text-highlighted font-semibold">{{ t('user.confirmLogout') }}</span>
      </div>
    </template>
    <template #body>
      <p class="text-muted text-sm leading-relaxed">{{ t('user.logoutConfirmText') }}</p>
    </template>
    <template #footer>
      <div class="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <UButton
          :label="t('common.cancel')"
          variant="ghost"
          color="neutral"
          size="lg"
          @click="showLogoutConfirm = false"
        />
        <UButton :label="t('user.logout')" color="error" size="lg" icon="i-lucide-log-out" @click="handleLogout" />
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

type LoginTab = 'student' | 'teacher' | 'admin'

const loginTabs = computed(() => [
  { label: t('user.studentLogin'), value: 'student', icon: 'i-lucide-graduation-cap' },
  { label: t('user.teacherLogin'), value: 'teacher', icon: 'i-lucide-briefcase' },
  { label: t('user.adminLogin'), value: 'admin', icon: 'i-lucide-shield-check' },
])

const activeLoginTab = ref<LoginTab>('student')

const loginHint = computed(() => {
  switch (activeLoginTab.value) {
    case 'student':
      return {
        icon: 'i-lucide-info',
        color: 'primary' as const,
        description: t('user.studentLoginDesc'),
      }
    case 'admin':
      return {
        icon: 'i-lucide-shield-check',
        color: 'warning' as const,
        description: t('user.adminLoginDesc'),
      }
    default:
      return {
        icon: 'i-lucide-key-round',
        color: 'secondary' as const,
        description: t('user.teacherLoginDesc'),
      }
  }
})

function roleLabel(role?: LoginTab) {
  if (role === 'student') return t('user.student')
  if (role === 'admin') return t('user.admin')
  return t('user.teacher')
}

// 学生显示原始姓名；教师 / 管理员显示随语言切换的角色名，避免写死会话中的中文名
function displayUserName() {
  const user = session.value?.user
  if (!user) return ''
  if (user.role === 'student') return user.name
  return roleLabel(user.role)
}

function roleBadgeColor(role?: LoginTab) {
  if (role === 'student') return 'secondary'
  if (role === 'admin') return 'warning'
  return 'primary'
}

const student = reactive({ name: '', studentNumber: '' })
const teacher = reactive({ password: '' })
const admin = reactive({ password: '' })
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

async function handleLogin(role: LoginTab) {
  loading.value = true
  error.value = ''

  const body =
    role === 'student'
      ? { role, name: student.name, studentNumber: student.studentNumber }
      : { role, password: role === 'admin' ? admin.password : teacher.password }

  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body,
    })
    await fetchSession()

    if (role === 'student') {
      student.name = ''
      student.studentNumber = ''
    } else if (role === 'admin') {
      admin.password = ''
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

<style scoped>
@keyframes user-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-rise {
  animation: user-rise 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .animate-rise {
    animation: none;
  }
}
</style>
