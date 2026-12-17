import type { Reading } from "../wenxiang.ts"
import type { Hexagram, MovingLine, Trigram } from "./types.ts"
import type { InferenceResult } from "./rule-inference.ts"

export type FiveElement = "金" | "木" | "水" | "火" | "土"

/** Purely rule-derived material; fields stay optional until their rule set is implemented. */
export interface DivinationAnalysis {
  originalHexagram: Hexagram
  mutualHexagram?: Hexagram
  changedHexagram: Hexagram
  movingLine: MovingLine
  bodyTrigram?: Trigram
  useTrigram?: Trigram
  fiveElementRelation?: {
    bodyElement: FiveElement
    useElement: FiveElement
    relation: "用生体" | "体生用" | "用克体" | "体克用" | "比和"
  }
}

export interface SceneConfig {
  id: string
  label?: string
  focusDimensions: string[]
  outputRequirements: string[]
  boundaries: string[]
}

export interface LostItemRequest {
  intent: "lost_item" | "other" | "uncertain"
  itemName: string | null
  itemCategory: string | null
  originalInput: string
}

export interface InterpretationContext {
  question: string
  reading: Reading
  analysis: DivinationAnalysis
  scene: SceneConfig
  inferenceResult?: InferenceResult
  lostItemRequest?: LostItemRequest
}

export interface InterpretationResult {
  coreJudgment: string
  classicalEvidence: Array<{
    sourceId: string
    hexagramName?: string
    line?: MovingLine
  }>
  situationAnalysis: string
  actions: string[]
  riskReminders: string[]
  uncertainty: string
}

export interface InterpretationProvider {
  generate(
    context: InterpretationContext
  ): Promise<InterpretationResult>
}
