import type { ComarkPlugin, ElementNode, Node } from '@comark/vue'

/**
 * 逐句功能标注指南的参考文献元数据。
 * 键为正文中的脚注编号（[^n]），url 指向原文，abstract 用于条目展开后显示。
 */
export interface DocReferenceMeta {
  url: string
  abstract: string
}

export const labelGuideReferences: Record<string, DocReferenceMeta> = {
  '1': {
    url: 'https://www.perseus.tufts.edu/hopper/text?doc=Aristot.+Rh.+1.2',
    abstract:
      '《修辞学》第一卷第二章把修辞术界定为“在任何问题上发现可行说服手段的能力”，并把由言说产生的说服方式分为三类：依说话者品格（ethos）、依听众情感状态（pathos）、依言说本身的证明或表面证明（logos）。本章强调，品格带来的可信性必须经由言说本身建立，而非依赖发言前既有的名声。',
  },
  '2': {
    url: 'https://www.cambridge.org/core/product/identifier/9780511840005/type/book',
    abstract:
      '图尔敏反对以形式三段论作为一切领域论证的统一范本，主张论证规范具有领域依赖性。书中提出由主张（claim）、资料（data）、保证（warrant）、支撑（backing）、限定词（qualifier）与反驳（rebuttal）构成的论证布局，其中保证是把资料连接到主张的“许可证”，也是日常论证里最常被省略、最容易让读者卡住的一环。',
  },
  '3': {
    url: 'https://www.cambridgebookshop.co.uk/products/genre-analysis',
    abstract:
      '《体裁分析：学术与研究情境中的英语》把体裁视角引入专门用途英语教学，主张语言变体研究应从“语域”转向“体裁”。书中基于研究论文引言提出 CARS（创建研究空间）模型：确立领域、设置空位、占领空位三个语步，揭示了学术写作中“先领域、再缺口、后贡献”的可预期顺序。',
  },
  '4': {
    url: 'https://cibo.hk/zh-CN/notes/_%E4%BD%A0%E7%9A%84%E8%AE%BA%E6%96%87%E5%8F%AA%E6%9C%89%E4%BA%94%E5%8F%A5%E6%98%AF%E6%89%BF%E9%87%8D%E7%9A%84___%E6%89%BF%E9%87%8D%E5%8F%A5%E5%AE%A1%E8%AE%A1_%E4%B8%BA%E4%BB%80%E4%B9%88_%E8%AF%B7%E8%A1%A5%E5%85%852_1795982354_698343',
    abstract:
      '这篇个人实践笔记把承重句谱系追溯到图尔敏的 warrant：承重句等于 warrant 加上一旦为假就必须撤回主张的 grounds。作者指出 IMRaD 叙事顺序把 warrant 压进方法从句、系统性降权，并提出“承重率”作为一种可数诊断；最难抓的“缺省承重”是从未被写出的前提。作者明确标注经验阈值属自述，非文献结论。',
  },
  '5': {
    url: 'https://github.com/echoleesong/claude-skills-plugin/blob/main/skills/academic-paper/references/writing_judgment_framework.md',
    abstract:
      '该文档给出以判断启发式补足流程清单的写作框架：段落的 Clarity Test（删掉这段论证是否断裂）区分承重段、支撑段与可删段；“读者之旅”四问检查结构导航、研究问题关联、本部分要点与过渡逻辑。文中还给出学科声音、“So What”层级与修订决策矩阵，提醒 AI 生成文本常因平均用力而通不过清晰度测试。',
  },
}

/**
 * 在 footnotes 插件生成脚注列表之后运行：
 * 为每条文献注入原文链接与摘要，并去掉默认的回链箭头（改由外部链接图标承担）。
 */
export function docReferences(): ComarkPlugin {
  return {
    name: 'doc-references',
    post(state) {
      for (const node of state.tree.nodes) {
        if (!Array.isArray(node) || node[0] !== 'section' || node[1]?.class !== 'footnotes') continue

        const ol = node.find((child): child is ElementNode => Array.isArray(child) && child[0] === 'ol')
        if (!ol) continue

        for (let i = 2; i < ol.length; i++) {
          const li: Node = ol[i]
          if (!Array.isArray(li) || li[0] !== 'li') continue

          const id = String(li[1]?.id ?? '')
          const meta = labelGuideReferences[id.replace(/^fn-/, '')]
          if (!meta) continue

          const children = li.slice(2).filter((child) => {
            return !(
              Array.isArray(child) &&
              child[0] === 'a' &&
              (child[1]?.class === 'footnote-backref' || child[1]?.href === `#fnref-${id.replace(/^fn-/, '')}`)
            )
          })

          ol[i] = ['doc-reference', { id, url: meta.url, abstract: meta.abstract }, ...children]
        }
      }
    },
  }
}
