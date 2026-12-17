import type { Hexagram, MovingLine, Trigram } from "./types.ts"

export interface BodyUseResult {
  bodyTrigram: Trigram
  useTrigram: Trigram
}

/** Assign body/use trigrams from the original hexagram and moving-line position. */
export function determineBodyUse(
  hexagram: Hexagram,
  movingLine: MovingLine,
): BodyUseResult {
  if (movingLine <= 3) {
    return { bodyTrigram: hexagram.upper, useTrigram: hexagram.lower }
  }
  return { bodyTrigram: hexagram.lower, useTrigram: hexagram.upper }
}
