# AGENTS.md

本项目为单个 Nuxt 4 应用（非 monorepo）；`pnpm-workspace.yaml` 仅用于原生依赖构建。

> 核心原则：UI 优先采用 Nuxt UI 内置组件与 frontend-design 美学，由 ui-ux-pro-max 检索设计决策；后端大模型通信统一使用 ai-sdk。

## 规范适用规则

- 唯一优先级：用户当次明确指令 > 本文件 MUST 条款 > 框架官方文档 > 本项目约定 > 国际规范参照；本文件内不再另设冲突优先级。
- 语气词按 RFC 2119 解释：必须（MUST，强制）、推荐（SHOULD，强烈建议）、可（MAY，可选）；未标注语气词的条目视为推荐。
- 现状与目标态分列：描述当前实现的条目为现状，未落地的能力标注为目标态；二者冲突时以现状为准，目标态仅作演进方向。
- 每条规范须可验证：优先由 lint、类型检查或构建保障；无法自动化的须给出人工检查项。
- 同步检查：修改 `nuxt.config.ts`、`package.json` 脚本或 `runtimeConfig` 键时，必须同步更新本文件对应章节。

## 语言

- 思考、回复与注释统一使用简体中文；技术术语保留英文并附中文解释。

## 命令

- `pnpm dev`（带 `--host`）、`pnpm build`、`pnpm generate`、`pnpm preview`、`pnpm edgeone`（`NODE_OPTIONS=--max-old-space-size=4096`）、`pnpm postinstall`（自动执行 `nuxt prepare`）。
- 暂未配置测试框架。

## 项目结构

- `app/` — Nuxt 4 应用代码
  - `app.vue`、`error.vue`、`app.config.ts`（primary: blue、secondary: green）
  - `layouts/` — `default.vue`（UApp + UDashboardGroup + 侧边栏）、`landing.vue`
  - `pages/` — `index.vue`、`dashboard/`、`cstar/`（case、story、test、act、rate）、`multimodal/`（image、audio、video）、`docs/`、`project/`、`settings/`、`user/`
  - `components/` — Act、App（Sidebar、Header、Logo、LocaleSwitch）、Button、Case、Comment、Conversation、Dashboard、Discussion、Editor、Image、Narrative、Project、Rate、Record、Select、Story、Test
  - `stores/` — `record.ts` 为顶层协调者，其余为 CSTAR、多模态、模型、叙事、用户等子 store
  - `types/`、`composables/`、`utils/`（`store.ts`、`prompts.ts`、`json.ts`、`docs.ts`、`project.ts`、`narrative*.ts` 等）
  - `assets/` — `css/`（main.css + narrative 模板）、`prompts/`（AI 提示词模板，多子目录）、`custom/`、`books/`（教科书数据）
  - `i18n/locales/` — `zh.json`、`en.json`
- `server/` — 服务端
  - `api/chat/` — `index.ts` 分发（aisdk / ComfyUI），`providers/aisdk.ts` 主对话实现
  - `api/image/`、`api/video/`、`api/audio/` — 多模态生成，含 providers（agnes、bigmodel、comfyui、gitee、xiaomi、remote）与 workflows
  - `api/auth/`、`api/records/`、`api/blob/`、`api/github/`、`api/status.get.ts`、`api/cron/`
  - `db/` — 用户存储、EdgeOne PG 驱动、SQL 迁移；`utils/` — API Key 解析、PG、Blob 头像等
- `.agents/skills/` — AI agent 技能，由根目录 `skills-lock.json` 锁定
- `edgeone.json` — EdgeOne 部署配置

## 框架与工具链

