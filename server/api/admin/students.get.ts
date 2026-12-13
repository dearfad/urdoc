import { createPgClient } from '../../utils/pg'
import {
  requireAdmin,
  throwStudentsDbError,
  toAdminStudent,
  type StudentRow,
} from '../../utils/admin-students'

// 管理页学生列表：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const { data, error } = await createPgClient()
    .from('students')
    .select('id, name, student_number, data')
    .order('id', { ascending: true })

  if (error) throwStudentsDbError(error)

  const students = ((data ?? []) as StudentRow[]).map(toAdminStudent)
  return { students }
})
