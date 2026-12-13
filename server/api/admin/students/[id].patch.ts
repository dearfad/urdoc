import { studentUpdateSchema } from '~/types/admin'
import { createPgClient } from '../../../utils/pg'
import {
  parseStudentBody,
  parseStudentId,
  requireAdmin,
  throwStudentsDbError,
  toAdminStudent,
  type StudentRow,
} from '../../../utils/admin-students'

// 管理页修改学生：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = parseStudentId(event)
  const input = parseStudentBody(studentUpdateSchema, await readBody(event))

  const patch: { name?: string; student_number?: string; data?: Record<string, unknown> } = {}
  if (input.name !== undefined) patch.name = input.name
  if (input.studentNumber !== undefined) patch.student_number = input.studentNumber
  if (input.data !== undefined) patch.data = input.data

  const { data, error } = await createPgClient()
    .from('students')
    .update(patch)
    .eq('id', id)
    .select('id, name, student_number, data')
    .maybeSingle()

  if (error) throwStudentsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `学生 #${id} 不存在，无法更新` })

  return { student: toAdminStudent(data as StudentRow) }
})
