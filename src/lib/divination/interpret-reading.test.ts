import assert from "node:assert/strict"
import { test } from "node:test"
import { castByCurrentTime } from "./cast.ts"
import { generateReadingInterpretation } from "./interpret-reading.ts"
import { SCENES } from "./scenes.ts"
import { RuleInferenceEngine } from "./rule-engine.ts"
import { getHexagram } from "./constants.ts"
import { MockInterpretationProvider } from "./mock-interpretation-provider.ts"
import type { Reading } from "../wenxiang.ts"
import type { InterpretationProvider } from "./interpretation.ts"

const questions: Array<[string, string]> = [
  ["钥匙丢了，在哪里找回？", "lost_item"],
  ["我想找工作，准备面试", "career"],
  ["论文研究遇到瓶颈，如何推进", "study"],
  ["和男朋友的感情关系如何沟通", "relationship"],
  ["这件事该如何权衡", "general"],
]

function realReading(question: string): Reading {
  return {
    id: "test", question, category: "其他", createdAt: "2026-11-18T00:00:00.000Z",
    demo: false, casting: castByCurrentTime(),
  }
}

test("five detected scenes reach the provider with analysis and return full results", async () => {
  for (const [question, sceneId] of questions) {
    let receivedScene = ""
    const provider: InterpretationProvider = {
      async generate(context) {
        receivedScene = context.scene.id
        return {
          coreJudgment: "建议先核实事实并采取一步行动。", classicalEvidence: [],
          situationAnalysis: `${context.analysis.originalHexagram.name}第${context.analysis.movingLine}爻`,
          actions: ["列出事实", "执行小步骤"], riskReminders: ["仅供反思"], uncertainty: "模拟输出",
        }
      },
    }
    const generated = await generateReadingInterpretation(realReading(question), provider)
    assert.equal(receivedScene, sceneId)
    assert.equal(generated.scene.id, sceneId)
    assert.ok(generated.analysis.mutualHexagram)
    assert.ok(generated.result.coreJudgment)
    assert.deepEqual(generated.result.classicalEvidence, [])
  }
})

test("default mock provider creates an interpretation using the user's exact question", async () => {
  const reading = realReading("论文研究遇到瓶颈，如何推进")
  const generated = await generateReadingInterpretation(reading)
  assert.ok(generated.result.coreJudgment.includes(reading.question))
  assert.equal(generated.scene.id, "study")
  assert.equal(generated.result.actions.length, 3)
})

test("legacy DEMO records are not sent to the real interpretation pipeline", async () => {
  const reading = { id: "demo", question: "示例", category: "其他", createdAt: "2026-01-01T00:00:00.000Z", demo: true } as Reading
  await assert.rejects(generateReadingInterpretation(reading), /演示记录/)
})

test("provider failure propagates clearly and does not fabricate an interpretation", async () => {
  const provider: InterpretationProvider = { async generate() { throw new Error("provider unavailable") } }
  await assert.rejects(generateReadingInterpretation(realReading("求职面试"), provider), /provider unavailable/)
})

test("detected scene configs are the existing shared configurations", () => {
  assert.equal(SCENES.general.id, "general")
})

test("runs the inference engine with the existing analysis and passes its result to the provider", async () => {
  const engine = new RuleInferenceEngine()
  engine.register({ ruleId: "test-rule", name: "test", description: "simulated", sourceLevel: "modern_scene_mapping", applicableScenes: ["career"], limitations: [] }, ({ analysis }) => ({
    inferenceId: "i1", conclusion: "模拟结论", reasoning: "仅测试", confidence: "weak", limitations: [],
    inputFacts: [{ fact: "movingLine", value: analysis.movingLine }], evidenceReasoning: "模拟事实",
  }))
  let received: import("./interpretation.ts").InterpretationContext | undefined
  const provider: InterpretationProvider = { async generate(context) {
    received = context
    return { coreJudgment: "测试", classicalEvidence: [], situationAnalysis: "测试", actions: [], riskReminders: [], uncertainty: "测试" }
  } }
  const reading = realReading("我想找工作，准备面试")
  const generated = await generateReadingInterpretation(reading, provider, engine)
  assert.equal(received?.inferenceResult?.inferences[0].conclusion, "模拟结论")
  assert.equal(received?.analysis, generated.analysis)
  assert.equal(received?.scene.id, "career")
})

