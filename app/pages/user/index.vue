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
        <div class="mx-auto w-full max-w-5xl">
          <!-- 未登录：编辑式两栏，身份说明 + 登录卡 -->
          <div v-if="!loggedIn" class="animate-rise grid gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
            <!-- 左栏：产品身份与登录方式 -->
            <section aria-labelledby="user-title" class="flex flex-col">
              <p class="mono text-xs text-muted">{{ t('user.eyebrow') }}</p>
              <h1
                id="user-title"
                class="text-highlighted mt-4 text-3xl leading-[1.2] font-semibold tracking-tight text-balance sm:text-4xl"
              >
                {{ t('user.heroTitle') }}
              </h1>
              <p class="text-muted mt-3 max-w-md text-sm leading-[1.7] sm:text-base">
                {{ t('user.heroDescription') }}
              </p>

              <!-- 登录方式：细线分隔的清单 -->
              <dl class="mt-10 divide-y divide-default border-y border-default">
                <div v-for="role in roleNotes" :key="role.value" class="py-4">
                  <dt class="text-highlighted flex items-center gap-2 text-sm font-medium">
                    <Icon :name="role.icon" class="text-muted size-4" />
                    {{ role.label }}
                  </dt>
                  <dd class="text-muted mt-1.5 pl-6 text-xs leading-relaxed">{{ role.description }}</dd>
                </div>
              </dl>

              <div class="text-muted mt-6 flex items-start gap-2 text-xs leading-relaxed">
                <Icon name="i-lucide-shield-check" class="mt-0.5 size-4 shrink-0" />
                <span>{{ t('user.loginSecurityHint') }}</span>
              </div>
            </section>

            <!-- 右栏：登录卡，病例单式头部 -->
            <UCard :ui="{ body: 'p-6 sm:p-8' }">
              <div class="flex items-baseline justify-between gap-4 border-b border-default pb-4">
                <h2 class="mono text-sm font-medium text-primary">SIGN IN / 01</h2>
                <p class="mono text-xs text-muted">URDOC · CSTAR</p>
              </div>

              <div class="pt-6">
                <UTabs v-model="activeLoginTab" :items="loginTabs" :content="true" class="w-full">
                  <template #content="{ item }">
                    <div class="pt-5">
                      <p class="text-muted mb-6 text-sm leading-relaxed">
                        <span class="text-highlighted font-medium">{{ t(loginHint.titleKey) }}</span>
                        {{ loginHint.description }}
                      </p>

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
                            autocomplete="off"
                            class="mono w-full"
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
                          class="mt-1"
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
                          class="mt-1"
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
                          class="mt-1"
                        />
                      </UForm>
                    </div>
                  </template>
                </UTabs>
              </div>

              <div class="mono text-muted mt-6 flex items-center justify-between border-t border-default pt-4 text-xs">
                <span>C → S → T → A → R</span>
                <span>{{ t('user.cardMetaRight') }}</span>
              </div>
            </UCard>
          </div>

          <!-- 已登录：账户单 -->
          <div v-else class="animate-rise mx-auto max-w-2xl">
            <UCard :ui="{ body: 'p-6 sm:p-8' }">
              <div class="flex items-baseline justify-between gap-4 border-b border-default pb-4">
                <h2 class="mono text-sm font-medium text-primary">ACCOUNT / 01</h2>
                <p class="mono text-xs text-muted">URDOC · CSTAR</p>
              </div>

              <div class="flex items-center gap-4 pt-6">
                <div
                  class="border-primary/15 bg-primary/5 flex size-14 shrink-0 items-center justify-center rounded-full border"
                >
                  <Icon name="i-lucide-user" class="text-primary size-7" />
                </div>
                <div class="min-w-0">
                  <div class="text-highlighted flex flex-wrap items-center gap-2 text-lg font-semibold">
                    {{ displayUserName() }}
                    <UBadge :color="roleBadgeColor(currentUser?.role)" variant="subtle" size="sm">
                      {{ roleLabel(currentUser?.role) }}
                    </UBadge>
                  </div>
                  <p v-if="currentUser?.role === 'student'" class="mono text-muted mt-1 text-xs tabular-nums">
                    {{ t('user.studentNumber') }} {{ currentUser?.studentNumber }}
                  </p>
                </div>
              </div>

              <div class="mt-6 flex flex-col gap-4 border-t border-default pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span class="text-highlighted inline-flex items-center gap-2 text-sm font-medium">
                    <span class="bg-success size-2 rounded-full"></span>
                    {{ t('user.online') }}
                  </span>
                  <p class="text-muted mt-1 text-xs">{{ t('user.logoutHint') }}</p>
                </div>
                <UButton
                  :label="t('user.logout')"
                  color="error"
                  variant="outline"
                  size="lg"
                  icon="i-lucide-log-out"
                  class="shrink-0"
                  @click="showLogoutConfirm = true"
                />
              </div>

              <div class="mono text-muted mt-6 flex items-center justify-between border-t border-default pt-4 text-xs">
                <span>C → S → T → A → R</span>
                <span>{{ t('user.cardMetaRight') }}</span>
              </div>
            </UCard>
          </div>
        </div>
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

// 模板统一用 currentUser 访问，避免 session.value 可空告警
const currentUser = computed(() => session.value?.user ?? null)

type LoginTab = 'student' | 'teacher' | 'admin'

// tab 用短角色名，避免 400px 卡宽下标签被截断；完整说明由左栏清单与下方提示承载
const loginTabs = computed(() => [
  { label: t('user.student'), value: 'student', icon: 'i-lucide-graduation-cap' },
  { label: t('user.teacher'), value: 'teacher', icon: 'i-lucide-briefcase' },
  { label: t('user.admin'), value: 'admin', icon: 'i-lucide-shield-check' },
])

const activeLoginTab = ref<LoginTab>('student')

// 登录方式清单：与首页 CSTAR 编号一致的单色线图标
const roleNotes = computed(() => [
  {
    label: t('user.studentLogin'),
    value: 'student',
    icon: 'i-lucide-graduation-cap',
    description: t('user.studentLoginDesc'),
  },
  {
    label: t('user.teacherLogin'),
    value: 'teacher',
    icon: 'i-lucide-briefcase',
    description: t('user.teacherLoginDesc'),
  },
  {
    label: t('user.adminLogin'),
    value: 'admin',
    icon: 'i-lucide-shield-check',
    description: t('user.adminLoginDesc'),
  },
])

const loginHint = computed(() => {
  switch (activeLoginTab.value) {
    case 'student':
      return { titleKey: 'user.studentLogin', description: t('user.studentLoginDesc') }
    case 'admin':
      return { titleKey: 'user.adminLogin', description: t('user.adminLoginDesc') }
    default:
      return { titleKey: 'user.teacherLogin', description: t('user.teacherLoginDesc') }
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
.mono {
  font-family: ui-monospace, 'SFMono-Regular', 'Cascadia Mono', 'Noto Sans SC', monospace;
  font-variant-numeric: tabular-nums;
}

@keyframes user-rise {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-rise {
  animation: user-rise 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .animate-rise {
    animation: none;
  }
}
</style>