import { createPgClient } from '../../../utils/pg'
import {
  parseStudentId,
  requireAdmin,
  throwStudentsDbError,
  toAdminStudent,
  type StudentRow,
} from '../../../utils/admin-students'

// 管理页学生详情：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseStudentId(event)

  const { data, error } = await createPgClient()
    .from('students')
    .select('id, name, student_number, data')
    .eq('id', id)
    .maybeSingle()

  if (error) throwStudentsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `学生 #${id} 不存在` })

  return { student: toAdminStudent(data as StudentRow) }
})
