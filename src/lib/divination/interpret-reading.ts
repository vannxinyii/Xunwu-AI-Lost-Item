import type { Reading } from "../wenxiang.ts"
import { analyze } from "./analyze.ts"
import { detectScene } from "./scene-detection.ts"
import { MockInterpretationProvider } from "./mock-interpretation-provider.ts"
import { RuleInferenceEngine } from "./rule-engine.ts"
import { createLostItemRuleEngine } from "./lost-item-rules.ts"
import type { InterpretationProvider, InterpretationResult } from "./interpretation.ts"

const LOST_ITEM_RULE_ENGINE = createLostItemRuleEngine()

export interface GeneratedReadingInterpretation {
  analysis: ReturnType<typeof analyze>
  scene: ReturnType<typeof detectScene>["scene"]
  result: InterpretationResult
}

export async function generateReadingInterpretation(
  reading: Reading,
  provider: InterpretationProvider = new MockInterpretationProvider(),
  ruleEngine: RuleInferenceEngine = new RuleInferenceEngine(),
): Promise<GeneratedReadingInterpretation> {
  if (reading.demo || !reading.casting) {
    throw new Error("旧版演示记录不生成真实起卦解读")
  }

  const { originalHexagram, movingLine } = reading.casting.result
  const analysis = analyze(originalHexagram, movingLine)
  const { question, scene, lostItemRequest } = detectScene(reading.question)
  const activeRuleEngine = scene.id === "lost_item" ? LOST_ITEM_RULE_ENGINE : ruleEngine
  const inferenceResult = activeRuleEngine.infer(analysis, scene)
  const result = await provider.generate({ question, reading, analysis, scene, inferenceResult, lostItemRequest })
  return { analysis, scene, result }
}
