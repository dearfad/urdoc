import { createPgClient, parseJsonb } from '../../utils/pg'

// 列出 records 表中的全部记录，供读取弹窗选择
export default defineEventHandler(async () => {
  const { data, error } = await createPgClient()
    .from('records')
    .select('id, data')
    .order('id', { ascending: false })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage:
        error.code === '42P01'
          ? '记录表 records 不存在，请先在 EdgeOne 控制台执行 003_records_pg.sql'
          : error.message,
    })
  }

  // bigint 经 Data API 可能返回字符串，统一转为数字供前端比较
  const records = ((data ?? []) as { id: number | string; data: unknown }[]).map((row) => ({
    id: Number(row.id) || 0,
    data: parseJsonb(row.data),
  }))

  return { records }
})
