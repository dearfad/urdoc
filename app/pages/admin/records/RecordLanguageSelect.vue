<template>
  <USelect
    :model-value="language"
    :items="languageItems"
    :aria-label="`${t('admin.records.language')} #${recordId}`"
    :loading="saving"
    :disabled="disabled || saving"
    :size="size"
    variant="subtle"
    :class="size === 'lg' ? 'w-36 min-h-11' : 'w-32'"
    @update:model-value="onChange"
  />
</template>

<script lang="ts" setup>
import type { AdminRecord, RecordLanguage } from '~/types/admin'
import { isRecordLanguage } from '~/types/admin'
import { getAdminErrorMessage } from '~/composables/useAdminEditor'

const props = withDefaults(
  defineProps<{
    recordId: number
    language: RecordLanguage
    size?: 'sm' | 'lg'
    disabled?: boolean
  }>(),
  { size: 'sm', disabled: false },
)

const emit = defineEmits<{
  updated: [language: RecordLanguage]
}>()

const { t } = useI18n()
const toast = useToast()
const saving = ref(false)

const languageItems = computed<{ label: string; value: RecordLanguage }[]>(() => [
  { label: t('locale.zh'), value: 'zh-CN' },
  { label: t('locale.en'), value: 'en-US' },
])

// 立即提交 PATCH 并校验服务端返回值，成功后再通知父组件更新本地数据，失败时保持原值
async function onChange(value: unknown) {
  if (!isRecordLanguage(value) || value === props.language || saving.value || props.disabled) return
  saving.value = true
  try {
    const result = await $fetch<{ record: AdminRecord }>(`/api/admin/records/${props.recordId}`, {
      method: 'PATCH',
      body: { language: value },
    })
    if (result.record?.language !== value) {
      throw new Error(t('admin.records.languageVerifyFailed'))
    }
    emit('updated', value)
  } catch (error) {
    toast.add({
      title: t('admin.records.languageUpdateFailed'),
      description: getAdminErrorMessage(error) || t('admin.records.languageVerifyFailed'),
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  } finally {
    saving.value = false
  }
}
</script>
