import { createPgClient } from '../../../utils/pg'
import { requireRecordAdmin, throwRecordsDbError, toAdminRecord, type RecordRow } from '../../../utils/admin-records'

// 管理页记录列表：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireRecordAdmin(event)

  const { data, error } = await createPgClient()
    .from('records')
    .select('id, data, public, language')
    .order('id', { ascending: true })

  if (error) throwRecordsDbError(error)

  const records = ((data ?? []) as RecordRow[]).map(toAdminRecord)
  return { records }
})
