<template>
  <div class="mt-4 grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
    <div v-if="done.length">
      <p class="text-muted mb-1.5 flex items-center gap-1.5 text-sm">
        <UIcon name="i-lucide-circle-check" class="text-success size-3.5" />
        <span class="text-success font-medium">{{ t('dashboard.updatePlan.labels.implemented') }}</span>
        <span class="text-dimmed tabular-nums">{{ done.length }}</span>
      </p>
      <ul class="space-y-1">
        <li v-for="item in done" :key="item" class="text-default flex items-start gap-1.5 text-sm leading-relaxed">
          <UIcon name="i-lucide-check" class="text-success mt-0.5 size-3 shrink-0" />
          <span class="min-w-0 wrap-break-word">{{ item }}</span>
        </li>
      </ul>
    </div>

    <div v-if="todo.length">
      <p class="text-muted mb-1.5 flex items-center gap-1.5 text-sm">
        <UIcon name="i-lucide-circle-dashed" class="text-warning size-3.5" />
        <span class="text-warning font-medium">{{ t('dashboard.updatePlan.labels.notImplemented') }}</span>
        <span class="text-dimmed tabular-nums">{{ todo.length }}</span>
      </p>
      <ul class="space-y-1">
        <li v-for="item in todo" :key="item" class="text-muted flex items-start gap-1.5 text-sm leading-relaxed">
          <UIcon name="i-lucide-circle" class="text-dimmed mt-0.5 size-3 shrink-0" />
          <span class="min-w-0 wrap-break-word">{{ item }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ done: string[]; todo: string[] }>()

const { t } = useI18n()
</script>
