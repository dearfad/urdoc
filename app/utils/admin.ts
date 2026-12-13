// 角色访问判定：与服务端 requireUserSession + role 校验保持一致
// 管理后台仅管理员；设置页对未登录访客、教师与管理员开放，仅学生不可进入
//（保存记录的权限仍为教师/管理员，见 server/api/records/index.post.ts）
export function canAccessAdmin(role?: string): boolean {
  return role === 'admin'
}

export function canAccessSettings(role?: string): boolean {
  return role !== 'student'
}
