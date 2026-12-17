import assert from "node:assert/strict"
import { test } from "node:test"
import { getHexagram } from "./constants.ts"
import { determineBodyUse } from "./body-use.ts"

const hexagram = getHexagram(2, 4) // 兑上震下

for (const movingLine of [1, 3] as const) {
  test(`moving line ${movingLine}: upper is body and lower is use`, () => {
    const result = determineBodyUse(hexagram, movingLine)
    assert.equal(result.bodyTrigram, hexagram.upper)
    assert.equal(result.bodyTrigram.name, "兑")
    assert.equal(result.useTrigram, hexagram.lower)
    assert.equal(result.useTrigram.name, "震")
  })
}

for (const movingLine of [4, 6] as const) {
  test(`moving line ${movingLine}: lower is body and upper is use`, () => {
    const result = determineBodyUse(hexagram, movingLine)
    assert.equal(result.bodyTrigram, hexagram.lower)
    assert.equal(result.bodyTrigram.name, "震")
    assert.equal(result.useTrigram, hexagram.upper)
    assert.equal(result.useTrigram.name, "兑")
  })
}
