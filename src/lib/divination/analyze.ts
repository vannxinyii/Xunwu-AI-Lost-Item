import { determineBodyUse } from "./body-use.ts"
import { calculateChangedHexagram } from "./calculate.ts"
import { determineFiveElementRelation } from "./element-relation.ts"
import { getFiveElement } from "./five-elements.ts"
import { calculateMutualHexagram } from "./mutual.ts"
import type { DivinationAnalysis } from "./interpretation.ts"
import type { Hexagram, MovingLine } from "./types.ts"

export function analyze(
  hexagram: Hexagram,
  movingLine: MovingLine,
): DivinationAnalysis {
  const { bodyTrigram, useTrigram } = determineBodyUse(hexagram, movingLine)
  const bodyElement = getFiveElement(bodyTrigram)
  const useElement = getFiveElement(useTrigram)

  return {
    originalHexagram: hexagram,
    mutualHexagram: calculateMutualHexagram(hexagram),
    changedHexagram: calculateChangedHexagram(hexagram, movingLine),
    movingLine,
    bodyTrigram,
    useTrigram,
    fiveElementRelation: {
      bodyElement,
      useElement,
      relation: determineFiveElementRelation(bodyElement, useElement),
    },
  }
}
