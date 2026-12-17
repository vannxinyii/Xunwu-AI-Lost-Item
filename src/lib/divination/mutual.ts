import { getHexagram, TRIGRAMS } from "./constants.ts"
import type { Hexagram } from "./types.ts"

function findTrigram(lines: readonly boolean[]) {
  const trigram = Object.values(TRIGRAMS).find((candidate) =>
    candidate.lines.every((line, index) => line === lines[index]),
  )
  if (!trigram) throw new Error("无法从爻序识别互卦")
  return trigram
}

/** Calculate a mutual hexagram from bottom-up line data. */
export function calculateMutualHexagram(hexagram: Hexagram): Hexagram {
  const lines = hexagram.lines
  const lowerMutual = findTrigram(lines.slice(1, 4))
  const upperMutual = findTrigram(lines.slice(2, 5))
  return getHexagram(upperMutual.number, lowerMutual.number)
}
