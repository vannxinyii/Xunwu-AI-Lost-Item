import assert from "node:assert/strict"
import { test } from "node:test"
import { analyze } from "./analyze.ts"
import { getHexagram } from "./constants.ts"
import { MockInterpretationProvider } from "./mock-interpretation-provider.ts"
import { SCENES } from "./scenes.ts"
import { createLostItemRuleEngine } from "./lost-item-rules.ts"
import type { InterpretationContext } from "./interpretation.ts"

function context(sceneId: string, question: string): InterpretationContext {
  return {
    question,
    reading: { id: "test", question, category: "其他", createdAt: "2026-01-01T00:00:00.000Z", demo: false },
    analysis: analyze(getHexagram(2, 4), 1),
    scene: SCENES[sceneId],
  }
}

const provider = new MockInterpretationProvider()

test("all five scenes produce complete typed output with 2-3 actions", async () => {
  for (const id of ["lost_item", "career", "study", "relationship", "general"]) {
    const result = await provider.generate(context(id, "我该如何处理这件事？"))
    assert.ok(result.coreJudgment.length > 0)
    assert.deepEqual(result.classicalEvidence, [])
    assert.ok(result.situationAnalysis.length > 0)
    assert.ok(result.actions.length >= 2 && result.actions.length <= 3)
    assert.ok(result.riskReminders.length > 0)
    assert.ok(result.uncertainty.length > 0)
  }
})

test("scene outputs differ and lost-item output states the location limit", async () => {
  const lost = await provider.generate(context("lost_item", "钥匙不见了"))
  const career = await provider.generate(context("career", "我在找工作"))
  assert.notEqual(lost.coreJudgment, career.coreJudgment)
  assert.ok(lost.riskReminders.some((line) => line.includes("真实定位")))
})

test("situation uses passed hexagrams, moving line, body/use and element relation", async () => {
  const result = await provider.generate(context("general", "如何决定？"))
  for (const text of ["随", "渐", "萃", "第1爻", "体卦为兑", "用卦为震", "金", "木", "体克用"]) {
    assert.ok(result.situationAnalysis.includes(text), text)
  }
})

test("classical citations stay empty and no invented prediction or background is added", async () => {
  const result = await provider.generate(context("career", "我在考虑下一步"))
  assert.deepEqual(result.classicalEvidence, [])
  assert.ok(result.uncertainty.includes("不是真实 AI"))
  assert.ok(result.riskReminders.some((line) => line.includes("不能预测具体结果")))
  assert.ok(!result.coreJudgment.includes("一定会录用"))
})

test("missing optional analysis fields are described without crashing", async () => {
  const ctx = context("general", "")
  ctx.analysis.mutualHexagram = undefined
  ctx.analysis.bodyTrigram = undefined
  ctx.analysis.useTrigram = undefined
  ctx.analysis.fiveElementRelation = undefined
  const result = await provider.generate(ctx)
  assert.ok(result.situationAnalysis.includes("互卦数据未提供"))
  assert.ok(result.situationAnalysis.includes("体用卦数据未提供"))
  assert.ok(result.situationAnalysis.includes("五行关系未提供"))
  assert.ok(result.coreJudgment.includes("未提供问题内容"))
})

test("provider does not modify or recalculate the supplied analysis", async () => {
  const ctx = context("general", "请比较选项")
  const before = structuredClone(ctx.analysis)
  await provider.generate(ctx)
  assert.deepEqual(ctx.analysis, before)
})

test("provider uses supplied rule conclusions and their evidence linkage", async () => {
  const ctx = context("career", "求职准备")
  ctx.inferenceResult = {
    usedRules: [],
    inferences: [{ inferenceId: "i1", ruleId: "career-rule", conclusion: "先补齐岗位要求中的关键经验", reasoning: "岗位条件尚需核对", confidence: "moderate", limitations: ["不代表录用预测"], evidence: [{ ruleId: "career-rule", sourceLevel: "modern_scene_mapping", inputFacts: [{ fact: "movingLine", value: 1 }], reasoning: "仅为测试事实" }] }],
    evidence: [],
  }
  const result = await provider.generate(ctx)
  assert.ok(result.situationAnalysis.includes("先补齐岗位要求中的关键经验"))
  assert.ok(!result.situationAnalysis.includes("career-rule"))
  assert.ok(!result.situationAnalysis.includes("movingLine=1"))
  assert.ok(!result.situationAnalysis.includes("仅为测试事实"))
})

