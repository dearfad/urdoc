import { createEdgeOnePgUserStore } from './drivers/edgeone-pg'

// 学生记录，字段与 public.students 表对应
export interface StudentRecord {
  id: number
  name: string
  student_number: string
}

// 按业务语义定义存储接口：上层只依赖学生查询，不接触具体数据库 SDK
// 教师密码由环境变量校验，不需要数据库账号，因此不再提供账号查询
export interface UserStore {
  findStudent(name: string, studentNumber: string): Promise<StudentRecord | null>
}

// 驱动工厂：当前固定使用 EdgeOne PG，换库时只需替换这里的实现
export function getUserStore(): UserStore {
  return createEdgeOnePgUserStore()
}
