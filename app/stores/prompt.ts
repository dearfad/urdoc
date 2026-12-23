import { getLanguageDirective, resolveRecordLanguage, toRecordLanguage } from '~/utils/locale'
import { getPrompt } from '~/utils/prompts'

const VERSION = '2026-12-23a'

export const usePromptStore = defineStore('prompt', () => {
  const version = ref(VERSION)
  syncStoreVersion(VERSION, 'pinia:prompt')

  const customPrompts = ref<Record<string, string>>({})

  // 所有生成入口共用的系统提示词：基础模板（或用户自定义）+ 当前界面语言约束
  async function getEffectivePrompt(type: string, task: string): Promise<string> {
    const key = `${type}/${task}`
    const base = customPrompts.value[key] || (await getPrompt(type, task, undefined, promptLanguage()))
    const directive = getLanguageDirective(resolveRecordLanguage(), type)
    return base ? `${base}\n\n${directive}` : directive
  }

  // 当前记录语言对应的提示词模板语言代码（zh / en），供模板加载与界面显示保持一致
  function promptLanguage(): 'zh' | 'en' {
    return toRecordLanguage(resolveRecordLanguage()) === 'en-US' ? 'en' : 'zh'
  }

  // 获取系统内置模板（不含用户自定义与语言约束），供设置界面预览
  async function getTemplate(type: string, task: string): Promise<string> {
    return getPrompt(type, task, undefined, promptLanguage())
  }

  function setPrompt(type: string, task: string, content: string) {
    const key = `${type}/${task}`
    customPrompts.value[key] = content
  }

  function resetPrompt(type: string, task: string) {
    const key = `${type}/${task}`
    delete customPrompts.value[key]
  }

  function isCustom(type: string, task: string): boolean {
    const key = `${type}/${task}`
    return key in customPrompts.value
  }

  return {
    version,
    customPrompts,
    getEffectivePrompt,
    getTemplate,
    setPrompt,
    resetPrompt,
    isCustom,
  }
})