test("provider explicitly reports empty inference without turning it into a divination conclusion", async () => {
  const ctx = context("general", "怎么选？")
  ctx.inferenceResult = { usedRules: [], inferences: [], evidence: [], noConclusionReason: "无匹配规则" }
  const result = await provider.generate(ctx)
  assert.ok(result.situationAnalysis.includes("当前没有适用于此场景的规则推演结果"))
  assert.ok(result.situationAnalysis.includes("无匹配规则"))
})

test("lost-item output presents classical and inferred clues without exposing evidence internals", async () => {
  const ctx = context("lost_item", "我的钥匙不见了，不记得最后一次放在哪里了，今天去过教室、食堂和宿舍。")
  ctx.analysis.fiveElementRelation = { bodyElement: "土", useElement: "木", relation: "用克体" }
  ctx.inferenceResult = {
    usedRules: [], evidence: [],
    inferences: [{ inferenceId: "i", ruleId: "lost-item.classical.body-use.用克体", conclusion: "不可寻", reasoning: "传统失物占体用断语", confidence: "weak", limitations: [], evidence: [{ ruleId: "lost-item.classical.body-use.用克体", sourceLevel: "classical_text", sourceId: "https://zh.wikisource.org/zh-hant/梅花易數/卷二#失物占第十五", inputFacts: [{ fact: "fiveElementRelation.relation", value: "用克体" }], reasoning: "古籍规则映射" }] },
    { inferenceId: "loc", ruleId: "lost-item.classical.changed-trigram.8", conclusion: "动经卦变为坤，经典象征方位为西南，场所物象包括：田野、仓廪、土穴、瓦器或方器中。", reasoning: "symbolic", confidence: "weak", limitations: [], evidence: [{ ruleId: "lost-item.classical.changed-trigram.8", sourceLevel: "classical_text", sourceId: "https://zh.wikisource.org/zh-hant/梅花易數/卷二#失物占第十五", inputFacts: [{ fact: "movingChangedTrigram", value: "坤" }], reasoning: "chapter map" }] },
    { inferenceId: "priority", ruleId: "lost-item.traditional.moving-trigram-priority", conclusion: "动经卦优先；另一经卦仅作辅助", reasoning: "传统类推", confidence: "weak", limitations: [], evidence: [{ ruleId: "lost-item.traditional.moving-trigram-priority", sourceLevel: "traditional_rule", inputFacts: [{ fact: "movingLine", value: 4 }], reasoning: "方法边界" }] }],
  }
  const result = await provider.generate(ctx)
  assert.ok(result.coreJudgment.includes("不可寻"))
  assert.ok(result.coreJudgment.includes("寻物判断：不可寻"))
  assert.ok(result.coreJudgment.includes("说明：传统象意不是现实定位，不能据此断定能否找回。"))
  assert.ok(result.coreJudgment.includes("体用关系：用克体"))
  assert.ok(result.coreJudgment.includes("方向线索：西南"))
  assert.ok(result.coreJudgment.includes("田野、仓廪、土穴"))
  assert.ok(result.situationAnalysis.includes("西南"))
  assert.ok(result.situationAnalysis.includes("传统术数类推（非经典原文）"))
  assert.ok(result.situationAnalysis.includes("经典卦象原义"))
  assert.ok(result.classicalEvidence[0].sourceId.includes("原文尚未导入、核验或展示"))
  assert.ok(result.situationAnalysis.includes("现代场景类比（非古籍原义）"))
  assert.ok(result.situationAnalysis.includes("互卦仅用于展示卦象变化，不作为定位依据"))
  for (const forbidden of ["lost-item.classical", "sourceId", "movingChangedTrigram", "fiveElementRelation.relation", "古籍规则映射", "chapter map", "https://"]) {
    assert.ok(!result.situationAnalysis.includes(forbidden), forbidden)
    assert.ok(!result.coreJudgment.includes(forbidden), forbidden)
  }
  assert.equal((result.situationAnalysis.match(/经典卦象原义/g) ?? []).length, 1)
  assert.ok(result.situationAnalysis.includes("寻物判断：不可寻"))
  assert.equal(result.classicalEvidence.length, 1)
  assert.ok(result.classicalEvidence[0].sourceId.includes("《梅花易数》卷二·失物占第十五"))
  assert.ok(result.classicalEvidence[0].sourceId.includes("原文尚未导入、核验或展示"))
  assert.ok(!result.classicalEvidence[0].sourceId.includes("https://"))
  assert.match(result.actions[0], /最后一次确定物品仍在身边/)
  assert.match(result.actions[1], /教室.*食堂.*宿舍/)
  assert.match(result.actions[1], /提及顺序不能说明实际到访顺序/)
  assert.ok(!result.actions[1].includes("按提及顺序"))
  assert.match(result.actions[2], /靠近地面的区域/)
  assert.match(result.actions[2], /失物招领/)
})

