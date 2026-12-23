import { createPgClient } from '../../../utils/pg'
import {
  parseRecordId,
  requireRecordAdmin,
  throwRecordsDbError,
  toAdminRecord,
  type RecordRow,
} from '../../../utils/admin-records'

// 管理页记录详情：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireRecordAdmin(event)
  const id = parseRecordId(event)

  const { data, error } = await createPgClient()
    .from('records')
    .select('id, data, public, language')
    .eq('id', id)
    .maybeSingle()

  if (error) throwRecordsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `记录 #${id} 不存在` })

  return { record: toAdminRecord(data as RecordRow) }
})
