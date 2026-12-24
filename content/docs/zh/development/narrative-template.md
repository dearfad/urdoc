> [!WARNING]
> 本页面由 AI 自动生成，尚未经过人工审核，内容可能会有改动或删除；审核完成后将移除此提示。

# 叙事医学显示模板开发指南

叙事医学单页（路由 `/project/narrative-medicine`）支持多套显示模板。模板可以只更换视觉（配色、字体、间距、装饰），也可以重排区块布局；**区块集合、数据来源、生成流程、显示开关与截屏行为始终不变**。

## 架构概览

```
app/pages/project/narrative-medicine/
  └─ index.vue                               页面编排：控制区 + 模板 / 设定弹窗 + <Narrative>
                                             并声明共享的 nm-* 结构样式与打印规则
app/composables/
  ├─ useNarrativeViewModel.ts                业务 store → 纯视图数据 NarrativeSheetData
  └─ useNarrativeGenerator.ts                生成编排（按 record 设定顺序串行，与模板无关）
app/components/Narrative/
  ├─ index.vue                               模板切换器：按 templateId 分流到具体模板
  ├─ BlockContent.vue                        五个数据块的内容渲染单元（四套模板共享）
  └─ template/                               每套模板一个自包含 SFC
      ├─ Scholar.vue                         学术手札（默认）
      ├─ Vermilion.vue                       丹书（竖排版式）
      ├─ Film.vue                            深色胶片
      └─ Magazine.vue                        刊物（杂志编辑排版）
app/types/narrative.ts                       模板契约与视图数据类型
app/utils/narrativeTemplates.ts              模板注册表（import.meta.glob 自动发现）
app/utils/narrativeSections.ts               区块清单 NARRATIVE_BLOCKS 与设定项 NARRATIVE_SETTING_SECTIONS
app/stores/narrative.ts                      generate / show / templateId 持久化
```

模板的排版样式内嵌于各自 SFC 的 `<style>` 中；被四套模板共用的 `nm-*` 结构样式（纸张、卡片、头像、插图、气泡、Markdown、页脚、打印规则）集中在 `narrative-medicine/index.vue` 的 `<style>` 里，只消费 `--nm-*` 变量，取值由模板注入。

数据流：`NarrativeSheetData` → 模板组件。模板只做两件事：

1. 在 `#nm-sheet` 根节点上写入 `data-nm-template`，并在同文件的 `<style>` 中声明该模板的 `--nm-*` 令牌；
2. 若模板需要重排区块，自行在模板内编写网格容器与区块顺序（如 `Magazine.vue` 的封面 / 引言 / 交错编号章节结构），无需注册表参与。

`Narrative/index.vue` 按 `templateId` 从注册表取组件渲染；区块显隐只按 `data.show[block.key]` 过滤 `NARRATIVE_BLOCKS`，与模板无关。切换模板不进入视图数据的 `computed` 依赖链，不触发数据重算、网络请求或生成流程重启。

## 现有模板

| id | 名称 | 视觉 | 布局 |
|---|---|---|---|
| `scholar` | 学术手札（默认） | 靛蓝墨色、鎏金点缀、章节编号水印、锚点目录 | 线性单列，桌面端左侧 sticky 目录 |
| `vermilion` | 丹书 | 朱砂红主色、鎏金点缀、竖排题额与印章式病例签条、菱形章节分隔 | 墨黑开篇 → 桌面端竖排目录轨 + 章节流 → 朱砂印章落款 |
| `film` | 深色胶片 | 暗房显影、片头卡、金色时间轴与胶片齿孔 | 线性单列，左侧金色时间轴 |
| `magazine` | 刊物 | 墨黑封面与封底、纸白内页、钴蓝点缀、巨型描边编号、条形码与书脊竖排 | 线性单列：封面 → 引言 → 病例档案 → 交错编号章节 → 封底 |

`order` 最小的模板即默认模板，当前为 `scholar`（`order: 1`）。

## 新增一套模板

只需新建一个 SFC，不需要改动任何其它文件——`app/utils/narrativeTemplates.ts` 通过 `import.meta.glob('../components/Narrative/template/*.vue', { eager: true })` 自动发现。

### 1. 新建模板文件

