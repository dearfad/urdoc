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

  const { data, error } = await createPgClient()
    .from('records')
    .update({ data: input.data })
    .eq('id', id)
    .select('id, data')
    .maybeSingle()

  if (error) throwRecordsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `记录 #${id} 不存在，无法更新` })

  return { record: toAdminRecord(data as RecordRow) }
})
