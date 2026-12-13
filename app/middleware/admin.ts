// 管理页客户端守卫：仅管理员可进入，其余情况回到账户页
// 真正的安全边界在服务端（server/api/admin/students.get.ts 使用 requireUserSession + role 校验），这里仅避免无权限用户看到入口
export default defineNuxtRouteMiddleware(() => {
  const { loggedIn, session } = useUserSession()
  const localePath = useLocalePath()

  if (!loggedIn.value || !canAccessAdmin(session.value?.user?.role)) {
    return navigateTo(localePath('/user'))
  }
})
