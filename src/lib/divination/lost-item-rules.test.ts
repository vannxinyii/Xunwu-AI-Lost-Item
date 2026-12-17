import assert from "node:assert/strict"
import test from "node:test"
import { getHexagram } from "./constants.ts"
import { createLostItemRuleEngine, LOST_ITEM_CLASSICAL_SOURCE_ID } from "./lost-item-rules.ts"
import type { DivinationAnalysis, SceneConfig } from "./interpretation.ts"

const lost: SceneConfig = { id: "lost_item", focusDimensions: [], outputRequirements: [], boundaries: [] }
const other: SceneConfig = { ...lost, id: "career" }
const base = (): DivinationAnalysis => ({ originalHexagram: getHexagram(1, 1), changedHexagram: getHexagram(1, 1), movingLine: 1 })
const infer = (analysis: DivinationAnalysis, scene = lost) => createLostItemRuleEngine().infer(analysis, scene)

test("maps all five body/use relations to the exact lost-item source wording", () => {
  const expected = new Map([["用生体", "物易寻"], ["体生用", "物难见"], ["用克体", "不可寻"], ["体克用", "可寻迟得"], ["比和", "物不失"]])
  for (const [relation, wording] of expected) {
    const analysis = base()
    analysis.fiveElementRelation = { relation: relation as NonNullable<DivinationAnalysis["fiveElementRelation"]>["relation"], bodyElement: "木", useElement: "火" }
    const result = infer(analysis)
    const item = result.inferences.find(({ ruleId }) => ruleId === `lost-item.classical.body-use.${relation}`)
    assert.ok(item)
    assert.equal(item.conclusion, wording)
    assert.ok(item.conclusion.length < 30)
  }
})

test("changed moving trigram selects its own direction and venue clues", () => {
  const expected = ["西北", "西", "南", "东", "东南", "北", "东北", "西南"]
  for (let number = 1; number <= 8; number++) {
    const analysis = base()
    analysis.changedHexagram = getHexagram(1, number as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8)
    const result = infer(analysis)
    const clue = result.inferences.find(({ ruleId }) => ruleId === `lost-item.classical.changed-trigram.${number}`)
    assert.ok(clue)
    assert.ok(clue.conclusion.includes(expected[number - 1]))
  }
})

test("static changed trigram is recorded only as auxiliary, not a peer location conclusion", () => {
  const analysis = base()
  analysis.changedHexagram = getHexagram(2, 1) // lower moving trigram 乾; upper 兑 is static
  const result = infer(analysis)
  const traditional = result.inferences.find(({ ruleId }) => ruleId === "lost-item.traditional.moving-trigram-priority")!
  assert.ok(traditional.conclusion.includes("另一经卦兑仅作辅助"))
  assert.equal(result.inferences.filter(({ ruleId }) => ruleId.startsWith("lost-item.classical.changed-trigram.")).length, 1)
  assert.ok(!result.inferences.some(({ conclusion }) => conclusion.includes("西，场所物象")))
})

test("keeps classical text and traditional inference at separate evidence levels and source ids", () => {
  const result = infer(base())
  const classical = result.evidence.find(({ ruleId }) => ruleId === "lost-item.classical.changed-trigram.1")!
  const traditional = result.evidence.find(({ ruleId }) => ruleId === "lost-item.traditional.moving-trigram-priority")!
  assert.equal(classical.sourceLevel, "classical_text")
  assert.equal(classical.sourceId, LOST_ITEM_CLASSICAL_SOURCE_ID)
  assert.equal(traditional.sourceLevel, "traditional_rule")
  assert.equal(traditional.sourceId, undefined)
})

test("all rules are restricted to lost_item scene", () => {
  const result = infer(base(), other)
  assert.deepEqual(result.usedRules, [])
  assert.deepEqual(result.inferences, [])
})

test("location rules do not use mutual hexagram and omit clues without changed hexagram", () => {
  const analysis = base()
  analysis.mutualHexagram = getHexagram(8, 8)
  const result = infer(analysis)
  const conclusion = result.inferences.find(({ ruleId }) => ruleId === "lost-item.classical.changed-trigram.1")!.conclusion
  assert.ok(!conclusion.includes("坤"))

  const missing = base()
  missing.changedHexagram = undefined as never
  const missingResult = infer(missing)
  assert.ok(!missingResult.inferences.some(({ ruleId }) => ruleId.includes("changed-trigram") || ruleId.includes("moving-trigram")))
})

test("carries every conclusion's evidence with matching rule and traceable source", () => {
  const analysis = base()
  analysis.fiveElementRelation = { relation: "用生体", bodyElement: "木", useElement: "水" }
  const result = infer(analysis)
  for (const inference of result.inferences) {
    assert.ok(inference.evidence.length > 0)
    assert.ok(inference.evidence.every((evidence) => evidence.ruleId === inference.ruleId))
  }
  assert.ok(result.evidence.filter(({ sourceLevel }) => sourceLevel === "classical_text").every(({ sourceId }) => sourceId === LOST_ITEM_CLASSICAL_SOURCE_ID))
})
