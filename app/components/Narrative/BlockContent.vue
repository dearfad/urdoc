<template>
  <!-- 区块内容渲染单元：五个数据块直接内联于此，四套模板共享。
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
              :alt="`${data.patientName}头像`"
              width="1024"
              height="1024"
              class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div class="nm-avatar-ring pointer-events-none absolute inset-0 rounded-full" />
            <!-- 头像生成中遮罩 -->
            <Transition name="nm-fade">
              <div
                v-if="data.isAvatarGenerating"
                class="nm-avatar-mask absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-full backdrop-blur-sm"
              >
                <UIcon name="i-lucide-loader-circle" class="animate-spin text-2xl" />
                <span class="text-xs font-medium">头像生成中</span>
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
    <p v-else class="nm-placeholder-muted leading-relaxed">
      尚未生成病例内容，请在上方输入疾病设定后点击「生成叙事」，或从「病例」模块导入已有病例。
    </p>
  </div>

  <!-- 故事 -->
  <template v-else-if="blockKey === 'story'">
    <div class="flex flex-col gap-4">
      <template v-if="data.storyContent">
        <Markdown :value="data.storyContent" class="story-md *:first:mt-0 *:last:mb-0" />
      </template>
      <template v-else>
        <p class="nm-placeholder leading-relaxed">
          【占位文字】从患者视角展开叙述，着重呈现其就诊历程中的心路历程、家庭支持、社会环境以及对疾病的认知与感受。通过细腻的语言勾勒出疾病之外的生活图景。
        </p>
        <p class="nm-placeholder-muted leading-relaxed">
          【占位文字】此处将以连贯的段落形式还原患者的叙事线索，突出情感细节与生命经历，为后续对话与讨论提供叙事素材。
        </p>
      </template>
    </div>

    <!-- 故事四格插图 -->
    <div v-if="data.show.illustration" class="mt-4 flex flex-col gap-3">
      <div class="flex items-center gap-2 text-sm font-medium">
        <UIcon name="i-lucide-layout-grid" class="nm-illus-icon text-lg" />
        <span class="nm-illus-label">插图</span>
        <UBadge v-if="data.isIllustrationGenerating" color="warning" variant="subtle" size="xs" class="ms-1">
          生成中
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
          <div class="absolute inset-px rounded-[7px] bg-white/85 backdrop-blur-[1px]" />
          <div class="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1 text-center">
            <UIcon
              name="i-lucide-image-plus"
              class="nm-illus-icon text-xl transition-transform duration-500 group-hover:scale-110 sm:text-2xl"
            />
            <span class="nm-illus-label px-2 text-[10px] font-medium sm:text-xs">插图 {{ index }} · 占位框</span>
          </div>
          <div class="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-white/80" />
        </div>
      </div>

      <!-- 已有插图 / 生成中：渐进渲染 -->
      <div v-else class="grid grid-cols-2 gap-3 sm:gap-4">
        <div
          v-for="(img, i) in data.illustrationImages"
          :key="img.url"
          class="nm-illus border-default relative aspect-4/3 overflow-hidden rounded-lg border"
        >
          <img :src="img.url" :alt="`故事插图 ${i + 1}`" class="h-full w-full object-cover" />
        </div>
        <template v-if="data.isIllustrationGenerating">
          <!-- 正在生成的插图：仅当前这张转圈 -->
          <div
            v-if="data.illustrationImages.length < 4"
            class="nm-illus nm-illus-empty group relative aspect-4/3 overflow-hidden rounded-lg"
          >
            <div class="absolute inset-px rounded-[7px] bg-white/85 backdrop-blur-[1px]" />
            <div class="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1 text-center">
              <UIcon name="i-lucide-loader-circle" class="nm-illus-icon animate-spin text-xl sm:text-2xl" />
              <span class="nm-illus-label px-2 text-[10px] font-medium sm:text-xs">插图生成中…</span>
            </div>
            <div class="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-white/80" />
          </div>
          <!-- 尚未开始的插图：普通占位框（不转圈） -->
          <div
            v-for="n in data.pendingIllustrations"
            :key="`pending-${n}`"
            class="nm-illus nm-illus-empty group relative aspect-4/3 overflow-hidden rounded-lg"
          >
            <div class="absolute inset-px rounded-[7px] bg-white/85 backdrop-blur-[1px]" />
            <div class="relative z-10 flex h-full w-full flex-col items-center justify-center gap-1 text-center">
              <UIcon
                name="i-lucide-image-plus"
                class="nm-illus-icon text-xl transition-transform duration-500 group-hover:scale-110 sm:text-2xl"
              />
              <span class="nm-illus-label px-2 text-[10px] font-medium sm:text-xs"
                >插图 {{ data.illustrationImages.length + n }} · 待生成</span
              >
            </div>
            <div class="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-white/80" />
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
        <span>医患对话生成中…</span>
      </div>
    </template>
    <template v-else>
      <div class="nm-bubble relative rounded-2xl rounded-tl-md p-4 sm:p-5">
        <div class="nm-bubble-label mb-2 flex items-center gap-2 text-sm font-medium">
          <UIcon name="i-lucide-user" />
          <span>患者</span>
        </div>
        <p class="nm-placeholder leading-relaxed">
          【占位文字】在交流中表达内心顾虑、对诊断的疑问以及对生活的担忧，语言真实自然，体现患者的独特叙述视角。
        </p>
      </div>
      <div class="nm-bubble relative rounded-2xl rounded-tr-md p-4 sm:p-5">
        <div class="nm-bubble-label mb-2 flex items-center justify-end gap-2 text-sm font-medium">
          <span>医师</span>
          <UIcon name="i-lucide-stethoscope" />
        </div>
        <p class="nm-placeholder text-right leading-relaxed">
          【占位文字】以倾听、共情、解释为主的回应方式，关注患者的情感需求，在医学信息传递的同时给予充分的理解与支持。
        </p>
      </div>
      <div class="nm-bubble relative rounded-2xl rounded-tl-md p-4 sm:p-5">
        <div class="nm-bubble-label mb-2 flex items-center gap-2 text-sm font-medium">
          <UIcon name="i-lucide-users" />
          <span>共同讨论</span>
        </div>
        <p class="nm-placeholder leading-relaxed">
          【占位文字】双方在对话中逐步建立信任，共同梳理治疗选择、生活调整与预期目标，体现医患共同决策的叙事过程。
        </p>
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
        <span>多方讨论生成中…</span>
      </div>
    </template>
    <template v-else>
      <p class="nm-placeholder leading-relaxed">
        【占位文字】从生物-心理-社会医学模式出发，结合患者叙事探讨疾病的多重意义。既要关注病理生理，也要理解疾病对患者身份、角色、家庭与社会的影响。
      </p>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="nm-discussion-item relative overflow-hidden rounded-lg p-4">
          <div class="nm-discussion-label mb-2 flex items-center gap-2 text-sm font-medium">
            <UIcon name="i-lucide-heart-handshake" />
            <span>共情视角</span>
          </div>
          <p class="nm-placeholder-muted text-sm leading-relaxed">
            【占位文字】关注“患病体验”本身，理解患者如何赋予疾病意义，尊重其叙述的合理性与价值。
          </p>
        </div>
        <div class="nm-discussion-item relative overflow-hidden rounded-lg p-4">
          <div class="nm-discussion-label mb-2 flex items-center gap-2 text-sm font-medium">
            <UIcon name="i-lucide-network" />
            <span>整体视角</span>
          </div>
          <p class="nm-placeholder-muted text-sm leading-relaxed">
            【占位文字】结合家庭、文化、经济等社会因素，思考支持体系与可行的照护策略，追求整体性关怀。
          </p>
        </div>
      </div>
      <p class="nm-placeholder-muted leading-relaxed">
        【占位文字】在讨论中避免仅以“疾病”概括患者，转而关注“人在患病”这一整体，体现叙事医学的人文关怀与临床思辨的统一。
      </p>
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
        <span>专家点评生成中…</span>
      </div>
    </template>
    <template v-else>
      <p class="nm-placeholder leading-relaxed">
        【占位文字】总结本次叙事医学实践的主要收获，提炼医患沟通中的闪光点，反思倾听方式对建立信任、改善理解的作用。
      </p>
      <div class="nm-highlight relative overflow-hidden rounded-lg p-4 sm:p-5">
        <div class="nm-discussion-label mb-2 flex items-center gap-2 text-sm font-medium">
          <UIcon name="i-lucide-sparkles" />
          <span>启发与思考</span>
        </div>
        <ul class="flex flex-col gap-2 text-sm leading-relaxed">
          <li class="nm-placeholder-muted flex items-start gap-2">
            <UIcon name="i-lucide-dot" class="nm-illus-icon mt-1 text-lg" />
            <span>【占位文字】叙事不仅是记录，更是理解疾病体验的重要临床工具。</span>
          </li>
          <li class="nm-placeholder-muted flex items-start gap-2">
            <UIcon name="i-lucide-dot" class="nm-illus-icon mt-1 text-lg" />
            <span>【占位文字】倾听本身就是治疗，在共情中寻找平衡，既要科学理性，也要人文温暖。</span>
          </li>
          <li class="nm-placeholder-muted flex items-start gap-2">
            <UIcon name="i-lucide-dot" class="nm-illus-icon mt-1 text-lg" />
            <span>【占位文字】将患者的生活叙事融入临床思考，有助于制定更贴合实际的照护方案。</span>
          </li>
        </ul>
      </div>
      <p class="nm-placeholder-muted leading-relaxed">
        【占位文字】展望未来：持续练习叙事倾听，将人文关怀贯穿临床实践的每一个环节，在技术与温情之间找到属于自己的平衡点。
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import type { NarrativeSectionKey, NarrativeSheetData } from '~/types/narrative'

defineProps<{ blockKey: NarrativeSectionKey; data: NarrativeSheetData }>()
</script>
