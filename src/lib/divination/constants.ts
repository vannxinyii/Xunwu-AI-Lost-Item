import type { Hexagram, Trigram, TrigramNumber } from "./types.ts"

export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const

export const TRIGRAMS: Record<TrigramNumber, Trigram> = {
  1: { number: 1, name: "乾", lines: [true, true, true] },
  2: { number: 2, name: "兑", lines: [true, true, false] },
  3: { number: 3, name: "离", lines: [true, false, true] },
  4: { number: 4, name: "震", lines: [true, false, false] },
  5: { number: 5, name: "巽", lines: [false, true, true] },
  6: { number: 6, name: "坎", lines: [false, true, false] },
  7: { number: 7, name: "艮", lines: [false, false, true] },
  8: { number: 8, name: "坤", lines: [false, false, false] },
}

// Rows are upper trigrams; columns are lower trigrams. Each entry is King Wen order/name.
const HEXAGRAM_NAMES: readonly (readonly string[])[] = [
  ["乾", "履", "同人", "无妄", "姤", "讼", "遁", "否"],
  ["夬", "兑", "睽", "随", "大过", "困", "咸", "萃"],
  ["大有", "革", "离", "噬嗑", "鼎", "未济", "旅", "晋"],
  ["大壮", "归妹", "丰", "震", "恒", "解", "小过", "豫"],
  ["小畜", "中孚", "家人", "益", "巽", "涣", "渐", "观"],
  ["需", "节", "既济", "屯", "井", "坎", "蹇", "比"],
  ["大畜", "损", "贲", "颐", "蛊", "蒙", "艮", "剥"],
  ["泰", "临", "明夷", "复", "升", "师", "谦", "坤"],
]

export const HEXAGRAMS: readonly (readonly Hexagram[])[] = HEXAGRAM_NAMES.map(
  (row, upperIndex) => row.map((name, lowerIndex) => {
    const upper = TRIGRAMS[(upperIndex + 1) as TrigramNumber]
    const lower = TRIGRAMS[(lowerIndex + 1) as TrigramNumber]
    return {
      name,
      upper,
      lower,
      lines: [...lower.lines, ...upper.lines] as Hexagram["lines"],
    }
  }),
)

export function getHexagram(upper: TrigramNumber, lower: TrigramNumber): Hexagram {
  return HEXAGRAMS[upper - 1][lower - 1]
}
