import { createPgClient } from '../../../utils/pg'
import {
  parseRecordId,
  removeRecordBlobs,
  requireRecordAdmin,
  throwRecordsDbError,
  toAdminRecord,
  type RecordRow,
} from '../../../utils/admin-records'

// 管理页删除记录：服务端强制校验管理员身份，并清理对应头像与歌曲对象
export default defineEventHandler(async (event) => {
  await requireRecordAdmin(event)
  const id = parseRecordId(event)

  const { data, error } = await createPgClient()
    .from('records')
    .delete()
    .eq('id', id)
    .select('id, data, public')
    .maybeSingle()

  if (error) throwRecordsDbError(error)
  if (!data) throw createError({ statusCode: 404, message: `记录 #${id} 不存在，无法删除` })

  await removeRecordBlobs(id)

  return { record: toAdminRecord(data as RecordRow) }
})
