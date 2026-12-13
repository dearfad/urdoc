<script setup lang="ts">
import { useAttrs } from 'vue'
import VueJsonEditor from 'json-editor-vue'

defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
</script>

<template>
  <VueJsonEditor v-bind="attrs" />
</template>
