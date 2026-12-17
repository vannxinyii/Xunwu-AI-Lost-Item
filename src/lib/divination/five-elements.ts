import type { FiveElement } from "./interpretation.ts"
import type { Trigram, TrigramNumber } from "./types.ts"

const FIVE_ELEMENTS: Record<TrigramNumber, FiveElement> = {
  1: "金", // 乾
  2: "金", // 兑
  3: "火", // 离
  4: "木", // 震
  5: "木", // 巽
  6: "水", // 坎
  7: "土", // 艮
  8: "土", // 坤
}

export function getFiveElement(trigram: Trigram): FiveElement {
  return FIVE_ELEMENTS[trigram.number]
}

