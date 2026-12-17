import assert from "node:assert/strict"
import test from "node:test"
import { RuleInferenceEngine, type RuleCandidate } from "./rule-engine.ts"
import type { DivinationAnalysis, SceneConfig } from "./interpretation.ts"
import type { RuleDefinition } from "./rule-inference.ts"
import { HEXAGRAMS } from "./constants.ts"

const analysis = {
  originalHexagram: HEXAGRAMS[0][0], changedHexagram: HEXAGRAMS[0][0], movingLine: 1,
} as DivinationAnalysis
const scene = (id: string): SceneConfig => ({ id, focusDimensions: [], outputRequirements: [], boundaries: [] })
const definition = (ruleId: string, applicableScenes: string[] = ["general"]): RuleDefinition => ({
  ruleId, name: ruleId, description: "模拟测试规则（非易学规则）", sourceLevel: "modern_scene_mapping", applicableScenes, limitations: ["仅用于测试"],
})
const candidate = (facts: RuleCandidate["inputFacts"] = [{ fact: "movingLine", value: 1 }]): RuleCandidate => ({
  inferenceId: "inference-1", conclusion: "模拟结论", reasoning: "模拟推理过程", confidence: "weak", limitations: [], inputFacts: facts, evidenceReasoning: "模拟证据理由",
})

test("registers rules and rejects duplicate ids", () => {
  const engine = new RuleInferenceEngine()
  engine.register(definition("r1"), () => candidate())
  assert.throws(() => engine.register(definition("r1"), () => candidate()), /already registered/)
})

test("filters by scene, allowing exact and general rules", () => {
  const engine = new RuleInferenceEngine()
  engine.register(definition("general"), () => candidate())
  engine.register(definition("career", ["career"]), () => candidate())
  engine.register(definition("study", ["study"]), () => candidate())
  assert.deepEqual(engine.infer(analysis, scene("career")).usedRules.map(r => r.ruleId), ["general", "career"])
})

test("links each conclusion to provenance derived from its rule", () => {
  const engine = new RuleInferenceEngine()
  engine.register({ ...definition("sourced", ["career"]), sourceLevel: "traditional_rule", sourceId: "verified-source" }, () => candidate())
  const result = engine.infer(analysis, scene("career"))
  assert.equal(result.inferences[0].evidence[0].ruleId, "sourced")
  assert.equal(result.evidence[0].sourceId, "verified-source")
  assert.equal(result.evidence[0].sourceLevel, "traditional_rule")
})

test("returns a clear empty result when no rule applies", () => {
  const engine = new RuleInferenceEngine()
  engine.register(definition("career", ["career"]), () => candidate())
  const result = engine.infer(analysis, scene("study"))
  assert.equal(result.inferences.length, 0)
  assert.ok(result.noConclusionReason)
})

test("does not emit a conclusion when execution yields no evidence", () => {
  const engine = new RuleInferenceEngine()
  engine.register(definition("empty"), () => candidate([]))
  assert.equal(engine.infer(analysis, scene("general")).inferences.length, 0)
})

test("aggregates multiple applicable rules", () => {
  const engine = new RuleInferenceEngine()
  engine.register(definition("one"), () => candidate())
  engine.register(definition("two"), () => ({ ...candidate(), inferenceId: "inference-2" }))
  const result = engine.infer(analysis, scene("general"))
  assert.equal(result.usedRules.length, 2)
  assert.equal(result.inferences.length, 2)
  assert.equal(result.evidence.length, 2)
})
