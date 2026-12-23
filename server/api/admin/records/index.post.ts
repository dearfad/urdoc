import { recordCreateSchema } from '~/types/admin'
import { createPgClient } from '../../../utils/pg'
import {
  parseRecordBody,
  requireRecordAdmin,
  throwRecordsDbError,
  toAdminRecord,
  type RecordRow,
} from '../../../utils/admin-records'

// 管理页新增记录：服务端强制校验管理员身份
export default defineEventHandler(async (event) => {
  await requireRecordAdmin(event)
  const input = parseRecordBody(recordCreateSchema, await readBody(event))

  const payload = { data: input.data ?? {}, public: input.public ?? false, language: input.language ?? 'zh-CN' }
  const { data, error } = await createPgClient()
    .from('records')
    .insert(payload)
    .select('id, data, public, language')
    .single()

  if (error) throwRecordsDbError(error)

  setResponseStatus(event, 201)
  return { record: toAdminRecord(data as RecordRow) }
})