- Nuxt 4 + Nuxt UI v4（^4.13.2）+ Tailwind CSS v4；`ui: fonts: false`，字体由 CSS 自定义。
- i18n：`@nuxtjs/i18n`，`code` 默认 `zh`、支持 `en`，`language` 采用 BCP 47 标签 `zh-CN` / `en-US`（`records.language` 与之对齐），策略为 `prefix_except_default`；`useUiLocale` 将 i18n 语言映射至 Nuxt UI 语言包。
- Pinia + `pinia-plugin-unstorage`；所有 store 调用 `syncStoreVersion(VERSION, 'pinia:<name>')`。
- `@comark/vue` 自动导入 `Markdown` 组件（用于 CSTAR 输出与文档页）。
- 认证与会话：`nuxt-auth-utils`，服务端 session cookie；实现见 `server/api/auth/login.post.ts`。
- 数据访问：`drizzle-orm` + `@edgeone/makers-pg`，迁移与用户存储见 `server/db/`。
- AI SDK：`ai` + `@ai-sdk/openai-compatible`，流式对话使用 `streamText`，provider 见 `server/api/chat/providers/aisdk.ts`；reasoning 配置见 `app/stores/provider.ts`（InternAi、BigModel、OpenRouter、Agnes）。
- 提示词存放于 `app/assets/prompts/`，经 `import.meta.glob` 加载（见 `app/utils/prompts.ts`）。
- 流式 JSON 解析使用 `partial-json`，运行时类型校验使用 `zod`；`~/types` 为自动导入目录。
- Vite optimizeDeps：`ai`、`@ai-sdk/vue`、`partial-json`、`@zumer/snapdom`、`@zumer/snapdom-pdf`、`vue-draggable-plus`。

## 设计参照规范（国际规范 / 惯例 / 主流模型）

项目在程序流程（Program Flow）、UI 界面（User Interface）与文件结构（File Structure）三方面参照国际规范、行业惯例与主流模型；规范冲突按「规范适用规则」处理。

### 程序流程（Program Flow）

- 架构分层：参照分层架构（Layered Architecture）与清洁架构（Clean Architecture），遵循关注点分离（Separation of Concerns, SoC）；页面与组件负责展示和交互，跨页面业务状态收敛至 Pinia store，服务端逻辑集中于 `server/`。
- 单向数据流（Unidirectional Data Flow）：参照 Flux 模式，跨页面业务状态由 store 单一驱动、经 action 修改；组件内的局部 UI 状态（含状态机 State Machine）留在组件或 composable，不得塞入全局 store。
- 设计原则：遵循 SOLID（尤其单一职责原则 SRP、依赖倒置原则 DIP）与 DRY；公共能力下沉为 composable / utils，避免跨层直接依赖。
- 异步与副作用：网络请求、流式响应等副作用统一封装于 composable 与 server API，必须支持取消（AbortController）与超时控制；加载态、空态、错误态齐备，并由 `error.vue` 作为错误边界兜底。
- API 设计：CRUD 类接口参照 RESTful 与 RFC 9110 HTTP 语义，资源用复数名词、动作用子资源表达，错误响应参照 RFC 7807；对话、多模态生成等流式端点使用 Server-Sent Events（SSE，`text/event-stream`），不套用 CRUD 资源命名。
- 数据契约：以 `zod` schema 作为运行时校验的单一来源，API 入参必须经 `safeParse` 校验；结构化类型集中在 `app/types/`（Nuxt 自动导入）供前后端复用，不在组件内重复定义同构类型。
- 认证与会话（现状）：基于 `nuxt-auth-utils` 的服务端加密 session cookie；学生凭姓名与学号免密登录，教师与管理员分别凭 `teacherPassword`、`adminPassword` 环境变量密码登录，见 `server/api/auth/login.post.ts`。角色与权限必须在服务端校验，不信任客户端传入的角色字段。
- 错误处理：服务端统一用 `createError({ statusCode, message })` 抛出可预期的业务错误；客户端可见文案不得包含堆栈或未脱敏的密钥、个人信息。
- 安全与可靠性：密钥经 `runtimeConfig` 注入，不下发客户端；写操作的幂等性（Idempotency）为目标态，当前未实现幂等键，新增写接口时按需引入。

### UI 界面（User Interface）

