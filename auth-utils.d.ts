// 扩展 nuxt-auth-utils 的会话用户模型：仅学生与教师两种角色
// 学生登录携带 studentNumber；教师仅凭环境变量密码登录，不保存账号
export type LoginRole = 'student' | 'teacher'

declare module '#auth-utils' {
  interface User {
    id: number
    name: string
    role: LoginRole
    studentNumber?: string
  }
}
