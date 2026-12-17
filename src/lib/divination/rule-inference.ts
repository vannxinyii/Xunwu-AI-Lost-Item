import type { SceneConfig } from "./interpretation.ts"

/** Evidence provenance is explicit; generated prose is never a source level. */
export type RuleSourceLevel =
  | "classical_text"
  | "traditional_rule"
  | "modern_scene_mapping"

/** A finite strength scale avoids implying unsupported numeric precision. */
export type InferenceConfidence =
  | "strong"
  | "moderate"
  | "weak"
  | "insufficient"

/** A traceable fact consumed by a rule, such as movingLine or originalHexagram.name. */
export interface RuleInputFact {
  fact: string
  value: string | number | boolean | null
}

export interface RuleDefinition {
  ruleId: string
  name: string
  description: string
  sourceLevel: RuleSourceLevel
  sourceId?: string
  applicableScenes: SceneConfig["id"][]
  limitations: string[]
}

export interface RuleEvidence {
  ruleId: string
  inputFacts: RuleInputFact[]
  reasoning: string
  sourceLevel: RuleSourceLevel
  sourceId?: string
}

export interface RuleInference {
  inferenceId: string
  ruleId: string
  conclusion: string
  reasoning: string
  confidence: InferenceConfidence
  limitations: string[]
  evidence: [RuleEvidence, ...RuleEvidence[]]
}

export interface InferenceResult {
  usedRules: RuleDefinition[]
  inferences: RuleInference[]
  evidence: RuleEvidence[]
  /** Explain why no conclusion was reached when inferences is empty. */
  noConclusionReason?: string
}