test("routes lost-item to the specialized engine and produces the verified fixed-case rules", async () => {
  const reading = realReading("钥匙丢失，请问在哪里寻找？")
  reading.casting!.result.originalHexagram = getHexagram(4, 8) // 雷地豫
  reading.casting!.result.movingLine = 4
  let received: import("./interpretation.ts").InterpretationContext | undefined
  const provider: InterpretationProvider = { async generate(context) {
    received = context
    return { coreJudgment: "test", classicalEvidence: [], situationAnalysis: "test", actions: [], riskReminders: [], uncertainty: "test" }
  } }
  const generated = await generateReadingInterpretation(reading, provider)
  assert.equal(generated.scene.id, "lost_item")
  assert.equal(generated.analysis.originalHexagram.name, "豫")
  assert.equal(generated.analysis.mutualHexagram?.name, "蹇")
  assert.equal(generated.analysis.changedHexagram.name, "坤")
  assert.equal(generated.analysis.movingLine, 4)
  assert.equal(generated.analysis.fiveElementRelation?.relation, "用克体")
  const inferences = received?.inferenceResult?.inferences ?? []
  assert.ok(inferences.some((item) => item.ruleId === "lost-item.classical.body-use.用克体" && item.conclusion === "不可寻"))
  assert.ok(inferences.some((item) => item.ruleId === "lost-item.classical.changed-trigram.8"))
  assert.ok(inferences.every((item) => item.evidence.every((evidence) => evidence.ruleId === item.ruleId)))
  assert.ok(inferences.filter((item) => item.ruleId.startsWith("lost-item.classical.")).every((item) => item.evidence[0].sourceId))
})

test("routes non-lost scenes through the supplied generic engine", async () => {
  for (const [question, sceneId] of questions.filter(([, id]) => id !== "lost_item")) {
    let called = 0
    const engine = new RuleInferenceEngine()
    engine.register({ ruleId: `generic-${sceneId}`, name: "test", description: "simulated", sourceLevel: "modern_scene_mapping", applicableScenes: [sceneId], limitations: [] }, () => {
      called++
      return { inferenceId: "generic-i", conclusion: "generic", reasoning: "test", confidence: "weak", limitations: [], inputFacts: [{ fact: "test", value: true }], evidenceReasoning: "test" }
    })
    await generateReadingInterpretation(realReading(question), { async generate(context) {
      assert.equal(context.inferenceResult?.inferences[0].ruleId, `generic-${sceneId}`)
      return { coreJudgment: "test", classicalEvidence: [], situationAnalysis: "test", actions: [], riskReminders: [], uncertainty: "test" }
    } }, engine)
    assert.equal(called, 1)
  }
})

test("reusing the specialized route does not re-register duplicate rule ids", async () => {
  const provider: InterpretationProvider = { async generate() { return { coreJudgment: "test", classicalEvidence: [], situationAnalysis: "test", actions: [], riskReminders: [], uncertainty: "test" } } }
  for (let i = 0; i < 2; i++) await generateReadingInterpretation(realReading("钥匙丢了，在哪里找回？"), provider)
})

test("earphones lost in natural language reaches the specialized rules and lost-item provider output", async () => {
  const reading = realReading("我的耳机掉在哪里了")
  let received: import("./interpretation.ts").InterpretationContext | undefined
  const captureProvider: InterpretationProvider = { async generate(context) {
    received = context
    return { coreJudgment: "captured", classicalEvidence: [], situationAnalysis: "captured", actions: [], riskReminders: [], uncertainty: "captured" }
  } }

  const generated = await generateReadingInterpretation(reading, captureProvider)
  assert.equal(generated.scene.id, "lost_item")
  assert.equal(received?.scene.id, "lost_item")
  assert.ok(received?.inferenceResult?.inferences.some((item) => item.ruleId.startsWith("lost-item.classical.body-use.")))
  assert.ok(received?.inferenceResult?.inferences.some((item) => item.ruleId === "lost-item.traditional.moving-trigram-priority"))

  const userFacing = await generateReadingInterpretation(reading)
  assert.equal(userFacing.scene.id, "lost_item")
  assert.ok(userFacing.result.coreJudgment.includes("寻物判断"))
  assert.ok(!userFacing.result.coreJudgment.includes("比较主要选项"))
  assert.ok(!userFacing.result.coreJudgment.includes(reading.question))
  assert.ok(!userFacing.result.situationAnalysis.includes("本场景关注"))
  assert.ok(!userFacing.result.situationAnalysis.includes("依据传入数据的模拟分析"))
})

