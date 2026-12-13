import { pingKeepalive } from '../../utils/keepalive'

// 定时任务：真正访问数据库并更新 keepalive 记录，避免单纯健康检查不算数据库请求
export default defineEventHandler(() => pingKeepalive())
