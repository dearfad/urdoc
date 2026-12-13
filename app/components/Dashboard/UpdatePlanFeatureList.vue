<template>
  <div class="mt-3 space-y-2">
    <div v-if="done.length">
      <p class="text-muted mb-1.5 flex items-center gap-1 text-[11px] tracking-wide">
        <UIcon name="i-lucide-circle-check" class="text-success size-3" />
        {{ t('dashboard.updatePlan.labels.implemented') }}
      </p>
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="item in done"
          :key="item"
          class="border-success/20 bg-success/10 text-success rounded border px-1.5 py-0.5 text-[11px] leading-snug"
        >
          {{ item }}
        </span>
      </div>
    </div>
    <div v-if="todo.length">
      <p class="text-muted mb-1.5 flex items-center gap-1 text-[11px] tracking-wide">
        <UIcon name="i-lucide-circle-dashed" class="text-warning size-3" />
        {{ t('dashboard.updatePlan.labels.notImplemented') }}
      </p>
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="item in todo"
          :key="item"
          class="border-default bg-elevated/50 text-muted rounded border border-dashed px-1.5 py-0.5 text-[11px] leading-snug"
        >
          {{ item }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ done: string[]; todo: string[] }>()

const { t } = useI18n()
</script>