在 `app/components/Narrative/template/` 下新建 `<name>.vue`（PascalCase）。根节点必须保留 `id="nm-sheet"` 与 `data-nm-template="<id>"`：

```vue
<template>
  <article
    id="nm-sheet"
    class="nm-sheet relative mx-auto flex w-full max-w-4xl flex-col"
    data-nm-template="my-theme"
    aria-label="叙事医学界面"
  >
    <!-- 刊头与区块：区块外壳消费 nm-* 类，内容由 BlockContent 渲染 -->
    <div class="flex flex-1 flex-col gap-5 px-4 py-6 sm:px-8 md:px-10">
      <header><!-- 本模板的刊头，自定样式 --></header>
      <div class="nm-blocks flex flex-col">
        <section
          v-for="block in visibleBlocks"
          :key="block.key"
          class="nm-block"
          :data-nm-section="block.key"
        >
          <NarrativeBlockContent :block-key="block.key" :data="data" />
        </section>
      </div>
    </div>
  </article>
</template>

<script lang="ts">
import type { NarrativeTemplateMeta } from '~/types/narrative'

export const templateMeta: NarrativeTemplateMeta = {
  id: 'my-theme',                     // 必须与 data-nm-template 一致
  label: '我的版式',                    // 选择器显示名
  description: '风格简述',
  icon: 'i-lucide-palette',           // i-lucide-* 图标名
  swatch: ['#334155', '#0f766e', '#f1f5f9'], // 选择器色卡三段色（模板主色 × 2 + 纸张底色，色相差异明显便于区分）
  order: 5,                           // 选择器排序；最小者为默认模板
}
</script>

<script setup lang="ts">
import type { NarrativeSheetData } from '~/types/narrative'
import NarrativeBlockContent from '../BlockContent.vue'

const props = defineProps<{ data: NarrativeSheetData }>()

const visibleBlocks = computed(() => NARRATIVE_BLOCKS.filter((block) => props.data.show[block.key]))
</script>

<style>
.nm-sheet[data-nm-template='my-theme'] {
  --nm-paper-from: #ffffff;
  --nm-paper-to: #ffffff;
  --nm-text: #334155;
  --nm-gap: 1rem;
  --nm-decor-opacity: 0;

  /* 5 组区块主色，每组 from / via / to / tone 共 4 个值 */
  --nm-case-from: #475569;
  --nm-case-via: #64748b;
  --nm-case-to: #475569;
  --nm-case-tone: #334155;
  /* story / conversation / discussion / comment 同理 */
}
</style>
```

`templateMeta` 必须放在**不带 `setup` 的** `<script lang="ts">` 块中导出，注册表读取的是模块级具名导出。

### 2. 令牌派生机制

共享样式表会通过 `[data-nm-section]` 把 `--nm-(case|story|conversation|discussion|comment)-*` 映射为统一的 `--nm-accent-from/via/to/tone`，再用 `color-mix()` 派生卡片浅底、边框、气泡、徽标与图标颜色。因此一套模板只需给出这 5 组主色，不必逐区块写样式。变量未定义时回退到共享样式中 `var(--nm-x, 默认值)` 的默认值，可按需只覆盖部分令牌。

### 3. 页面级控件配色

模板选择器、设定按钮、生成按钮与疾病输入框位于 `#nm-sheet` **之外**，其配色由 `narrative-medicine/index.vue` 中的 `.nm-page[data-nm-template='<id>']` 声明。新增模板时在该文件追加一段：

```css
.nm-page[data-nm-template='my-theme'] {
  --nm-page-bg: #f1f5f9;
  --nm-control: #0f766e;
  --nm-control-strong: #0f766e;
  --nm-control-hover: #115e59;
  --nm-control-line: rgb(15 118 110 / 45%);
  --nm-control-ring: rgb(15 118 110 / 45%);
  --nm-control-soft: rgb(15 118 110 / 8%);
  --nm-control-btn-bg: rgb(255 255 255 / 90%);
  --nm-control-btn-border: #cbd5e1;
}
```

深色模板（如 `film`）必须在此处覆写 `--nm-page-bg`，否则页面底色透出浅色。

### 4. 注册表注意事项

