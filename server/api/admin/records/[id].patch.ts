import { recordUpdateSchema } from '~/types/admin'
import { createPgClient } from '../../../utils/pg'
import {
  parseRecordBody,
  parseRecordId,
  requireRecordAdmin,
  throwRecordsDbError,
  toAdminRecord,
  type RecordRow,
} from '../../../utils/admin-records'

// 管理页修改记录：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireRecordAdmin(event)
  const id = parseRecordId(event)
  const input = parseRecordBody(recordUpdateSchema, await readBody(event))

  const payload: { data?: unknown; public?: boolean } = {}
  if (input.data !== undefined) payload.data = input.data
  if (input.public !== undefined) payload.public = input.public

  const { data, error } = await createPgClient()
    .from('records')
    .update(payload)
    .eq('id', id)
    .select('id, data, public')
    .maybeSingle()

  if (error) throwRecordsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `记录 #${id} 不存在，无法更新` })

  return { record: toAdminRecord(data as RecordRow) }
})
