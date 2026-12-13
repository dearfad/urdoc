// 设置页客户端守卫：学生不可进入，未登录访客与教师/管理员可访问
export default defineNuxtRouteMiddleware(() => {
  const { session } = useUserSession()
  const localePath = useLocalePath()

  if (!canAccessSettings(session.value?.user?.role)) {
    return navigateTo(localePath('/user'))
  }
})