- 设计系统：参照设计系统（Design System）与原子设计（Atomic Design），以 Nuxt UI v4 组件与主题语义色为设计令牌（Design Token）的单一来源，统一颜色、间距、字体、圆角与阴影；W3C Design Tokens 仅作概念参照，不另建独立令牌体系。
- 可用性：遵循尼尔森十大可用性原则（Nielsen's 10 Usability Heuristics），保证系统状态可见（Visibility of system status）、反馈及时、操作可撤销。
- 无障碍（Accessibility）：参照 WCAG 2.2 AA 级，保证键盘可达、语义化标签、足够对比度与焦点可见；图片提供替代文本，交互元素优先使用语义化组件。
- 视觉规范：参照 Material Design 3 与 Apple Human Interface Guidelines（HIG），结合 frontend-design 形成鲜明风格；采用 8px 网格（8-point grid）与模块化比例（Modular Scale）建立排版层级。
- 性能与缓存：图片与媒体使用懒加载并控制首屏资源体积；页面缓存由 `routeRules` 显式声明，按语言或会话区分的响应必须设置 `Vary`；以 Core Web Vitals 为性能目标。
- 响应式：参照响应式网页设计（Responsive Web Design）与移动优先（Mobile-First）；断点、触控目标与安全区域要求见下方「多端响应式设计规范（强制）」。

### 文件结构（File Structure）

- 约定优于配置（Convention over Configuration）：遵循 Nuxt 4 目录约定（`app/`、`server/`），文件放置与命名服从框架自动导入规则，不另造平行结构。
- 组织方式：以按类型分组（Type-based）为主——`components/`、`composables/`、`stores/`、`utils/`、`types/` 各司其职；仅当某业务域（如 CSTAR、多模态）覆盖多个上述类型且被多页面复用时，才在该域内部按功能分组（Feature-based）就近聚合；同一层级不得混用两种分组方式。
- 命名规范：目录与文件使用 kebab-case，Vue 组件使用 PascalCase，store 以功能域命名；模块入口以 `index.ts` 作为桶文件（barrel file）统一导出。
- 模块化与边界：参照领域驱动设计（DDD）的限界上下文（Bounded Context）划分模块边界，模块内高内聚、模块间低耦合；类型集中于 `app/types/`（自动导入），运行时校验使用 `zod`。
- 配置管理：参照十二要素应用（12-Factor App），配置经环境变量与 `runtimeConfig` 提供，代码与配置严格分离。

## 提示词工程

- 目录分工：`app/assets/prompts/` 存放可复用的基础模板（按业务域分目录），`app/assets/custom/` 存放面向用户的定制输出模板；二者经 `import.meta.glob` 加载（见 `app/utils/prompts.ts`）。
- 模板约定：可变部分使用占位符注入，不拼接整段提示词；要求结构化输出的模板必须配套 `zod` schema 校验，流式输出用 `partial-json` 增量解析。
- 变更约束：提示词即行为，修改后必须在对应 CSTAR / 多模态流程做一次端到端验证。
- 统一格式：国际无强制标准，事实依据为 Anthropic、OpenAI、Google 官方文档共识——用一致的分区隔离指令、上下文、示例与输出格式。生成类提示词必须按序包含 `# Role`（身份）、`# Task`（任务与完成标准，用肯定句）、`# Context`（动态数据置于 `<input>…</input>`，与指令隔离）、`# Constraints`（规则正向表述）、`# Output Format`（输出结构，JSON 字段引用 `app/types/` 的 zod schema）；`# Examples`（2–5 个、覆盖边界、格式一致）推荐。项目固定用 Markdown 二级标题分区，同一模板内不得混用 XML 标签。
- 编排要点：长材料前置、问题后置，缓解 Lost in the Middle；稳定指令与动态输入分离以利于 prompt caching；结构化输出优先 Structured Outputs（JSON Schema + `strict: true`），schema 未覆盖的业务规则由代码二次校验。
- 迁移策略：新增模板必须采用本节格式；存量模板按业务域分批迁移，迁移前以现状为准。具体模板以 `app/assets/prompts/` 下的文件为准。

## 环境变量