- `id` 使用 `string` 而非联合类型，扩容无需改类型；`resolveNarrativeTemplate()` 会把本地存储脏值或已下线 id 回退到注册表第一项（即 `order` 最小者）。
- 默认模板固定为 `NARRATIVE_TEMPLATES[0]!.id`。**调整任一模板的 `order` 会改变默认版式**，但不影响已保存过模板偏好的用户。
- 重命名模板 id 无需写迁移代码：旧 id 变为未注册值后自动回退默认模板；若新模板正是默认项，用户视觉表现连续。仅当需要保留用户选择时，才在 store 中做显式映射。
- 仅新增模板不需要改 store，也不需要提升 `VERSION`。

## 重排布局的模板

不需要注册表声明 `layout`——布局完全由模板 SFC 自行决定。以 `Scholar.vue` 的左侧 sticky 目录为例：模板内用 `flex` 分出目录列与内容列，目录项由 `NARRATIVE_BLOCKS` 过滤结果渲染，配合 `IntersectionObserver` 高亮当前章节。若模板需要网格容器与区块顺序（如 `Magazine.vue` 的章节网格：巨型描边编号列 + 内容列，偶数章节左右交错），直接在模板内写出网格与区块归属即可，无需注册表参与：

```vue
<div class="nm-feature-grid">
  <div class="nm-feature-num-col"><!-- 巨型描边编号 --></div>
  <div class="nm-feature-main"><!-- 标题行 + 区块内容 --></div>
</div>
```

```css
.nm-feature-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
```

窄屏断点改回单列（`@media (min-width: 640px)` 恢复双列）。

### 移动端与打印

- 多列布局必须在窄屏断点（`lg:` / `@media (max-width: 1023px)` 或 `sm:`）改回单列并复位 `grid-column` / `grid-row`，否则窄屏不可读；参见 `Magazine.vue` 与 `Scholar.vue` 的响应式段落。
- 共享打印规则已在 `narrative-medicine/index.vue` 中收敛到 `#nm-sheet`（关闭阴影与动画、`break-inside: avoid`）。新增模板不要写全站级 `html, body` 规则；如需覆盖，限定在 `.nm-sheet[data-nm-template='<id>']` 之下。

## 常用令牌

| 分组 | 变量 | 作用 |
|---|---|---|
| 纸张 | `--nm-page-bg`、`--nm-paper-from/to`、`--nm-sheet-shadow/ring/radius` | 页面背景与单页纸张（`--nm-page-bg` 属页面级，写在 `.nm-page[...]` 下） |
| 刊头 | `--nm-title-bg/color/font/weight/tracking/shadow`、`--nm-nameplate-*`、`--nm-muted` | 疾病名与刊名的字体、渐变、字距 |
| 装饰 | `--nm-decor-opacity`、`--nm-decor-1/2/3` | 光晕；设为 `0` 可整体关闭（模板自带光晕时建议关闭） |
| 文本 | `--nm-text`、`--nm-title-strong`、`--nm-muted`、`--nm-md-text` | 正文、标题、次要文字、Markdown 正文 |
| 卡片 | `--nm-gap`、`--nm-card-bg/blur/radius/border-width/border-color/head-bg/head-border/shadow` | 卡片容器与间距 |
| 区块 | `--nm-{区块}-from/via/to/tone` | 5 组主色，派生所有局部颜色 |
| 色条 | `--nm-accent-width/height/angle/opacity` | 区块顶部渐变色条；`width`/`height` 置 `0` 可关闭 |
| 细节 | `--nm-icon-radius/shadow`、`--nm-badge-radius`、`--nm-avatar-*`、`--nm-mask-bg`、`--nm-illus-*` | 图标、徽标、头像、生成中遮罩、插图 |
| 阴影 | `--nm-item-shadow/item-hover-shadow`、`--nm-bubble-shadow/bubble-hover-shadow`、`--nm-highlight-bg` | 讨论项、对话气泡、点评高亮块 |
| 动效 | `--nm-page-anim`、`--nm-block-anim`、`--nm-avatar-anim`、`--nm-illus-hover-transform/shadow`、`--nm-bubble-hover-transform`、`--nm-item-hover-transform` | 设为 `none` 即关闭 |
| 控制区 | `--nm-control*`、`--nm-control-btn-*`、`--nm-generate-btn` 相关 | 页面顶部输入与按钮（在单页之外，写在 `.nm-page[...]` 下） |
| 页脚 | `--nm-footer-line/text` | 页脚装饰 |