test("lost-item situation analysis presents the rule conclusion without exposing evidence internals", async () => {
  const ctx = context("lost_item", "钥匙不见了，我去过教室、食堂和宿舍。")
  ctx.inferenceResult = {
    usedRules: [], evidence: [],
    inferences: [{ inferenceId: "body", ruleId: "lost-item.classical.body-use.用克体", conclusion: "不可寻", reasoning: "internal explanation", confidence: "weak", limitations: [], evidence: [{ ruleId: "lost-item.classical.body-use.用克体", sourceLevel: "classical_text", sourceId: "https://example.test/source", inputFacts: [{ fact: "private.fact", value: "secret" }], reasoning: "internal execution rationale" }] }],
  }
  const result = await provider.generate(ctx)
  assert.equal((result.coreJudgment.match(/不可寻/g) ?? []).length, 1)
  assert.ok(result.situationAnalysis.includes("寻物判断：不可寻"))
  assert.ok(!result.situationAnalysis.includes("private.fact"))
  assert.ok(!result.situationAnalysis.includes("secret"))
  assert.ok(!result.situationAnalysis.includes("example.test"))
})

test("lost-item fallback is explicit when no specialized inference is available", async () => {
  const result = await provider.generate(context("lost_item", "钥匙不见了"))
  assert.ok(result.coreJudgment.includes("没有可用的失物专项规则推演结论"))
  assert.ok(result.situationAnalysis.includes("当前没有适用的失物规则推演结果"))
  assert.ok(!result.situationAnalysis.includes("西南方位"))
})

test("坎 and 坤 use distinct, cautious modern scene analogies", async () => {
  const kan = context("lost_item", "水边附近可能落下钥匙吗？")
  kan.analysis.movingLine = 1
  kan.analysis.changedHexagram = getHexagram(1, 6)
  kan.inferenceResult = { usedRules: [], inferences: [], evidence: [] }
  const kun = context("lost_item", "储物位置附近找钥匙")
  kun.analysis.movingLine = 1
  kun.analysis.changedHexagram = getHexagram(1, 8)
  kun.inferenceResult = { usedRules: [], inferences: [], evidence: [] }
  const [kanResult, kunResult] = await Promise.all([provider.generate(kan), provider.generate(kun)])
  assert.ok(kanResult.situationAnalysis.includes("饮水处、洗手池附近"))
  assert.ok(!kanResult.situationAnalysis.includes("靠近地面的区域"))
  assert.ok(kunResult.situationAnalysis.includes("收纳区域、储物空间"))
  assert.ok(!kunResult.situationAnalysis.includes("洗手池附近"))
})

test("lost-item prose omits internal scene fields, source URLs, raw facts and repeated boilerplate", async () => {
  const ctx = context("lost_item", "钥匙丢了，我去过教室、食堂和宿舍。")
  ctx.inferenceResult = {
    usedRules: [], evidence: [],
    inferences: [{ inferenceId: "loc", ruleId: "lost-item.classical.changed-trigram.8", conclusion: "坤卦象征西南及田野、仓廪等物象。", reasoning: "internal", confidence: "weak", limitations: [], evidence: [{ ruleId: "lost-item.classical.changed-trigram.8", sourceLevel: "classical_text", sourceId: "https://zh.wikisource.org/hidden", inputFacts: [{ fact: "changedMovingTrigram", value: "坤" }], reasoning: "raw evidence detail" }] }],
  }
  const result = await provider.generate(ctx)
  const text = `${result.coreJudgment} ${result.situationAnalysis} ${result.actions.join(" ")}`
  for (const hidden of ["方位、场所类型、远近、物品状态、寻找顺序", "lost-item.classical", "sourceId", "changedMovingTrigram", "raw evidence detail", "https://"]) assert.ok(!text.includes(hidden), hidden)
  assert.equal((text.match(/以上是依据传入数据的模拟分析/g) ?? []).length, 0)
  assert.ok(!text.includes("古籍原文："))
})

