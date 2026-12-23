import type { RecordLanguage } from '~/types/admin'
import type { SavedRecord } from '~/types/record'

// 将已保存的中文/英文记录整体转换为另一语言的新记录（原记录保持不变）
export function useRecordConversion() {
  const record = useRecordStore()
  const caseStore = useCaseStore()
  const storyStore = useStoryStore()
  const testStore = useTestStore()

  async function convertRecord(row: SavedRecord, target: RecordLanguage) {
    const sourceLanguage = row.language ?? 'zh-CN'
    if (sourceLanguage === target) {
      throw new Error('源记录与目标语言相同，无需转换')
    }
    if (!record.applySavedRecord(row)) {
      throw new Error('该记录没有可转换的内容')
    }
    // 转为新记录，避免覆盖原语言记录
    record.setId(0)
    record.language = target

    const data = row.data
    if (data?.case?.content) await caseStore.translate(data.case.content, target)
    if (data?.story?.content) await storyStore.translateSection('story', data.story.content, target)
    if (data?.story?.conversation) await storyStore.translateSection('conversation', data.story.conversation, target)
    if (data?.story?.discussion) await storyStore.translateSection('discussion', data.story.discussion, target)
    if (data?.story?.comment) await storyStore.translateSection('comment', data.story.comment, target)
    if (data?.test?.content) await testStore.translate(data.test.content, target)
  }

  return { convertRecord }
}