- `nuxt.config.ts` 的 `runtimeConfig` 键：`shushengApiKey`、`zhipuApiKey`、`openrouterApiKey`、`longcatApiKey`、`agnesApiKey`、`giteeApiKey`、`xiaomiApiKey`、`githubApiToken`、`makersModelsKey`、`teacherPassword`、`adminPassword`。
- `.env` 中其他第三方 Key 仅作为环境变量使用。

## UI 规范

- 优先使用 Nuxt UI v4 组件（UButton、UInput 等），避免自行封装基础 UI。
- 遵循 frontend-design：风格鲜明，避免通用 AI 审美，注重排版、色彩、动效与空间构图。
- 桌面端与移动端均需适配，使用 Tailwind 响应式前缀；表单移动端纵向、桌面端横向。
- 输入控件使用 `size="lg"` 或 `size="xl"`；使用 Nuxt UI 语义色（`text-muted`、`bg-elevated`、`border-default`）。
- 技能分工：ui-ux-pro-max 检索设计决策 → frontend-design 确定美学方向 → nuxt-ui 落地实现；技能冲突按「规范适用规则」处理。

### 多端响应式设计规范（强制）

所有页面与组件必须兼顾桌面端（desktop）与移动端（mobile），不得只针对单一视口设计。

- 移动优先（mobile-first）：先写移动端基础样式，再用 Tailwind 响应式前缀（`sm:`、`md:`、`lg:`、`xl:`）逐档增强；断点为 `sm` 640px、`md` 768px、`lg` 1024px、`xl` 1280px。
- 布局适配：桌面端可用侧边栏（UDashboardGroup + 侧边栏）与多栏网格，移动端改为单栏（`flex-col`/`grid-cols-1`），导航折叠为抽屉（UDrawer/USlideover）或底部导航；表格移动端改为横向滚动（`overflow-x-auto`）或卡片化，避免撑破容器。
- 触控与间距：移动端可点击元素触控目标不小于 44×44px，按钮与输入框之间保留充足间距；正文不小于 16px，以防 iOS Safari 自动缩放。
- 防溢出：图片/媒体使用 `max-w-full` 与 `object-contain`，长文本与链接使用 `break-words`/`truncate`，页面根容器不产生横向滚动条。
- 表单适配：移动端纵向堆叠、桌面端横向排列，输入控件统一使用 `size="lg"` 或 `size="xl"`。
- 安全区域：全屏或贴边布局需兼容刘海屏，使用 `env(safe-area-inset-*)`（如 `pb-[env(safe-area-inset-bottom)]`）。
- 交付前验证：改动视图代码后，必须在桌面与移动两种视口下检查排版、可读性与交互，确认无溢出、无遮挡、无不可用控件。

## 关键配置约束

以下为已出现过的问题，改动前必须确认约束仍然成立（见 `nuxt.config.ts`）。

- `@edgeone/pages-blob` 必须留在 `nitro.externals.inline`，否则 EdgeOne 函数运行时报 `Missing deployCredential`。
- 首页 `routeRules` 的 `Vary: Accept-Language, Cookie` 不得删除，否则 CDN 会把首个用户的语言缓存分发给其他用户。
- 语言检测使用 `detectBrowserLanguage`（cookie 键 `i18n_redirected`）；调整 i18n 策略时须同时检查 cookie 记忆与回退语言。

## 代码规范

- Prettier：无分号、单引号、120 字符行宽、`prettier-plugin-tailwindcss`。
- ESLint 继承 `.nuxt/eslint.config.mjs`；VSCode 保存时自动格式化并执行 ESLint 修复。
- 依赖与协作：依赖统一用 pnpm 管理并提交 `pnpm-lock.yaml`；提交信息推荐 Conventional Commits；PR 合并前须通过 lint 与构建，并同步更新受影响的文档章节。
- 大模型通信统一使用 `ai` SDK，以 `node_modules/ai/docs/` 或 ai-sdk.dev 文档为准。

## 部署

- 部署至 EdgeOne 无服务器环境，产物为 `.output/`，运行时为 Node.js `24.11.0`。
- 使用 `pnpm edgeone` 或 `pnpm build` 构建。