test("小畜第五爻变大畜输出体克用判断与艮卦东北象意", async () => {
  const ctx = context("lost_item", "钥匙遗失，如何寻找？")
  ctx.analysis = analyze(getHexagram(5, 1), 5)
  ctx.inferenceResult = createLostItemRuleEngine().infer(ctx.analysis, ctx.scene)
  const result = await provider.generate(ctx)
  assert.equal(ctx.analysis.originalHexagram.name, "小畜")
  assert.equal(ctx.analysis.mutualHexagram?.name, "革")
  assert.equal(ctx.analysis.changedHexagram.name, "大畜")
  assert.equal(ctx.analysis.fiveElementRelation?.relation, "体克用")
  assert.ok(result.coreJudgment.includes("可寻迟得"))
  assert.ok(result.coreJudgment.includes("东北"))
  assert.ok(result.coreJudgment.includes("岩石旁"))
  assert.ok(result.situationAnalysis.includes("位置象意"))
  assert.ok(result.situationAnalysis.includes("艮"))
  assert.ok(result.actions.some((action) => action.includes("东北")))
  assert.ok(result.actions.some((action) => action.includes("山林内、路边、岩石旁、土穴")))
  assert.ok(result.actions.some((action) => action.includes("现代场景类比（非古籍原义）")))
})

test("changing the moving transformed trigram changes direction and its environment clue", async () => {
  const kun = context("lost_item", "物品遗失，如何寻找？")
  kun.analysis = analyze(getHexagram(5, 1), 5) // 动经卦变艮
  kun.inferenceResult = createLostItemRuleEngine().infer(kun.analysis, kun.scene)
  const kan = context("lost_item", "物品遗失，如何寻找？")
  kan.analysis = analyze(getHexagram(5, 1), 4) // 变经卦保持巽；比较另一个动变用例
  kan.analysis.changedHexagram = getHexagram(6, 1)
  kan.inferenceResult = createLostItemRuleEngine().infer(kan.analysis, kan.scene)
  const [kunResult, otherResult] = await Promise.all([provider.generate(kun), provider.generate(kan)])
  assert.ok(kunResult.coreJudgment.includes("东北"))
  assert.ok(kunResult.actions.some((action) => action.includes("岩石")))
  assert.ok(!otherResult.coreJudgment.includes("东北"))
  assert.ok(!otherResult.actions.some((action) => action.includes("岩石旁")))
})

test("lost-item inference keeps classical locator, traditional method and modern analogy distinct", async () => {
  const ctx = context("lost_item", "找回遗失物品")
  ctx.analysis = analyze(getHexagram(5, 1), 5)
  ctx.inferenceResult = createLostItemRuleEngine().infer(ctx.analysis, ctx.scene)
  const result = await provider.generate(ctx)
  assert.ok(result.classicalEvidence[0].sourceId.includes("篇章定位"))
  assert.ok(result.classicalEvidence[0].sourceId.includes("原文尚未导入、核验或展示"))
  assert.ok(result.situationAnalysis.includes("传统术数类推（非经典原文）"))
  assert.ok(result.situationAnalysis.includes("现代场景类比（非古籍原义）"))
  assert.equal((result.situationAnalysis.match(/《梅花易数》卷二·失物占第十五/g) ?? []).length, 0)
  const combined = `${result.coreJudgment} ${result.situationAnalysis} ${result.actions.join(" ")}`
  for (const internal of ["lost-item.classical", "sourceId", "inputFacts", "evidenceReasoning", "依据传入数据"]) assert.ok(!combined.includes(internal))
})
