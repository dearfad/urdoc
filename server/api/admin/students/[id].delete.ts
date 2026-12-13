import { createPgClient } from '../../../utils/pg'
import {
  parseStudentId,
  requireAdmin,
  throwStudentsDbError,
  toAdminStudent,
  type StudentRow,
} from '../../../utils/admin-students'

// 管理页删除学生：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseStudentId(event)

  const { data, error } = await createPgClient()
    .from('students')
    .delete()
    .eq('id', id)
    .select('id, name, student_number, data')
    .maybeSingle()

  if (error) throwStudentsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `学生 #${id} 不存在，无法删除` })

  return { student: toAdminStudent(data as StudentRow) }
})
