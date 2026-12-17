export const CATEGORIES = [
  "学业",
  "事业",
  "人际",
  "情感",
  "选择",
  "其他",
] as const
export type Category = typeof CATEGORIES[number]
import type { CurrentTimeCastingResult } from "./divination/cast.ts"
import type { InterpretationResult } from "./divination/interpretation.ts"

export interface Reading {
  id: string
  question: string
  category: Category
  createdAt: string
  /** Legacy stored readings keep demo=true; new readings carry a real cast. */
  demo: boolean
  casting?: CurrentTimeCastingResult
  interpretation?: InterpretationResult
}

export const STORAGE_KEY = "wenxiang.readings.v1"
export const DRAFT_KEY = "wenxiang.draft.v1"
export const CURRENT_KEY = "wenxiang.current.v1"

export function isReading(value: unknown): value is Reading {
  if (!value || typeof value !== "object") return false
  const item = value as Partial<Reading>
  return (
    typeof item.id === "string" &&
    typeof item.question === "string" &&
    item.question.trim().length > 0 &&
    CATEGORIES.includes(item.category as Category) &&
    typeof item.createdAt === "string" &&
    Number.isFinite(Date.parse(item.createdAt)) &&
    (item.demo === true || item.demo === false) &&
    (item.casting === undefined || isCasting(item.casting)) &&
    (item.interpretation === undefined || isInterpretationResult(item.interpretation))
  )
}

function isLines(value: unknown): value is readonly boolean[] {
  return Array.isArray(value) && value.length === 6 && value.every((line) => typeof line === "boolean")
}

function isHexagram(value: unknown): boolean {
  if (!value || typeof value !== "object") return false
  const hex = value as { name?: unknown; upper?: any; lower?: any; lines?: unknown }
  const trigram = (item: any) => !!item && typeof item.number === "number" && typeof item.name === "string" && Array.isArray(item.lines) && item.lines.length === 3 && item.lines.every((line: unknown) => typeof line === "boolean")
  return typeof hex.name === "string" && trigram(hex.upper) && trigram(hex.lower) && isLines(hex.lines)
}

function isCasting(value: unknown): boolean {
  if (!value || typeof value !== "object") return false
  const casting = value as any
  const result = casting.result
  return !!result && isHexagram(result.originalHexagram) && isHexagram(result.changedHexagram) &&
    (result.mutualHexagram === undefined || isHexagram(result.mutualHexagram)) &&
    Number.isInteger(result.movingLine) && result.movingLine >= 1 && result.movingLine <= 6 &&
    typeof casting.time?.capturedAt === "string" && Number.isFinite(Date.parse(casting.time.capturedAt))
}

function isInterpretationResult(value: unknown): value is InterpretationResult {
  if (!value || typeof value !== "object") return false
  const result = value as Partial<InterpretationResult>
  return (
    typeof result.coreJudgment === "string" &&
    Array.isArray(result.classicalEvidence) &&
    result.classicalEvidence.every((item) => !!item && typeof item.sourceId === "string") &&
    typeof result.situationAnalysis === "string" &&
    Array.isArray(result.actions) && result.actions.every((item) => typeof item === "string") &&
    Array.isArray(result.riskReminders) && result.riskReminders.every((item) => typeof item === "string") &&
    typeof result.uncertainty === "string"
  )
}

export function readStored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

export function writeStored(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function loadReadings(): Reading[] {
  const stored = readStored<unknown>(STORAGE_KEY, [])
  return Array.isArray(stored) ? stored.filter(isReading) : []
}

/** Attach a completed interpretation to its reading and persist both current and history records. */
export function persistReadingInterpretation(
  reading: Reading,
  interpretation: InterpretationResult,
): Reading | null {
  if (!isInterpretationResult(interpretation)) return null
  const updated = { ...reading, interpretation }
  const previous = loadReadings()
  const next = [updated, ...previous.filter((item) => item.id !== reading.id)]
  if (!writeStored(STORAGE_KEY, next)) return null
  if (!writeStored(CURRENT_KEY, updated)) {
    writeStored(STORAGE_KEY, previous)
    return null
  }
  return updated
}

export function formatDate(value: string | Date, seconds = false): string {
  const date = new Date(value)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}  ${pad(date.getHours())}:${pad(date.getMinutes())}${
    seconds ? `:${pad(date.getSeconds())}` : ""
  }`
}

// Fixed, curated example: lines are indexed from the bottom (初爻) upward.
// Changing the second line of 风山渐 yields 巽为风; no divination is computed.
export const DEMO = {
  name: "风山渐",
  changedName: "巽为风",
  upper: "巽 · 风",
  lower: "艮 · 山",
  lines: [false, false, true, false, true, true],
  changedLines: [false, true, true, false, true, true],
  movingLine: 2,
  judgment: "渐：女归吉，利贞。",
  lineText: "六二：鸿渐于磐，饮食衎衎，吉。",
  source: "《周易》· 渐卦第五十三",
} as const
