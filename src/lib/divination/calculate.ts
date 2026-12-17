import { getHexagram, TRIGRAMS } from "./constants.ts"
import type { Hexagram, MovingLine, TimeCastingInput, TimeCastingResult, TrigramNumber } from "./types.ts"

function validateInput(input: TimeCastingInput): void {
  const values: [string, number, number][] = [
    ["yearBranch", input.yearBranch, 12],
    ["lunarMonth", input.lunarMonth, 12],
    ["lunarDay", input.lunarDay, 30],
    ["hourBranch", input.hourBranch, 12],
  ]
  for (const [field, value, max] of values) {
    if (!Number.isInteger(value) || value < 1 || value > max) {
      throw new RangeError(`${field} must be an integer from 1 to ${max}`)
    }
  }
  if (typeof input.isLeapMonth !== "boolean") {
    throw new TypeError("isLeapMonth must be a boolean")
  }
  if (typeof input.capturedAt !== "string" || !Number.isFinite(Date.parse(input.capturedAt))) {
    throw new TypeError("capturedAt must be a valid ISO timestamp")
  }
  if (typeof input.timeZone !== "string" || input.timeZone.trim() === "") {
    throw new TypeError("timeZone must be a non-empty IANA time zone")
  }
}

function remainderNumber(sum: number, divisor: 8 | 6): number {
  const remainder = sum % divisor
  return remainder === 0 ? divisor : remainder
}

/** Flip one bottom-up numbered line and resolve the resulting hexagram. */
export function calculateChangedHexagram(
  hexagram: Hexagram,
  movingLine: MovingLine,
): Hexagram {
  const changedLines = hexagram.lines.map((yang, index) =>
    index === movingLine - 1 ? !yang : yang,
  )
  const changedUpperNumber = Object.values(TRIGRAMS).find((trigram) =>
    trigram.lines.every((line, index) => line === changedLines[index + 3]),
  )!.number
  const changedLowerNumber = Object.values(TRIGRAMS).find((trigram) =>
    trigram.lines.every((line, index) => line === changedLines[index]),
  )!.number
  return getHexagram(changedUpperNumber, changedLowerNumber)
}

/** Pure 梅花易数卷一「年月日时起例」 calculation. Lunar conversion is intentionally external. */
export function calculateTimeCasting(input: TimeCastingInput): TimeCastingResult {
  validateInput(input)

  const dateSum = input.yearBranch + input.lunarMonth + input.lunarDay
  const timeSum = dateSum + input.hourBranch
  const upperNumber = remainderNumber(dateSum, 8) as TrigramNumber
  const lowerNumber = remainderNumber(timeSum, 8) as TrigramNumber
  const movingLine = remainderNumber(timeSum, 6) as MovingLine
  const upperTrigram = TRIGRAMS[upperNumber]
  const lowerTrigram = TRIGRAMS[lowerNumber]
  const originalHexagram = getHexagram(upperNumber, lowerNumber)
  return {
    upperTrigram,
    lowerTrigram,
    originalHexagram,
    movingLine,
    changedHexagram: calculateChangedHexagram(originalHexagram, movingLine),
    inputs: { ...input },
    algorithmVersion: "meihua-yue-ri-shi-v1",
  }
}
