export type TrigramNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8
export type MovingLine = 1 | 2 | 3 | 4 | 5 | 6

/** Lunar inputs are supplied by a calendar converter; this module does not convert dates. */
export interface TimeCastingInput {
  yearBranch: number
  lunarMonth: number
  lunarDay: number
  hourBranch: number
  isLeapMonth: boolean
  capturedAt: string
  timeZone: string
}

export interface Trigram {
  number: TrigramNumber
  name: string
  lines: readonly [boolean, boolean, boolean]
}

export interface Hexagram {
  name: string
  upper: Trigram
  lower: Trigram
  /** Six lines ordered from 初爻 to 上爻; true is yang. */
  lines: readonly [boolean, boolean, boolean, boolean, boolean, boolean]
}

export interface TimeCastingResult {
  upperTrigram: Trigram
  lowerTrigram: Trigram
  originalHexagram: Hexagram
  movingLine: MovingLine
  changedHexagram: Hexagram
  inputs: Readonly<TimeCastingInput>
  algorithmVersion: "meihua-yue-ri-shi-v1"
}
