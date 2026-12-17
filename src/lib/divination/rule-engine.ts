import type { DivinationAnalysis, SceneConfig } from "./interpretation.ts"
import type { InferenceResult, RuleDefinition, RuleInference, RuleInputFact } from "./rule-inference.ts"

export interface RuleCandidate {
  inferenceId: string
  conclusion: string
  reasoning: string
  confidence: RuleInference["confidence"]
  limitations: string[]
  inputFacts: RuleInputFact[]
  evidenceReasoning: string
}

export type RuleExecutor = (input: {
  analysis: DivinationAnalysis
  scene: SceneConfig
}) => RuleCandidate | null

interface RegisteredRule {
  definition: RuleDefinition
  execute: RuleExecutor
}

export class RuleInferenceEngine {
  private readonly rules = new Map<string, RegisteredRule>()

  register(definition: RuleDefinition, execute: RuleExecutor): void {
    if (this.rules.has(definition.ruleId)) {
      throw new Error(`Rule already registered: ${definition.ruleId}`)
    }
    this.rules.set(definition.ruleId, { definition: { ...definition }, execute })
  }

  infer(analysis: DivinationAnalysis, scene: SceneConfig): InferenceResult {
    const usedRules: RuleDefinition[] = []
    const evidence: InferenceResult["evidence"] = []
    const inferences: RuleInference[] = []

    for (const { definition, execute } of this.rules.values()) {
      if (!definition.applicableScenes.includes("general") && !definition.applicableScenes.includes(scene.id)) continue
      const candidate = execute({ analysis, scene })
      if (!candidate || candidate.inputFacts.length === 0) continue

      const ruleEvidence = {
        ruleId: definition.ruleId,
        inputFacts: candidate.inputFacts,
        reasoning: candidate.evidenceReasoning,
        sourceLevel: definition.sourceLevel,
        ...(definition.sourceId ? { sourceId: definition.sourceId } : {}),
      }
      usedRules.push(definition)
      evidence.push(ruleEvidence)
      inferences.push({
        inferenceId: candidate.inferenceId,
        ruleId: definition.ruleId,
        conclusion: candidate.conclusion,
        reasoning: candidate.reasoning,
        confidence: candidate.confidence,
        limitations: [...definition.limitations, ...candidate.limitations],
        evidence: [ruleEvidence],
      })
    }

    return inferences.length
      ? { usedRules, inferences, evidence }
      : { usedRules, inferences, evidence, noConclusionReason: "没有适用于当前场景且具备有效事实依据的已注册规则。" }
  }
}
