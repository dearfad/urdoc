> [!WARNING]
> 本页面由 AI 自动生成，尚未经过人工审核，内容可能会有改动或删除；审核完成后将移除此提示。

# PostgreSQL

本文记录 EdgeOne Makers 免费版 PostgreSQL 的容量与闲置限制，以及本项目当前的使用状态和容量估算。官方说明见 [数据库管理：管理与限制](https://makers.edgeone.link/document/postgresql-management-and-limitations)。

## 套餐配额与限制

| 项目                 | 免费版                          | 专业版                    |
| -------------------- | ------------------------------- | ------------------------- |
| 单工作空间数据库数量 | 2 个                            | 默认 2 个，可提交工单扩展 |
| 单库存储             | 100 MB                          | 默认 8 GB，可提交工单扩容 |
| 闲置暂停             | 连续 7 天无数据库请求后自动暂停 | 不会因闲置自动暂停        |

Beta 阶段暂不收费，各套餐按上述配额提供服务。

其他相关限制：

- Data API 只开放 `public` 模式下的表和函数，不提供 `postgres://` 直连地址。
- 数据库达到单库 100 MB 上限后自动转为只读，读取不受影响，Data API 写入返回 HTTP 429（`DATABASE_STORAGE_FULL`）。
- 需要单独执行 `TRUNCATE` 或 `DROP` 才能立即释放空间；`DELETE` 只标记删除，不会立即释放磁盘空间。空间回到上限以下约 5 分钟后恢复写入。
- 免费版数据库连续 7 天无数据库请求时自动暂停，数据会先备份，然后销毁原库，项目绑定关系保留。可在控制台点击“恢复数据库”从备份重建；数据量越大耗时越长。
- 专业版和商业版不会因闲置自动暂停。

## 本项目当前状态

当前项目**没有把完整 record 写入 PostgreSQL**：

- `app/stores/record.ts:28-48` 中的 8 个步骤数据由 Pinia store 持有，并通过 `pinia-plugin-unstorage` 保存到浏览器 `localStorage`。
- `app/pages/settings/index.vue:464` 按 5 MB 计算本地存储配额。
- `server/api/auth/login.post.ts` 的学生登录已改用 PostgreSQL 的 `public.students` 表，教师密码由服务端环境变量 `NUXT_TEACHER_PASSWORD` 校验，管理员登录已取消。
- 学生表建表脚本见 `server/db/migrations/003_students_pg.sql`，需在 EdgeOne 控制台 SQL 编辑器执行。
- 已添加的 PostgreSQL 保活接口只执行一次轻量写入（`pinged_at` 更新时间戳），用于防止免费版数据库因闲置暂停，不代表 record 已落库。

因此，下文的容量估算用于评估未来把 record 迁移到 PostgreSQL 后的空间需求。

## 单条 record 容量估算

一条完整 record 包含 `record` 本身及 `case`、`story`、`test`、`act`、`rate`、`image`、`video`、`audio` 8 个步骤的数据（`app/stores/record.ts:28-48`）。体积主要由以下字段决定：

| 数据类别                   | 典型大小       | 说明                                              |
| -------------------------- | -------------- | ------------------------------------------------- |
| `record` 元数据与内容签名  | 1–5 KB         | 顺序和 8 个步骤的内容指纹                         |
| 病例、故事、考核、评价文本 | 30–150 KB      | 包括 reasoning 与 verify 全文时偏大               |
| 互动实践对话与测验         | 10–200 KB+     | 对话轮数没有硬上限                                |
| 图片提示词与远程 URL       | 2–20 KB        | `app/stores/image.ts:107-130` 刻意不持久化 base64 |
| 视频远程 URL               | 小于 1 KB      | `app/stores/video.ts:27-31`                       |
| 音频缓存                   | 视实现方式而定 | 以远程 URL 保存时很小；以 base64 保存时可达数 MB  |

代码中的 `SECTION_LIMIT = 3000`（`app/utils/recordContent.ts:74`）和 `DEFAULT_TOTAL_LIMIT = 12000`（`app/utils/context.ts:14`）只限制生成提示词时的上下文长度，**不是存储上限**。模型输出和对话轮数没有统一的硬限制，因此单条 record 的体积只能估算，不能给出固定值。

### 推荐估算值

| 场景                                    |      单条估算 | 100 MB 理论可存 | 预留 20%–30% 后 |
| --------------------------------------- | ------------: | --------------: | --------------: |
| 纯文本/JSON + 远程 URL，少推理          |     50–100 KB | 约 1000–2000 条 |  约 800–1600 条 |
| 完整文本 + reasoning + verify，典型情况 |    100–300 KB |  约 330–1000 条 |   约 300–800 条 |
| 长输出、多轮互动实践                    |     约 500 KB |       约 200 条 |       约 160 条 |
| 含 base64 音频                          | 约 1–10 MB/条 |    约 10–100 条 |      约 8–80 条 |

音频是当前最大的风险点：

- `app/composables/useAudioApi.ts:40-43` 在接口返回 base64 时，会把完整 data URL 写入 `url`，同时保留 `base64` 字段；
- `app/stores/audio.ts:15` 会将这条缓存写入 store；
- 因此同一段音频可能存两份 base64，体积约增加一倍。

若把完整 record 写入 PostgreSQL，建议只保存音频 URL、图片 URL 和视频 URL，不保存 base64 或二进制媒体；媒体文件应放入 Blob 存储。

## 免费版闲置暂停与保活

免费版没有可以关闭自动暂停的开关。避免暂停的方式是保证每 7 天内至少有一次真正的数据库请求；单纯访问网站首页或只返回 200 的健康检查接口不算。

推荐在 EdgeOne Makers 中使用定时任务和云函数每天访问一次数据库。

### 1. 创建保活表

在 EdgeOne 控制台 PostgreSQL 的 SQL 编辑器执行：

```sql
CREATE TABLE IF NOT EXISTS public.keepalive (
  id smallint PRIMARY KEY DEFAULT 1,
  pinged_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.keepalive (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;
```

### 2. 保活接口

本项目已添加 `server/api/cron/pg-keepalive.post.ts`，使用服务端私钥访问 Data API，并对 `keepalive` 执行一次真实写入（更新 `pinged_at`）：

```ts
import { createClient } from '@edgeone/makers-pg'

export default defineEventHandler(async () => {
  const url = process.env.MY_PG_URL
  const secretKey = process.env.MY_PG_SECRET_KEY

  if (!url || !secretKey) {
    throw createError({
      statusCode: 500,
      statusMessage: 'PostgreSQL 环境变量未配置',
    })
  }

  const db = createClient(url, secretKey)

  const at = new Date().toISOString()

  // 真正访问数据库，单纯返回 200 的健康检查不算数据库请求
  // 同时把 pinged_at 更新为本次访问时间，作为最后一次保活记录
  const { data, error } = await db.from('keepalive').upsert({ id: 1, pinged_at: at }).select('id, pinged_at')

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage: error.message,
    })
  }

  const rows = (data as { id: number; pinged_at: string }[] | null)?.length ?? 0

  return {
    ok: true,
    at,
    pingedAt: at,
    rows,
  }
})
```

`MY_PG` 是数据库绑定项目时的默认变量前缀。如已修改前缀，需要同步修改接口中的环境变量名。私钥 `MY_PG_SECRET_KEY` 只能在服务端使用，不能下发到浏览器或提交到代码仓库。

### 3. 定时任务

`edgeone.json` 中已配置：

```json
{
  "schedules": [
    {
      "name": "pg-keepalive",
      "cron": "0 2 * * *",
      "path": "/api/cron/pg-keepalive",
      "method": "POST",
      "timezone": "Asia/Shanghai"
    }
  ]
}
```

该任务每天北京时间 02:00 触发一次保活写入。EdgeOne 的 cron 使用 5 段表达式，不支持秒级；实际触发时间可能有秒级偏差。

### 4. 部署与验证

绑定数据库、修改变量前缀或调整定时任务后，都需要重新部署项目才会生效。

验证方式：

```bash
curl -X POST https://<项目域名>/api/cron/pg-keepalive
```

正常响应类似：

```json
{
  "ok": true,
  "at": "2026-12-08T00:00:00.000Z",
  "pingedAt": "2026-12-08T00:00:00.000Z",
  "rows": 1
}
```

也可以在 EdgeOne 控制台的日志分析中查看 `/api/cron/pg-keepalive` 的定时调用记录。如果数据库已经被暂停，先在控制台恢复数据库，再依靠定时任务防止再次暂停。

## 实践建议

- 只把文本、JSON 和远程媒体 URL 写入 PostgreSQL；图片、音频、视频等文件放入 Blob 存储。
- 控制 `reasoning`、`verifyReasoning` 和互动对话的最大长度，避免单个 record 无限增长。
- 每个免费版数据库都要单独保活；如果绑定了第二个数据库，需要额外查询该数据库。
- 生产环境应优先考虑专业版，避免免费版暂停规则、100 MB 容量上限和闲置恢复时间影响服务可用性。
