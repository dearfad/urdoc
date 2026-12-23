<template>
  <div class="flex flex-col gap-2 p-2">
    <UInputTags
      v-model="customTags"
      icon="i-lucide-tag"
      size="xl"
      variant="soft"
      :placeholder="t('select.tagsPlaceholder')"
    />
    <div class="grid grid-cols-[1fr_auto] gap-2">
      <USelect v-model="selectedItems" :items="customItems" multiple class="min-w-0" variant="soft">
        <template #item-trailing="{ item }">
          <UIcon
            v-if="typeof item === 'string' && customTags.includes(item)"
            name="i-lucide-check-circle"
            class="text-green-500 size-4"
          />
        </template>
      </USelect>
      <UButton @click="addSelectedItems" variant="subtle">{{ t('common.add') }}</UButton>
    </div>
  </div>
</template>

<script lang="ts" setup>
const props = defineProps({
  scene: { type: String, required: true },
})

const { t, locale } = useI18n()

const stateStore = useStateStore()
const selectedItems = ref<string[]>([])

const sceneState = computed(() => {
  const s = props.scene as 'case' | 'story' | 'act' | 'rate' | 'test'
  return stateStore[s] as unknown as { custom: string[] }
})

const customTags = computed({
  get: () => sceneState.value.custom.map((item) => getCustomLabel(item, locale.value)),
  set: (val) => {
    sceneState.value.custom = val.map((item) => getCustomKey(item, locale.value))
  },
})

const customItems = computed(() => toLocalizedCustomItems(getCustomItems(props.scene), locale.value))

function addSelectedItems() {
  selectedItems.value.forEach((item) => {
    const canonical = getCustomKey(item, locale.value)
    if (!sceneState.value.custom.includes(canonical)) {
      sceneState.value.custom.push(canonical)
    }
  })
  selectedItems.value = []
}
</script>
