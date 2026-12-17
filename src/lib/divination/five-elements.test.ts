import assert from "node:assert/strict"
import { test } from "node:test"
import { TRIGRAMS } from "./constants.ts"
import { getFiveElement } from "./five-elements.ts"

test("maps all eight trigrams to the specified five elements", () => {
  const expected = ["金", "金", "火", "木", "木", "水", "土", "土"]
  for (let number = 1; number <= 8; number += 1) {
    assert.equal(getFiveElement(TRIGRAMS[number as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8]), expected[number - 1])
  }
})

for (const [number, name, element] of [
  [1, "乾", "金"], [2, "兑", "金"], [4, "震", "木"], [5, "巽", "木"],
  [6, "坎", "水"], [3, "离", "火"], [7, "艮", "土"], [8, "坤", "土"],
] as const) {
  test(`${name} maps to ${element}`, () => {
    assert.equal(getFiveElement(TRIGRAMS[number]), element)
  })
}
