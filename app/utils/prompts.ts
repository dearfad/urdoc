const promptCache = import.meta.glob('~/assets/prompts/**/*.md', {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>

// 提示词模板支持语言后缀：<type>/<task>.<lang>.md；无后缀文件作为中文基础模板
// 不加 ^ 锚点：import.meta.glob 的键以 / 或 ~/ 开头，需匹配路径尾部
const PROMPT_KEY_RE = /assets\/prompts\/(?<type>\w+)\/(?<task>\w+)(?:\.(?<lang>zh|en))?\.md$/

export function getAvailablePrompts(): Record<string, string[]> {
  const map: Record<string, string[]> = {}
  for (const p in promptCache) {
    const normalized = p.replace(/\\/g, '/')
    const match = normalized.match(PROMPT_KEY_RE)
    if (!match) continue
    const type = match.groups?.type ?? ''
    const task = match.groups?.task ?? ''
    const list = (map[type] ??= [])
    if (!list.includes(task)) list.push(task)
  }
  return map
}

export async function getPrompt(
  type: string,
  task: string,
  caseContent?: any,
  language?: string,
): Promise<string> {
  // 优先按界面语言选择模板，未提供对应语言文件时回退无后缀的基础模板
  const suffix = language ? `.${language}` : ''
  let path = ''
  for (const p in promptCache) {
    if (p.replace(/\\/g, '/').endsWith(`assets/prompts/${type}/${task}${suffix}.md`)) {
      path = p
      break
    }
  }
  if (!path && suffix) {
    for (const p in promptCache) {
      if (p.replace(/\\/g, '/').endsWith(`assets/prompts/${type}/${task}.md`)) {
        path = p
        break
      }
    }
  }
  if (!path) return ''
  const loader = promptCache[path]
  if (!loader) return ''
  let prompt = await loader()
  if (type === 'act' && caseContent) {
    prompt += `\n\n病例内容：${JSON.stringify(caseContent)}`
  }
  return prompt
}
