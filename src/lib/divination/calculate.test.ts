import { test } from "node:test"
import assert from "node:assert/strict"
import { HEXAGRAMS, TRIGRAMS, getHexagram } from "./constants.ts"
import { calculateChangedHexagram, calculateTimeCasting } from "./calculate.ts"
import { getHourBranch, getLocalTimeInfo } from "./time.ts"
import type { TimeCastingInput } from "./types.ts"

function input(yearBranch: number, lunarMonth: number, lunarDay: number, hourBranch: number): TimeCastingInput {
  return {
    yearBranch,
    lunarMonth,
    lunarDay,
    hourBranch,
    isLeapMonth: false,
    capturedAt: "2026-11-16T03:00:00.000Z",
    timeZone: "Asia/Shanghai",
  }
}

test("case A: 地水师, moving 上爻, changes to 山水蒙", () => {
  const result = calculateTimeCasting(input(9, 4, 11, 6))
  assert.equal(result.upperTrigram.name, "坤")
  assert.equal(result.lowerTrigram.name, "坎")
  assert.equal(result.movingLine, 6)
  assert.equal(result.originalHexagram.name, "师")
  assert.equal(result.changedHexagram.name, "蒙")
})

test("case B: 地雷复, moving 上爻, changes to 山雷颐", () => {
  const result = calculateTimeCasting(input(1, 1, 6, 4))
  assert.equal(result.upperTrigram.name, "坤")
  assert.equal(result.lowerTrigram.name, "震")
  assert.equal(result.movingLine, 6)
  assert.equal(result.originalHexagram.name, "复")
  assert.equal(result.changedHexagram.name, "颐")
})

test("case C: 雷地豫, moving 四爻, changes to 坤为地", () => {
  const result = calculateTimeCasting(input(1, 1, 10, 4))
  assert.equal(result.upperTrigram.name, "震")
  assert.equal(result.lowerTrigram.name, "坤")
  assert.equal(result.movingLine, 4)
  assert.equal(result.originalHexagram.name, "豫")
  assert.equal(result.changedHexagram.name, "坤")
})

test("case D: 火雷噬嗑, moving 四爻, changes to 山雷颐", () => {
  const result = calculateTimeCasting(input(1, 1, 1, 1))
  assert.equal(result.upperTrigram.name, "离")
  assert.equal(result.lowerTrigram.name, "震")
  assert.equal(result.movingLine, 4)
  assert.equal(result.originalHexagram.name, "噬嗑")
  assert.equal(result.changedHexagram.name, "颐")
})

test("independent changed-hexagram function handles 初爻, 三爻, 四爻 and 上爻", () => {
  const source = getHexagram(2, 4) // 泽雷随
  for (const movingLine of [1, 3, 4, 6] as const) {
    const changed = calculateChangedHexagram(source, movingLine)
    assert.deepEqual(
      changed.lines,
      source.lines.map((line, index) => index === movingLine - 1 ? !line : line),
    )
  }
})

test("independent changed-hexagram function matches the known 火雷噬嗑 → 山雷颐 example", () => {
  const changed = calculateChangedHexagram(getHexagram(3, 4), 4)
  assert.equal(changed.name, "颐")
  assert.equal(changed.upper.name, "艮")
  assert.equal(changed.lower.name, "震")
})

test("time casting keeps its existing results by reusing the independent function", () => {
  for (const castingInput of [input(9, 4, 11, 6), input(1, 1, 10, 4), input(1, 1, 1, 1)]) {
    const result = calculateTimeCasting(castingInput)
    assert.deepEqual(
      result.changedHexagram,
      calculateChangedHexagram(result.originalHexagram, result.movingLine),
    )
  }
})

test("zero remainders map to 坤 and 上爻", () => {
  const upperZero = calculateTimeCasting(input(1, 1, 6, 4))
  assert.equal(upperZero.upperTrigram.number, 8)
  const lowerZero = calculateTimeCasting(input(1, 1, 10, 4))
  assert.equal(lowerZero.lowerTrigram.number, 8)
  const movingZero = calculateTimeCasting(input(9, 4, 11, 6))
  assert.equal(movingZero.movingLine, 6)
})

test("six possible moving positions use bottom-up line indexing", () => {
  const results = Array.from({ length: 6 }, (_, index) =>
    calculateTimeCasting(input(1, 1, 1, index + 1)),
  )
  assert.deepEqual(results.map((result) => result.movingLine), [4, 5, 6, 1, 2, 3])
})

test("all eight trigram line mappings match the specified bottom-up order", () => {
  assert.deepEqual(Object.values(TRIGRAMS).map(({ name, lines }) => [name, [...lines]]), [
    ["乾", [true, true, true]],
    ["兑", [true, true, false]],
    ["离", [true, false, true]],
    ["震", [true, false, false]],
    ["巽", [false, true, true]],
    ["坎", [false, true, false]],
    ["艮", [false, false, true]],
    ["坤", [false, false, false]],
  ])
})

test("only the selected line flips between original and changed hexagrams", () => {
  for (let moving = 1; moving <= 6; moving += 1) {
    const result = calculateTimeCasting(input(1, 1, 1, moving))
    assert.deepEqual(
      result.changedHexagram.lines,
      result.originalHexagram.lines.map((line, index) => index === result.movingLine - 1 ? !line : line),
    )
  }
})

test("the eight-by-eight table contains every upper/lower combination once", () => {
  assert.equal(HEXAGRAMS.length, 8)
  assert.ok(HEXAGRAMS.every((row) => row.length === 8))
  assert.equal(new Set(HEXAGRAMS.flat().map((hexagram) => hexagram.name)).size, 64)
  for (let upper = 1; upper <= 8; upper += 1) {
    for (let lower = 1; lower <= 8; lower += 1) {
      const hexagram = getHexagram(upper as 1|2|3|4|5|6|7|8, lower as 1|2|3|4|5|6|7|8)
      assert.equal(hexagram.upper.number, upper)
      assert.equal(hexagram.lower.number, lower)
      assert.equal(hexagram.lines.length, 6)
    }
  }
})

test("input validation rejects out-of-range, fractional and negative values", () => {
  for (const patch of [
    { yearBranch: 0 }, { yearBranch: 13 }, { yearBranch: 1.5 },
    { lunarMonth: 0 }, { lunarMonth: 13 }, { lunarMonth: -1 },
    { lunarDay: 0 }, { lunarDay: 31 }, { lunarDay: 2.2 },
    { hourBranch: 0 }, { hourBranch: 13 }, { hourBranch: -2 },
  ]) {
    assert.throws(() => calculateTimeCasting({ ...input(1, 1, 1, 1), ...patch }), RangeError)
  }
  assert.throws(() => calculateTimeCasting({ ...input(1, 1, 1, 1), capturedAt: "bad" }), TypeError)
  assert.throws(() => calculateTimeCasting({ ...input(1, 1, 1, 1), timeZone: "" }), TypeError)
})

test("time helper maps local hours into the specified branches and captures metadata", () => {
  assert.deepEqual([23, 0, 1, 2, 3, 22].map(getHourBranch), [1, 1, 2, 2, 3, 12])
  const date = new Date(2026, 10, 16, 23, 30)
  const info = getLocalTimeInfo(date)
  assert.equal(info.localDay, 16)
  assert.equal(info.localHour, 23)
  assert.equal(info.hourBranch, 1)
  assert.equal(info.capturedAt, date.toISOString())
  assert.ok(info.timeZone.length > 0)
})
