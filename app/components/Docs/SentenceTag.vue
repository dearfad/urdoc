<script setup lang="ts">
interface Props {
  k?: string
  l?: string
}

const props = defineProps<Props>()

const GROUP: Record<string, string> = {
  开场: '定位与防御',
  文献: '定位与防御',
  划界: '定位与防御',
  伦理: '定位与防御',
  主张: '论证主干',
  机制: '论证主干',
  假设: '论证主干',
  操作: '呈现与落地',
  结构: '呈现与落地',
  落点: '呈现与落地',
}

const tag = computed(() => props.k ?? '结构')
const group = computed(() => GROUP[tag.value] ?? '结构')
const isLoadBearing = computed(() => props.l === '1')
const hint = computed(() => `${group.value} / ${tag.value}${isLoadBearing.value ? ' / 承重句（删去后论证断裂）' : ' / 非承重句'}`)
</script>

<template>
  <span class="contents">
    <span
      class="mr-1 inline-flex select-none items-center rounded px-1 py-px align-baseline text-[10px] leading-none font-medium"
      :class="isLoadBearing ? 'bg-primary/10 text-primary' : 'bg-elevated text-muted'"
      :title="hint"
      :aria-label="hint"
    >
      {{ tag }}<span v-if="isLoadBearing" class="ml-0.5 text-warning">★</span>
    </span><slot />
  </span>
</template>