区块编号水印不是令牌驱动的：`Scholar.vue` 通过 `data-nm-index` 属性与 `::before` 内容实现；`Magazine.vue` 则用 `sectionIndex` computed 按显示区块动态分配编号，再以 `-webkit-text-stroke` 绘制巨型描边数字，写法见这两个文件。

## 关键约束

1. **模板属性必须挂在 `#nm-sheet` 根节点**。`ButtonCapture` 用 snapdom 克隆的是 `#nm-sheet` 子树，祖先节点上的 CSS 变量不会进入克隆结果；把变量只放在页面外层容器（`.nm-page`）会导致截图退化为默认样式。
2. **模板选择器与截屏 / 全屏按钮必须位于 `#nm-sheet` 之外**，否则会被截进导出图片。
3. **不要把区块显隐绑定到模板**。显隐由 `useNarrativeViewModel` 的 `showPlan` 决定（头像依附病例、插图依附故事），模板只按 `data.show` 过滤并绘制。
4. **模板样式不使用 Vue SFC 专有的 `:deep()`**。命中 `BlockContent.vue` 渲染出的子节点有两种既有写法，任选一种即可：
   - 不加 `scoped`（`Scholar.vue`、`Vermilion.vue`、`Magazine.vue`）：用普通后代选择器（如 `.nm-scholar .nm-md p`）即可命中子组件内部节点。共享样式表同样不加 `scoped`，以保证 ButtonCapture 克隆 `#nm-sheet` 子树时样式随元素保留。
   - 加 `scoped` + `:deep()`（`Film.vue`）：作用于 `#nm-sheet` 内部的规则用 `:deep(...)`；作用于 `#nm-sheet` **之外**的页面级规则（如覆写 `.nm-page` 底色与控件配色）必须用 `:global(...)`，因为 scoped 的 data 属性不会附加到祖先节点上。

   注意 lightningcss 会对不加 `scoped` 时误写的 `:deep(...)` 发出 `'deep' is not recognized as a valid pseudo-class` 警告——这正是不要混用两种写法的原因。
5. **所有选择器限定在具体模板下**（`.nm-sheet[data-nm-template='...']` 或模板自有根类名如 `.nm-scholar`），避免影响其它模板与其它页面。`@keyframes` 等全局名称也应加 `nm-` 前缀。
6. **改动 store 字段需提升 `VERSION`**。`useNarrativeStore` 通过 `syncStoreVersion(VERSION, 'pinia:narrative')` 迁移，版本变化会清空一次整个 localStorage 键，用户的生成 / 显示设定会回到默认值。仅新增模板不涉及此项。
7. **新增区块不属于模板职责**。区块清单在 `app/utils/narrativeSections.ts` 的 `NARRATIVE_BLOCKS`，改动会同时影响所有模板、设定项与生成计划。

## 验证清单

- `pnpm build`
- 页面点「模板」逐套切换，检查刊头、卡片、页脚与区块位置
- 关闭部分区块后检查布局无空洞、多列模板左右列高度对齐
- 桌面与移动端（< 640px）均可读，无横向溢出
- 截屏导出（PNG / PDF）与浏览器打印预览，确认无元素缺失、样式未退化
- 刷新后模板选择仍被记住

## 相关文件速查

| 目的 | 文件 |
|---|---|
| 注册 / 自动发现模板 | `app/utils/narrativeTemplates.ts` |
| 模板契约与视图数据类型 | `app/types/narrative.ts` |
| 共享 nm-* 结构样式与打印规则 | `app/pages/project/narrative-medicine/index.vue` |
| 模板切换器 | `app/components/Narrative/index.vue` |
| 现有模板参考 | `app/components/Narrative/template/` 下的 `Scholar.vue`、`Vermilion.vue`、`Film.vue`、`Magazine.vue`（样式内嵌于各文件） |
| 区块内容渲染单元 | `app/components/Narrative/BlockContent.vue` |
| 持久化默认值 | `app/stores/narrative.ts` |
| 区块清单与设定项 | `app/utils/narrativeSections.ts` |
| 视图数据层 | `app/composables/useNarrativeViewModel.ts` |
| 生成编排 | `app/composables/useNarrativeGenerator.ts` |