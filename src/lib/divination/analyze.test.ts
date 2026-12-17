import assert from "node:assert/strict"
import { test } from "node:test"
import { determineBodyUse } from "./body-use.ts"
import { calculateChangedHexagram } from "./calculate.ts"
import { getHexagram } from "./constants.ts"
import { determineFiveElementRelation } from "./element-relation.ts"
import { getFiveElement } from "./five-elements.ts"
import { analyze } from "./analyze.ts"

test("泽雷随初爻分析返回完整且方向正确的基础易理结果", () => {
  const source = getHexagram(2, 4) // 泽雷随
  const result = analyze(source, 1)

  assert.equal(result.originalHexagram, source)
  assert.equal(result.mutualHexagram?.name, "渐") // 风山渐
  assert.equal(result.changedHexagram.name, "萃") // 泽地萃
  assert.equal(result.movingLine, 1)
  assert.equal(result.bodyTrigram?.name, "兑")
  assert.equal(result.useTrigram?.name, "震")
  assert.deepEqual(result.fiveElementRelation, {
    bodyElement: "金",
    useElement: "木",
    relation: "体克用",
  })
})

test("动爻在下卦时按现有体用、五行和关系函数计算", () => {
  const source = getHexagram(2, 4)
  const result = analyze(source, 3)
  const bodyUse = determineBodyUse(source, 3)
  assert.equal(result.bodyTrigram, source.upper)
  assert.equal(result.useTrigram, source.lower)
  assert.equal(result.fiveElementRelation?.bodyElement, getFiveElement(bodyUse.bodyTrigram))
  assert.equal(result.fiveElementRelation?.useElement, getFiveElement(bodyUse.useTrigram))
  assert.equal(result.fiveElementRelation?.relation, "体克用")
})

test("动爻在上卦时体用方向和五行关系正确", () => {
  const source = getHexagram(2, 4)
  const result = analyze(source, 4)
  assert.equal(result.bodyTrigram, source.lower)
  assert.equal(result.useTrigram, source.upper)
  assert.equal(result.fiveElementRelation?.bodyElement, "木")
  assert.equal(result.fiveElementRelation?.useElement, "金")
  assert.equal(result.fiveElementRelation?.relation, "用克体")
})

test("分析结果中的变卦与现有独立变卦函数一致", () => {
  const source = getHexagram(2, 4)
  for (const line of [1, 3, 4, 6] as const) {
    assert.deepEqual(analyze(source, line).changedHexagram, calculateChangedHexagram(source, line))
  }
})

test("分析不修改输入本卦及其六爻", () => {
  const source = getHexagram(2, 4)
  const before = structuredClone(source)
  analyze(source, 4)
  assert.deepEqual(source, before)
})

test("分析采用现有五行关系方向定义", () => {
  const source = getHexagram(2, 4)
  const result = analyze(source, 1)
  assert.equal(
    result.fiveElementRelation?.relation,
    determineFiveElementRelation("金", "木"),
  )
})
