<template>
  <UDashboardPanel id="pages-admin-student-edit">
    <template #header>
      <UDashboardNavbar :title="formTitle">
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
      <div class="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <ClientOnly>
          <template #fallback>
            <div class="flex min-h-60 items-center justify-center">
              <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-6 animate-spin" />
            </div>
          </template>

          <UAlert
            v-if="invalidId"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.students.notFound')"
            class="mb-6"
          >
            <template #actions>
              <UButton :label="t('admin.students.backToList')" color="error" variant="outline" size="sm" @click="goBack" />
            </template>
          </UAlert>

          <UAlert
            v-else-if="error"
            color="error"
            variant="soft"
            icon="i-lucide-alert-circle"
            :title="t('admin.students.loadFailed')"
            :description="error?.message"
            class="mb-6"
          >
            <template #actions>
              <UButton :label="t('admin.students.backToList')" color="error" variant="outline" size="sm" @click="goBack" />
            </template>
          </UAlert>

          <div v-else-if="pending" class="flex min-h-60 items-center justify-center">
            <Icon name="i-lucide-loader-circle" class="text-muted mx-auto size-6 animate-spin" />
          </div>

          <template v-else>
            <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <h1 class="text-highlighted text-xl font-bold sm:text-2xl">{{ formTitle }}</h1>
                <p class="text-muted mt-1 text-sm">{{ formDescription }}</p>
              </div>
              <UButton
                :label="t('admin.students.backToList')"
                icon="i-lucide-arrow-left"
                color="neutral"
                variant="subtle"
                size="lg"
                class="min-h-11 shrink-0"
                @click="goBack"
              />
            </div>

            <UCard :ui="{ body: 'p-4 sm:p-6' }">
              <UForm
                id="student-edit-form"
                :schema="studentFormSchema"
                :state="formState"
                class="space-y-6"
                @submit="onSubmit"
              >
                <section>
                  <h2 class="text-highlighted mb-4 text-base font-semibold">
                    {{ t('admin.students.basicSection') }}
                  </h2>
                  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <UFormField name="name" :label="t('admin.students.name')" required>
                      <UInput
                        v-model="formState.name"
                        :placeholder="t('admin.students.namePlaceholder')"
                        icon="i-lucide-user"
                        size="lg"
                        autocomplete="name"
                        class="w-full"
                        :disabled="saving"
                      />
                    </UFormField>
                    <UFormField name="studentNumber" :label="t('admin.students.studentNumber')" required>
                      <UInput
                        v-model="formState.studentNumber"
                        :placeholder="t('admin.students.studentNumberPlaceholder')"
                        icon="i-lucide-hash"
                        size="lg"
                        class="w-full"
                        :disabled="saving"
                      />
                    </UFormField>
                  </div>
                </section>

                <section>
                  <div class="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h2 class="text-highlighted text-base font-semibold">{{ t('admin.students.dataSection') }}</h2>
                    <UButton
                      :label="t('admin.students.formatJson')"
                      icon="i-lucide-braces"
                      color="neutral"
                      variant="ghost"
                      size="sm"
                      @click="formatJson"
                    />
                  </div>
                  <UFormField name="dataText" :description="t('admin.students.dataHint')">
                    <JsonEditorVue
                      v-model="formState.dataText"
                      mode="text"
                      class="min-h-80 w-full"
                      :read-only="saving"
                    />
                  </UFormField>
                </section>

                <div class="border-default flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                  <UButton
                    :label="t('common.cancel')"
                    color="neutral"
                    variant="ghost"
                    size="lg"
                    class="min-h-11"
                    :disabled="saving"
                    @click="goBack"
                  />
                  <UButton
                    type="submit"
                    form="student-edit-form"
                    :label="t('admin.students.save')"
                    color="primary"
                    size="lg"
                    class="min-h-11"
                    :loading="saving"
                  />
                </div>
              </UForm>
            </UCard>
          </template>
        </ClientOnly>
      </div>
    </template>
  </UDashboardPanel>
</template>

<script lang="ts" setup>
import type { BreadcrumbItem, FormSubmitEvent } from '@nuxt/ui'
import { studentFormSchema, type AdminStudent, type StudentFormInput } from '~/types/admin'
import { getAdminErrorMessage, useUnsavedChangesGuard } from '~/composables/useAdminEditor'

definePageMeta({
  title: '编辑学生',
  middleware: 'admin',
})

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const toast = useToast()

const id = computed(() => String(route.params.id ?? ''))
const isCreate = computed(() => id.value === 'new')
const invalidId = computed(() => !isCreate.value && !/^\d+$/.test(id.value))
const listPath = computed(() => localePath('/admin/students'))

const formTitle = computed(() =>
  isCreate.value ? t('admin.students.createTitle') : t('admin.students.editTitle'),
)
const formDescription = computed(() =>
  isCreate.value ? t('admin.students.createDescription') : t('admin.students.editDescription'),
)

const items = computed<BreadcrumbItem[]>(() => [
  { label: t('sidebar.overview'), icon: 'i-lucide-house', to: localePath('/dashboard') },
  { label: t('admin.title'), icon: 'i-lucide-shield-check', to: localePath('/admin') },
  { label: t('admin.students.title'), icon: 'i-lucide-users', to: listPath.value },
  { label: formTitle.value, icon: isCreate.value ? 'i-lucide-user-plus' : 'i-lucide-pencil' },
])

const saving = ref(false)
const formState = reactive<Partial<StudentFormInput>>({ name: '', studentNumber: '', dataText: '{}' })

const { data, error, pending } = useFetch<{ student: AdminStudent }>(() => `/api/admin/students/${id.value}`, {
  key: `admin-student-${id.value}`,
  server: false,
  lazy: true,
  immediate: !isCreate.value && !invalidId.value,
})

const { markSaved } = useUnsavedChangesGuard(
  () => JSON.stringify(formState),
  () => t('admin.students.unsavedConfirm'),
)

// 仅在详情加载完成后填充表单，并以加载结果作为未保存检测的基准
watch(
  () => data.value?.student,
  (student) => {
    if (student) {
      formState.name = student.name
      formState.studentNumber = student.studentNumber
      formState.dataText = JSON.stringify(student.data ?? {}, null, 2)
    }
    markSaved()
  },
  { immediate: true },
)

function formatJson() {
  try {
    const parsed = JSON.parse(formState.dataText || '{}') as Record<string, unknown>
    formState.dataText = JSON.stringify(parsed, null, 2)
  } catch {
    toast.add({
      title: t('admin.students.invalidJson'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}

function goBack() {
  return navigateTo({ path: listPath.value, query: route.query })
}

async function onSubmit(event: FormSubmitEvent<StudentFormInput>) {
  if (saving.value) return
  saving.value = true
  try {
    const payload = {
      name: event.data.name,
      studentNumber: event.data.studentNumber,
      data: JSON.parse(event.data.dataText) as Record<string, unknown>,
    }
    if (isCreate.value) {
      await $fetch('/api/admin/students', { method: 'POST', body: payload })
      toast.add({
        title: t('admin.students.createSuccess', { name: payload.name }),
        color: 'success',
        icon: 'i-lucide-circle-check',
      })
    } else {
      await $fetch(`/api/admin/students/${id.value}`, { method: 'PATCH', body: payload })
      toast.add({
        title: t('admin.students.updateSuccess', { name: payload.name }),
        color: 'success',
        icon: 'i-lucide-circle-check',
      })
    }
    markSaved()
    await goBack()
  } catch (error) {
    toast.add({
      title: t('admin.students.saveFailed'),
      description: getAdminErrorMessage(error),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    saving.value = false
  }
}
</script>
