import { createPgClient } from '../../utils/pg'

// 管理页学生列表：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event, { status: 401, message: '请先登录' })
  if (user.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: '仅管理员可以查看学生列表' })
  }

  const { data, error } = await createPgClient()
    .from('students')
    .select('id, name, student_number')
    .order('id', { ascending: true })

  if (error) {
    throw createError({
      statusCode: 500,
      statusMessage:
        error.code === '42P01'
          ? '学生表 students 不存在，请先在 EdgeOne 控制台执行 003_students_pg.sql'
          : error.message,
    })
  }

  const students = ((data ?? []) as { id: number | string; name: string; student_number: string }[]).map(
    (row) => ({
      id: Number(row.id) || 0,
      name: row.name,
      studentNumber: row.student_number,
    }),
  )

  return { students }
})
