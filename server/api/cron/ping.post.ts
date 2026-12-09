// 用于验证 EdgeOne 定时任务是否正常触发的最小接口
export default defineEventHandler(() => {
  const at = new Date().toISOString()
  console.log(`[cron-test] ${at}`)
  return { ok: true, at }
})
