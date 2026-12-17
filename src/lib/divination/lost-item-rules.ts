import { RuleInferenceEngine, type RuleCandidate } from "./rule-engine.ts"
import type { DivinationAnalysis } from "./interpretation.ts"
import type { TrigramNumber } from "./types.ts"

// Stable locator to the publicly verifiable chapter. This is a source identifier,
// not a claim that WenXiang maintains an internal classical-text database.
export const LOST_ITEM_CLASSICAL_SOURCE_ID =
  "https://zh.wikisource.org/zh-hant/梅花易數/卷二#失物占第十五"

const scene = ["lost_item"]
const sharedLimitations = ["此为古籍占断文本的结构化转述，不代表现实结果保证。", "不得据此声称物品已被真实定位。"]

const RELATIONS = [
  ["用生体", "物易寻"],
  ["体生用", "物难见"],
  ["用克体", "不可寻"],
  ["体克用", "可寻迟得"],
  ["比和", "物不失"],
] as const

const TRIGRAM_CLUES: Record<TrigramNumber, { direction: string; places: string[] }> = {
  1: { direction: "西北", places: ["楼阁亭榭", "金石旁", "圆器中", "高处"] },
  2: { direction: "西", places: ["泽畔", "败垣破壁内", "废井缺沼中"] },
  3: { direction: "南", places: ["庖厨间", "炉冶旁", "明窗处", "文书旁", "烟火处"] },
  4: { direction: "东", places: ["山林", "丛棘内", "钟鼓旁", "闹市", "大途"] },
  5: { direction: "东南", places: ["山林", "寺观", "菜蔬园", "舟居间", "木器内"] },
  6: { direction: "北", places: ["水边", "溪井沟渠处", "酒醋旁", "鱼盐处"] },
  7: { direction: "东北", places: ["山林内", "路边", "岩石旁", "土穴"] },
  8: { direction: "西南", places: ["田野", "仓廪", "稼穑处", "土窖穴藏处", "瓦器或方器中"] },
}

function candidate(
  ruleId: string,
  conclusion: string,
  facts: RuleCandidate["inputFacts"],
  evidenceReasoning: string,
  limitations: string[] = sharedLimitations,
): RuleCandidate {
  return {
    inferenceId: `${ruleId}-inference`, conclusion, reasoning: evidenceReasoning,
    evidenceReasoning, confidence: "weak", limitations, inputFacts: facts,
  }
}

export function createLostItemRuleEngine(): RuleInferenceEngine {
  const engine = new RuleInferenceEngine()

  for (const [relation, wording] of RELATIONS) {
    const ruleId = `lost-item.classical.body-use.${relation}`
    engine.register({
      ruleId, name: `失物占体用关系：${relation}`,
      description: `依据《梅花易數》卷二「失物占第十五」对${relation}的原文断语。`,
      sourceLevel: "classical_text", sourceId: LOST_ITEM_CLASSICAL_SOURCE_ID,
      applicableScenes: scene, limitations: sharedLimitations,
    }, ({ analysis }) => {
      const actual = analysis.fiveElementRelation?.relation
      if (!actual || actual !== relation) return null
      return candidate(ruleId, wording, [
        { fact: "fiveElementRelation.relation", value: actual },
        { fact: "fiveElementRelation.bodyElement", value: analysis.fiveElementRelation!.bodyElement },
        { fact: "fiveElementRelation.useElement", value: analysis.fiveElementRelation!.useElement },
      ], `失物占原文对体用关系${relation}的断语为“${wording}”；此处仅转述原文，不升级为现实保证。`)
    })
  }

  engine.register({
    ruleId: "lost-item.traditional.moving-trigram-priority",
    name: "失物定位象的动经卦优先类推",
    description: "传统术数类推：以动爻所在经卦变后的经卦作为主要象征线索，另一经卦不作为同等定位依据。",
    sourceLevel: "traditional_rule", applicableScenes: scene,
    limitations: ["此优先取动经卦的方法属于传统术数类推，不是失物占原文的直接规定。", "只提供象征线索，不代表真实地理定位。"],
  }, ({ analysis }) => {
    if (!analysis.originalHexagram || !analysis.changedHexagram) return null
    const lowerMoving = analysis.movingLine <= 3
    const movingOriginal = lowerMoving ? analysis.originalHexagram.lower : analysis.originalHexagram.upper
    const movingChanged = lowerMoving ? analysis.changedHexagram.lower : analysis.changedHexagram.upper
    const supporting = lowerMoving ? analysis.changedHexagram.upper : analysis.changedHexagram.lower
    return candidate("lost-item.traditional.moving-trigram-priority",
      `按动经卦优先的传统类推，主要象征线索取动爻所在经卦由${movingOriginal.name}变为${movingChanged.name}；另一经卦${supporting.name}仅作辅助，不作为同等定位结论。`,
      [
        { fact: "movingLine", value: analysis.movingLine },
        { fact: "changedMovingTrigram", value: movingChanged.name },
        { fact: "changedSupportingTrigram", value: supporting.name },
      ], "动爻所在经卦及其变后经卦用于确定主线索；另一经卦只记录为辅助信息。",
      ["动爻经卦优先属于传统术数类推，不是该篇原文直接规定。", "卦象不提供可验证的现实地址。"])
  })

  for (const number of [1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const trigramName = ["", "乾", "兑", "离", "震", "巽", "坎", "艮", "坤"][number]
    const ruleId = `lost-item.classical.changed-trigram.${number}`
    engine.register({
      ruleId, name: `失物占变卦${trigramName}卦象`,
      description: `依据失物占篇中变卦为所在及${trigramName}卦方位、场所物象的记载。`,
      sourceLevel: "classical_text", sourceId: LOST_ITEM_CLASSICAL_SOURCE_ID,
      applicableScenes: scene, limitations: ["只表示经典象征线索，不是现实定位。", "由动经卦优先规则决定其主次。"],
    }, ({ analysis }) => {
      if (!analysis.changedHexagram) return null
      const movingChanged = analysis.movingLine <= 3 ? analysis.changedHexagram.lower : analysis.changedHexagram.upper
      const staticChanged = analysis.movingLine <= 3 ? analysis.changedHexagram.upper : analysis.changedHexagram.lower
      if (movingChanged.number !== number) return null
      const clue = TRIGRAM_CLUES[number]
      return candidate(ruleId, `动爻所在经卦变为${trigramName}，经典象征方位为${clue.direction}，场所物象包括：${clue.places.join("、")}。这不是实际位置确认。`, [
        { fact: "movingChangedTrigram", value: movingChanged.name },
        { fact: "changedSupportingTrigram", value: staticChanged.name },
      ], `失物占原文列出变为${trigramName}时的方位与场所物象；动经卦主次依独立的传统类推规则选择。`, ["古籍象征物象不能确认物品真实所在。"])
    })
  }

  return engine
}
