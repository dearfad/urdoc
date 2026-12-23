<template>
  <!-- 区块内容渲染单元：五个数据块直接内联于此，五套模板共享。
       数据契约（NarrativeSheetData）与视觉解耦，模板只负责外壳与配色。
       根节点为 fragment，由父模板的区块外壳（卡片 / 胶片帧）包裹。 -->

  <!-- 病例 -->
  <div v-if="blockKey === 'case'" class="flex flex-col gap-4">
    <template v-if="data.hasCase">
      <!-- 头部：左侧文字（约 2/3） + 右侧患者头像（约 1/3） -->
      <div class="flex items-start gap-4">
        <div class="flex min-w-0 flex-1 flex-col gap-3">
          <div v-for="[field, value] in data.caseHeaders" :key="field" class="flex flex-col gap-1">
            <p class="nm-field-label text-sm font-semibold">{{ field }}</p>
            <p class="nm-field-value leading-relaxed whitespace-pre-wrap">{{ value }}</p>
          </div>
        </div>
        <!-- 右侧：患者头像 -->
        <div v-if="data.show.avatar" class="flex w-1/3 shrink-0 justify-center">
          <div class="nm-avatar group relative aspect-square w-full max-w-65 overflow-hidden rounded-full bg-white">
            <img
              :src="data.avatarSrc"
              :alt="t('narrative.sheet.avatarAlt', { name: data.patientName })"
              width="1024"
              height="1024"
              class="h-full w-full object-cover"
            />
            <div class="nm-avatar-ring pointer-events-none absolute inset-0 rounded-full" />
            <!-- 头像生成中遮罩 -->
            <Transition name="nm-fade">
              <div
                v-if="data.isAvatarGenerating"
                class="nm-avatar-mask absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-full backdrop-blur-sm"
              >
                <UIcon name="i-lucide-loader-circle" class="animate-spin text-2xl" />
                <span class="text-xs font-medium">{{ t('narrative.sheet.avatarGenerating') }}</span>
              </div>
            </Transition>
          </div>
        </div>
      </div>
      <!-- 其余字段 -->
      <div v-for="[field, value] in data.caseOthers" :key="field" class="flex flex-col gap-1">
        <p class="nm-field-label text-sm font-semibold">{{ field }}</p>
        <p class="nm-field-value leading-relaxed whitespace-pre-wrap">{{ value }}</p>
      </div>
    </template>
    <p v-else class="nm-placeholder-muted leading-relaxed">{{ t('narrative.sheet.caseEmpty') }}</p>
  </div>

  <!-- 故事 -->
  <template v-else-if="blockKey === 'story'">
    <div class="flex flex-col gap-4">
      <template v-if="data.storyContent">
        <Markdown :value="data.storyContent" class="story-md *:first:mt-0 *:last:mb-0" />
      </template>
      <template v-else>
        <p class="nm-placeholder leading-relaxed">{{ t('narrative.sheet.storyPlaceholder1') }}</p>
        <p class="nm-placeholder-muted leading-relaxed">{{ t('narrative.sheet.storyPlaceholder2') }}</p>
      </template>
    </div>

    <!-- 故事四格插图 -->
    <div v-if="data.show.illustration" class="mt-4 flex flex-col gap-3">
      <div class="flex items-center gap-2 text-sm font-medium">
        <UIcon name="i-lucide-layout-grid" class="nm-illus-icon text-lg" />
        <span class="nm-illus-label">{{ t('narrative.sheet.illustrations') }}</span>
        <UBadge v-if="data.isIllustrationGenerating" color="warning" variant="subtle" size="xs" class="ms-1">
          {{ t('narrative.sheet.generating') }}
        </UBadge>
      </div>

      <!-- 尚未生成任何插图：四个占位框 -->
      <div
        v-if="!data.isIllustrationGenerating && !data.illustrationImages.length"
        class="grid grid-cols-2 gap-3 sm:gap-4"
      >
        <div
          v-for="index in 4"
          :key="index"
          class="nm-illus nm-illus-empty group relative aspect-4/3 overflow-hidden rounded-lg"
        >
          <div class="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1 text-center">
            <UIcon
              name="i-lucide-image-plus"
              class="nm-illus-icon text-xl sm:text-2xl"
            />
            <span class="nm-illus-label px-2 text-[10px] font-medium sm:text-xs">
              {{ t('narrative.sheet.illustrationSlot', { index }) }}
            </span>
          </div>
        </div>
      </div>

      <!-- 已有插图 / 生成中：渐进渲染 -->
      <div v-else class="grid grid-cols-2 gap-3 sm:gap-4">
        <div
          v-for="(img, i) in data.illustrationImages"
          :key="img.url"
          class="nm-illus border-default relative aspect-4/3 overflow-hidden rounded-lg border"
        >
          <img :src="img.url" :alt="t('narrative.sheet.illustrationAlt', { index: i + 1 })" class="h-full w-full object-cover" />
        </div>
        <template v-if="data.isIllustrationGenerating">
          <!-- 正在生成的插图：仅当前这张转圈 -->
          <div
            v-if="data.illustrationImages.length < 4"
            class="nm-illus nm-illus-empty group relative aspect-4/3 overflow-hidden rounded-lg"
          >
              <div class="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1 text-center">
              <UIcon name="i-lucide-loader-circle" class="nm-illus-icon animate-spin text-xl sm:text-2xl" />
              <span class="nm-illus-label px-2 text-[10px] font-medium sm:text-xs">
                {{ t('narrative.sheet.illustrationGenerating') }}
              </span>
            </div>
            </div>
          <!-- 尚未开始的插图：普通占位框（不转圈） -->
          <div
            v-for="n in data.pendingIllustrations"
            :key="`pending-${n}`"
            class="nm-illus nm-illus-empty group relative aspect-4/3 overflow-hidden rounded-lg"
          >
              <div class="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1 text-center">
              <UIcon
                name="i-lucide-image-plus"
                class="nm-illus-icon text-xl sm:text-2xl"
              />
              <span class="nm-illus-label px-2 text-[10px] font-medium sm:text-xs">
                {{ t('narrative.sheet.illustrationPending', { index: data.illustrationImages.length + n }) }}
              </span>
            </div>
            </div>
        </template>
      </div>
    </div>
  </template>

  <!-- 对话 -->
  <div v-else-if="blockKey === 'conversation'" class="flex flex-col gap-4">
    <template v-if="data.conversationContent">
      <Markdown :value="data.conversationContent" class="nm-md *:first:mt-0 *:last:mb-0" />
    </template>
    <template v-else-if="data.generatingSection === 'story-conversation'">
      <div class="nm-illus-label flex items-center gap-2 text-sm font-medium">
        <UIcon name="i-lucide-loader-circle" class="animate-spin text-base" />
        <span>{{ t('narrative.sheet.conversationGenerating') }}</span>
      </div>
    </template>
    <template v-else>
      <div class="nm-bubble relative rounded-2xl rounded-tl-md p-4 sm:p-5">
        <div class="nm-bubble-label mb-2 flex items-center gap-2 text-sm font-medium">
          <UIcon name="i-lucide-user" />
          <span>{{ t('narrative.sheet.patient') }}</span>
        </div>
        <p class="nm-placeholder leading-relaxed">{{ t('narrative.sheet.patientPlaceholder') }}</p>
      </div>
      <div class="nm-bubble relative rounded-2xl rounded-tr-md p-4 sm:p-5">
        <div class="nm-bubble-label mb-2 flex items-center justify-end gap-2 text-sm font-medium">
          <span>{{ t('narrative.sheet.doctor') }}</span>
          <UIcon name="i-lucide-stethoscope" />
        </div>
        <p class="nm-placeholder text-right leading-relaxed">{{ t('narrative.sheet.doctorPlaceholder') }}</p>
      </div>
      <div class="nm-bubble relative rounded-2xl rounded-tl-md p-4 sm:p-5">
        <div class="nm-bubble-label mb-2 flex items-center gap-2 text-sm font-medium">
          <UIcon name="i-lucide-users" />
          <span>{{ t('narrative.sheet.sharedDiscussion') }}</span>
        </div>
        <p class="nm-placeholder leading-relaxed">{{ t('narrative.sheet.sharedDiscussionPlaceholder') }}</p>
      </div>
    </template>
  </div>

  <!-- 讨论 -->
  <div v-else-if="blockKey === 'discussion'" class="flex flex-col gap-4">
    <template v-if="data.discussionContent">
      <Markdown :value="data.discussionContent" class="nm-md *:first:mt-0 *:last:mb-0" />
    </template>
    <template v-else-if="data.generatingSection === 'story-discussion'">
      <div class="nm-illus-label flex items-center gap-2 text-sm font-medium">
        <UIcon name="i-lucide-loader-circle" class="animate-spin text-base" />
        <span>{{ t('narrative.sheet.discussionGenerating') }}</span>
      </div>
    </template>
    <template v-else>
      <p class="nm-placeholder leading-relaxed">{{ t('narrative.sheet.discussionPlaceholder') }}</p>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="nm-discussion-item relative overflow-hidden rounded-lg p-4">
          <div class="nm-discussion-label mb-2 flex items-center gap-2 text-sm font-medium">
            <UIcon name="i-lucide-heart-handshake" />
            <span>{{ t('narrative.sheet.empathyView') }}</span>
          </div>
          <p class="nm-placeholder-muted text-sm leading-relaxed">{{ t('narrative.sheet.empathyPlaceholder') }}</p>
        </div>
        <div class="nm-discussion-item relative overflow-hidden rounded-lg p-4">
          <div class="nm-discussion-label mb-2 flex items-center gap-2 text-sm font-medium">
            <UIcon name="i-lucide-network" />
            <span>{{ t('narrative.sheet.holisticView') }}</span>
          </div>
          <p class="nm-placeholder-muted text-sm leading-relaxed">{{ t('narrative.sheet.holisticPlaceholder') }}</p>
        </div>
      </div>
      <p class="nm-placeholder-muted leading-relaxed">{{ t('narrative.sheet.discussionClosing') }}</p>
    </template>
  </div>

  <!-- 点评 -->
  <div v-else-if="blockKey === 'comment'" class="flex flex-col gap-4">
    <template v-if="data.commentContent">
      <Markdown :value="data.commentContent" class="nm-md *:first:mt-0 *:last:mb-0" />
    </template>
    <template v-else-if="data.generatingSection === 'story-comment'">
      <div class="nm-illus-label flex items-center gap-2 text-sm font-medium">
        <UIcon name="i-lucide-loader-circle" class="animate-spin text-base" />
        <span>{{ t('narrative.sheet.commentGenerating') }}</span>
      </div>
    </template>
    <template v-else>
      <p class="nm-placeholder leading-relaxed">{{ t('narrative.sheet.commentPlaceholder') }}</p>
      <div class="nm-highlight relative overflow-hidden rounded-lg p-4 sm:p-5">
        <div class="nm-discussion-label mb-2 flex items-center gap-2 text-sm font-medium">
          <UIcon name="i-lucide-lightbulb" />
          <span>{{ t('narrative.sheet.reflections') }}</span>
        </div>
        <ul class="flex flex-col gap-2 text-sm leading-relaxed">
          <li v-for="key in ['reflection1', 'reflection2', 'reflection3']" :key="key"
            class="nm-placeholder-muted flex items-start gap-2">
            <span class="bg-current mt-2 size-1 shrink-0 rounded-full opacity-40" aria-hidden="true" />
            <span>{{ t(`narrative.sheet.${key}`) }}</span>
          </li>
        </ul>
      </div>
      <p class="nm-placeholder-muted leading-relaxed">{{ t('narrative.sheet.commentClosing') }}</p>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { NarrativeSectionKey, NarrativeSheetData } from '~/types/narrative'

defineProps<{ blockKey: NarrativeSectionKey; data: NarrativeSheetData }>()

const { t } = useI18n()
</script>
