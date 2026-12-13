import { studentCreateSchema } from '~/types/admin'
import { createPgClient } from '../../utils/pg'
import {
  parseStudentBody,
  requireAdmin,
  throwStudentsDbError,
  toAdminStudent,
  type StudentRow,
} from '../../utils/admin-students'

// 管理页新增学生：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const input = parseStudentBody(studentCreateSchema, await readBody(event))

  const payload: { name: string; student_number: string; data?: Record<string, unknown> } = {
    name: input.name,
    student_number: input.studentNumber,
  }
  if (input.data !== undefined) payload.data = input.data

  const { data, error } = await createPgClient()
    .from('students')
    .insert(payload)
    .select('id, name, student_number, data')
    .single()

  if (error) throwStudentsDbError(error)

  setResponseStatus(event, 201)
  return { student: toAdminStudent(data as StudentRow) }
})
