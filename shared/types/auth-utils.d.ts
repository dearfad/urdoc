// 扩展 nuxt-auth-utils 的会话用户模型：学生、教师、管理员三种角色
// 学生登录携带 studentNumber；教师与管理员仅凭环境变量密码登录，不保存账号
// 教师与管理员拥有相同的管理权限
export type LoginRole = 'student' | 'teacher' | 'admin'

declare module '#auth-utils' {
  interface User {
    id: number
    name: string
    role: LoginRole
    studentNumber?: string
  }
}
