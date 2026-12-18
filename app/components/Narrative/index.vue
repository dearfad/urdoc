<template>
  <!-- 叙事单页切换器：模板组件按 templateId 分流。
       新增模板只需在 template/ 目录新建一个模板文件并导出 templateMeta，
       切换器与注册表会通过 import.meta.glob 自动发现，无需在此登记。
       模板选择器与设定弹窗均内联于此，不再拆分为独立组件。 -->
  <component
    :is="NARRATIVE_TEMPLATE_COMPONENTS[templateId] ?? NARRATIVE_TEMPLATE_COMPONENTS[DEFAULT_NARRATIVE_TEMPLATE_ID]!"
    :data="data"
  />
</template>

<script setup lang="ts">
import type { NarrativeSheetData } from '~/types/narrative'
import { DEFAULT_NARRATIVE_TEMPLATE_ID, NARRATIVE_TEMPLATE_COMPONENTS, resolveNarrativeTemplate } from '~/utils/narrativeTemplates'

defineProps<{ data: NarrativeSheetData }>()

const narrativeStore = useNarrativeStore()

// 读取时兜底解析：本地脏值或已下线模板自动回退默认模板
const templateId = computed(() => resolveNarrativeTemplate(narrativeStore.templateId).id)
</script>