import type { StudentRecord, UserStore } from '../user-store'
import { createPgClient } from '../../utils/pg'

// 把 Data API 的错误转换为可读的服务端错误
function throwDbError(error: { message: string; code?: string }): never {
  if (error.code === '42P01') {
    throw createError({
      statusCode: 500,
      statusMessage: '学生表 students 不存在，请先在 EdgeOne 控制台执行 003_students_pg.sql',
    })
  }
  throw createError({ statusCode: 500, statusMessage: error.message })
}

// EdgeOne Makers PostgreSQL 实现：通过 Data API 查询 public.students
export function createEdgeOnePgUserStore(): UserStore {
  return {
    async findStudent(name, studentNumber) {
      const { data, error } = await createPgClient()
        .from('students')
        .select('id, name, student_number')
        .eq('name', name)
        .eq('student_number', studentNumber)
        .maybeSingle()

      if (error) throwDbError(error)
      return (data as StudentRecord | null) ?? null
    },
  }
}
