import assert from "node:assert/strict"
import { test } from "node:test"
import { getHexagram } from "./constants.ts"
import { calculateMutualHexagram } from "./mutual.ts"

test("乾为天互卦仍为乾为天", () => {
  const mutual = calculateMutualHexagram(getHexagram(1, 1))
  assert.equal(mutual.name, "乾")
  assert.deepEqual(mutual.lines, [true, true, true, true, true, true])
})

test("坤为地互卦仍为坤为地", () => {
  const mutual = calculateMutualHexagram(getHexagram(8, 8))
  assert.equal(mutual.name, "坤")
  assert.deepEqual(mutual.lines, [false, false, false, false, false, false])
})

test("泽雷随互卦为风山渐", () => {
  const mutual = calculateMutualHexagram(getHexagram(2, 4))
  assert.equal(mutual.name, "渐")
  assert.equal(mutual.upper.name, "巽")
  assert.equal(mutual.lower.name, "艮")
})

test("互卦按二三四爻组成下卦、三四五爻组成上卦，均自下而上", () => {
  const source = getHexagram(2, 4) // 泽雷随: [阳,阴,阴,阳,阳,阴]
  assert.deepEqual(source.lines, [true, false, false, true, true, false])
  const mutual = calculateMutualHexagram(source)
  assert.deepEqual(mutual.lines, [false, false, true, false, true, true])
})
