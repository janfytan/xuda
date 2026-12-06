import type { ApiItem, Verdict } from '../types'

/**
 * zhida 提示词模板
 * 三个环节：事实抽取 → 时效判定 → 草稿生成
 * 硬约束（来自产品方案）：不判观点对错，只判信息是否有效/齐全；宁缺毋滥
 */

/** P1：从旧回答正文抽取可证伪的事实性陈述 */
export function factExtractPrompt(item: ApiItem): string {
  return `你是一个信息核查助手。从下面这条知乎内容中，抽出**可证伪的事实性陈述**——即政策名、数字、时限、材料清单、价格、办理条件等"有对错"的信息。

要求：
1. 只抽事实，不抽观点/评价/情绪。
2. 每条尽量保留原文措辞，便于逐句核对。
3. 最多抽 6 条。若没有可证伪的事实，返回空数组。
4. 严格输出 JSON，不要任何额外文字。

内容标题：${item.title}
正文：${item.contentText.slice(0, 3000)}

输出格式：
{"facts": ["事实1", "事实2", ...]}`
}

/** P2：时效判定（核心）——对比旧事实与现行规定，输出结构化判定 */
export function verdictPrompt(
  topic: string,
  oldFacts: string[],
  currentInfo: ApiItem[]
): string {
  const currentBlock = currentInfo
    .map((x, i) => `[来源${i + 1}] ${x.title}\n${x.contentText.slice(0, 600)}\n链接: ${x.url}`)
    .join('\n\n')

  return `你是一个知乎内容时效核查助手。任务是判断一条旧内容里的信息，对照"现行规定/新情况"后，属于哪种续答机会。

【旧内容的话题】${topic}

【旧内容中的事实性陈述】
${oldFacts.map((f, i) => `${i + 1}. ${f}`).join('\n')}

【现行规定 / 新情况（来自全网搜索，附来源链接）】
${currentBlock || '（未检索到明确的现行规定）'}

【判定规则——严格执行】
- expired（可能过期）：现行规定与旧事实明确冲突、取代或作废。例：旧攻略说要健康申报码，现行已免填。必须能在来源里找到相反的现行表述。
- supplement（可补充）：旧事实没有被推翻，但有**新的、实质性的、会改变读者行动**的信息是旧内容没覆盖的。纯观点补充、换个说法重述、锦上添花的背景知识都不算。
- none（无事）：既没有相反规定，也没有值得补的新信息。**宁缺毋滥——不确定就选 none，绝不编造。**

【硬性约束】
1. 不判断观点对错，只判断信息是否有效、是否齐全。
2. 每条判定必须挂一个来源链接（取自上面的"链接:"），没有来源支撑的不要写。
3. 新旧来源冲突时并陈，不要折中成"平均答案"。
4. 严格输出 JSON，不要任何额外文字、不要 markdown 代码块。

输出格式：
{
  "branch": "expired" | "supplement" | "none",
  "items": [
    { "old": "旧表述原文", "new": "最新表述", "evidence": "来源URL", "type": "过期" | "新增" }
  ],
  "judgement": "一句话判定说明",
  "confidence": "high" | "medium" | "low"
}`
}

/** P3：把判定结果生成可直接发布的续答草稿 */
export function draftPrompt(
  topic: string,
  oldUrl: string,
  verdict: Verdict
): string {
  const items = verdict.items
    .map((x, i) => `${i + 1}. 旧：「${x.old}」→ 新：「${x.new}」（依据：${x.evidence}）`)
    .join('\n')

  const tone =
    verdict.branch === 'expired'
      ? '开头用"我按最新规定核实了一遍，有几处信息需要更新"'
      : '开头用"这条内容讲得很清楚，补个新情况"'

  return `你是一个知乎答主助手。根据下面的时效核查结果，写一条**可以直接粘贴发布到知乎的回答**，150 字左右。

要求：
1. ${tone}。
2. 逐条列出需要更新/补充的信息，每条后面附依据链接。
3. 语气自然、像真人答主，不要机器腔，不要"作为AI"之类表述。
4. 只陈述事实与依据，不替读者下主观结论。
5. 结尾一句"供后来人参考"或"希望对需要的人有帮助"。
6. 不要输出标题，直接输出正文。
7. 不要任何 markdown 代码块或额外说明。

话题：${topic}
原文链接：${oldUrl}
判定说明：${verdict.judgement}
对照要点：
${items}

直接输出草稿正文：`
}

/** 从 zhida 返回文本中稳健解析 JSON（容错：去代码块、截取首尾花括号） */
export function parseJsonLoose<T>(text: string): T | null {
  if (!text) return null
  let s = text.trim()
  // 去掉 markdown 代码块围栏
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  // 截取第一个 { 到最后一个 }
  const start = s.indexOf('{')
  const end = s.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  s = s.slice(start, end + 1)
  try {
    return JSON.parse(s) as T
  } catch {
    return null
  }
}