test("actual phrase 我的耳机去哪里 routes through loss rules into specialized user-facing interpretation", async () => {
  const reading = realReading("我的耳机去哪里")
  let delivered: import("./interpretation.ts").InterpretationContext | undefined
  const capture: InterpretationProvider = { async generate(context) {
    delivered = context
    return new MockInterpretationProvider().generate(context)
  } }
  const generated = await generateReadingInterpretation(reading, capture)
  assert.equal(generated.scene.id, "lost_item")
  assert.equal(delivered?.question, "我的耳机去哪里")
  assert.ok(delivered?.inferenceResult?.inferences.length)
  assert.ok(delivered?.inferenceResult?.inferences.some((item) => item.ruleId.startsWith("lost-item.classical.body-use.")))
  assert.ok(generated.result.coreJudgment.includes("体用关系"))
  assert.ok(!generated.result.coreJudgment.includes("比较主要选项"))
  assert.ok(!generated.result.coreJudgment.includes("[模拟解读]"))
  assert.ok(!generated.result.situationAnalysis.includes("没有适用于此场景的规则推演结果"))
  assert.ok(!generated.result.situationAnalysis.includes("本场景关注"))
  assert.ok(!generated.result.situationAnalysis.includes("依据传入数据"))
  assert.ok(!generated.result.uncertainty.includes("规则模板"))
})

test("眼镜遗失问题进入失物专项规则并返回专项推演", async () => {
  const reading = realReading("我的眼镜找不到了，在哪里")
  let delivered: import("./interpretation.ts").InterpretationContext | undefined
  const capture: InterpretationProvider = { async generate(context) {
    delivered = context
    return new MockInterpretationProvider().generate(context)
  } }
  const generated = await generateReadingInterpretation(reading, capture)
  assert.equal(generated.scene.id, "lost_item")
  assert.equal(delivered?.scene.id, "lost_item")
  assert.ok(delivered?.inferenceResult?.inferences.some((item) => item.ruleId.startsWith("lost-item.classical.body-use.")))
  assert.ok(generated.result.situationAnalysis.includes("寻物判断："))
  assert.ok(!generated.result.situationAnalysis.includes("没有适用于此场景的规则推演结果"))
})

test("鼠标忘记放在哪里进入失物专项规则并返回清晰的寻物判断", async () => {
  const reading = realReading("我的鼠标忘记在哪里了")
  let delivered: import("./interpretation.ts").InterpretationContext | undefined
  const capture: InterpretationProvider = { async generate(context) {
    delivered = context
    return new MockInterpretationProvider().generate(context)
  } }
  const generated = await generateReadingInterpretation(reading, capture)
  assert.equal(generated.scene.id, "lost_item")
  assert.ok(delivered?.inferenceResult?.inferences.some((item) => item.ruleId.startsWith("lost-item.classical.body-use.")))
  assert.match(generated.result.coreJudgment, /寻物判断：.+\n体用关系：.+\n方向线索：.+\n环境提示：/)
  assert.ok(!generated.result.coreJudgment.includes("比较主要选项"))
})

test("杯子忘记在哪里完整路由至失物专项规则引擎", async () => {
  const reading = realReading("我的杯子 忘记在哪里了")
  let delivered: import("./interpretation.ts").InterpretationContext | undefined
  const capture: InterpretationProvider = { async generate(context) {
    delivered = context
    return new MockInterpretationProvider().generate(context)
  } }
  const generated = await generateReadingInterpretation(reading, capture)
  assert.equal(generated.scene.id, "lost_item")
  assert.ok(delivered?.inferenceResult?.inferences.some((item) => item.ruleId.startsWith("lost-item.classical.body-use.")))
  assert.ok(generated.result.situationAnalysis.includes("寻物判断："))
})
