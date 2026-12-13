<script setup lang="ts">
interface Props {
  id?: string
  url?: string
  abstract?: string
}

const props = defineProps<Props>()

const expanded = ref(false)
const panelId = computed(() => `${props.id ?? 'ref'}-abstract`)
</script>

<template>
  <li :id="id" class="my-2">
    <button
      type="button"
      class="group flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm leading-6 transition-colors hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      :aria-expanded="expanded"
      :aria-controls="panelId"
      @click="expanded = !expanded"
    >
      <span class="min-w-0 flex-1"><slot /></span>
      <UTooltip :text="url">
        <a
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-primary/10 hover:text-primary"
          :aria-label="`打开文献原文：${url}`"
          @click.stop
        >
          <UIcon name="i-lucide-external-link" class="size-4" />
        </a>
      </UTooltip>
    </button>
    <div v-if="expanded" :id="panelId" class="mt-1 rounded-lg bg-elevated px-3 py-2 text-sm text-muted">
      <p class="mb-1 text-xs font-semibold text-highlighted">摘要</p>
      <p class="leading-6 wrap-break-word">{{ abstract }}</p>
      <p class="mt-2 text-xs text-dimmed break-all">{{ url }}</p>
    </div>
  </li>
</template>
