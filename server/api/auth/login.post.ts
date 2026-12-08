import { z } from 'zod'
import { getUserStore } from '../../db/user-store'

// 两种登录方式：学生凭姓名 + 学号，教师仅凭环境变量密码
const loginSchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('student'),
    name: z.string().trim().min(1, '请输入姓名'),
    studentNumber: z.string().trim().min(1, '请输入学号'),
  }),
  z.object({
    role: z.literal('teacher'),
    password: z.string().min(1, '请输入密码'),
  }),
])

export default defineEventHandler(async (event) => {
  const parsed = loginSchema.safeParse(await readBody(event))
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      message: parsed.error.issues[0]?.message || '请求参数不正确',
    })
  }
  const body = parsed.data

  // 学生登录：姓名 + 学号精确匹配，免密
  if (body.role === 'student') {
    const row = await getUserStore().findStudent(body.name, body.studentNumber)

    if (!row) {
      throw createError({
        statusCode: 401,
        message: '姓名或学号不正确',
      })
    }

    await setUserSession(event, {
      user: {
        id: Number(row.id),
        name: row.name,
        role: 'student',
        studentNumber: row.student_number,
      },
    })

    return { success: true }
  }

  // 教师登录：密码来自服务端环境变量，不查数据库
  const teacherPassword = useRuntimeConfig(event).teacherPassword
  if (!teacherPassword) {
    throw createError({
      statusCode: 503,
      message: '教师登录密码未配置，请检查 NUXT_TEACHER_PASSWORD',
    })
  }

  if (body.password !== teacherPassword) {
    throw createError({
      statusCode: 401,
      message: '密码错误',
    })
  }

  await setUserSession(event, {
    user: {
      id: 0,
      name: '教师',
      role: 'teacher',
    },
  })

  return { success: true }
})
