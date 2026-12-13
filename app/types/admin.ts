// 管理后台数据库保活状态，供服务端接口与页面共用
// pingedAt 为 keepalive 表最后一次写入时间，null 表示尚无保活记录
export interface DbKeepaliveStatus {
  pingedAt: string | null
  checkedAt: string
}
