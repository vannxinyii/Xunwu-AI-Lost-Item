import type {
  InterpretationContext,
  InterpretationProvider,
  InterpretationResult,
} from "./interpretation.ts"
import type { TrigramNumber } from "./types.ts"

function relationSummary(context: InterpretationContext): string {
  const { fiveElementRelation } = context.analysis
  if (!fiveElementRelation) return "体用五行关系未提供，暂不作生克判断。"
  return `体卦属${fiveElementRelation.bodyElement}，用卦属${fiveElementRelation.useElement}，关系为${fiveElementRelation.relation}。`
}

function situation(context: InterpretationContext): string {
  const { analysis } = context
  const mutual = analysis.mutualHexagram
    ? `互卦为${analysis.mutualHexagram.name}`
    : "互卦数据未提供"
  const bodyUse = analysis.bodyTrigram && analysis.useTrigram
    ? `体卦为${analysis.bodyTrigram.name}，用卦为${analysis.useTrigram.name}`
    : "体用卦数据未提供"
  return `本卦${analysis.originalHexagram.name}，${mutual}，变卦${analysis.changedHexagram.name}；第${analysis.movingLine}爻动。${bodyUse}。${relationSummary(context)}`
}

function inferenceSummary(context: InterpretationContext): string {
  const inferenceResult = context.inferenceResult
  if (!inferenceResult || inferenceResult.inferences.length === 0) {
    return `当前没有适用于此场景的规则推演结果${inferenceResult?.noConclusionReason ? `：${inferenceResult.noConclusionReason}` : "。"}`
  }
  return inferenceResult.inferences.map((inference) => `规则推演结论：${inference.conclusion}`).join("\n")
}

const TRIGRAM_MODERN_ANALOGIES: Partial<Record<TrigramNumber, string>> = {
  1: "现代场景类比（非古籍原义）：可先留意较高、开阔或圆形器物附近。",
  2: "现代场景类比（非古籍原义）：可先查看水边、破损边界或闲置角落。",
  3: "现代场景类比（非古籍原义）：可先查看明亮处、窗边或文书物品周围。",
  4: "现代场景类比（非古籍原义）：可先查看通行路线、出入口及较嘈杂的公共区域。",
  5: "现代场景类比（非古籍原义）：可先查看木质家具、植物附近或常经过的通道。",
  6: "现代场景类比（非古籍原义）：可把饮水处、洗手池附近或其他与水有关的设施作为辅助检查方向。",
  7: "现代场景类比（非古籍原义）：可谨慎查看近路、石质设施旁或贴近地面的边缘区域。",
  8: "现代场景类比（非古籍原义）：可把收纳区域、储物空间、较宽阔或靠近地面的区域作为辅助观察方向。",
}

function movingChangedTrigram(context: InterpretationContext) {
  return context.analysis.movingLine <= 3
    ? context.analysis.changedHexagram.lower
    : context.analysis.changedHexagram.upper
}

function sourceNote(sourceId?: string): string {
  if (sourceId?.includes("梅花易數/卷二") || sourceId?.includes("梅花易数/卷二")) {
    return "出处标识：《梅花易数》卷二·失物占第十五（维基文库章节定位；原文尚未导入、核验或展示）。"
  }
  return "出处标识：没有可显示的可核验篇章定位；未展示古籍原文。"
}

function lostItemClassicalEvidence(context: InterpretationContext): InterpretationResult["classicalEvidence"] {
  const hasKnownChapter = context.inferenceResult?.inferences.some((inference) =>
    inference.evidence.some((evidence) => evidence.sourceLevel === "classical_text" &&
      (evidence.sourceId?.includes("梅花易數/卷二") || evidence.sourceId?.includes("梅花易数/卷二"))),
  )
  if (!hasKnownChapter) return []
  return [{ sourceId: "《梅花易数》卷二·失物占第十五（篇章定位；原文尚未导入、核验或展示）" }]
}

function lostItemInference(context: InterpretationContext): {
  judgment: string
  analysis: string
} {
  const result = context.inferenceResult
  if (!result || result.inferences.length === 0) {
    const moving = movingChangedTrigram(context)
    const analogy = TRIGRAM_MODERN_ANALOGIES[moving.number]
    return {
      judgment: "目前没有可用的失物专项规则推演结论；请以现实排查信息为准。",
      analysis: `当前没有适用的失物规则推演结果${analogy ? ` ${analogy}` : ""}`,
    }
  }

  const relationInference = result.inferences.find((item) => item.ruleId.startsWith("lost-item.classical.body-use."))
  const movingTrigramInference = result.inferences.find((item) => item.ruleId === "lost-item.traditional.moving-trigram-priority")
  const locationInference = result.inferences.find((item) => item.ruleId.startsWith("lost-item.classical.changed-trigram."))

  const movingTrigram = movingChangedTrigram(context)
  const clueInference = locationInference
  const judgment = relationInference
    ? `寻物判断：${relationInference.conclusion}（传统术数判断）\n体用关系：${context.analysis.fiveElementRelation?.relation ?? "未提供"}\n方向线索：${clueInference ? `${clueInference.conclusion.match(/方位为([^，]+)/)?.[1] ?? "依动经卦象参考"}（象征性参考）` : "当前没有足够依据"}\n环境提示：${clueInference ? clueInference.conclusion.match(/场所物象包括：(.+?)。/)?.[1] ?? "按动经卦象谨慎参考" : "当前没有足够依据，不作具体推断"}\n说明：传统象意不是现实定位，不能据此断定能否找回。`
    : "当前没有体用关系对应的失物专项判断；不据此推断物品能否找回。"

  const classicalEvidence = locationInference?.evidence.find((item) => item.sourceLevel === "classical_text")
  const classicalLocation = locationInference
    ? `经典卦象原义：${locationInference.conclusion}`
    : "经典明文象意：没有足够的变经卦规则依据生成位置象征线索。"
  const traditionalEvidence = movingTrigramInference?.evidence.find((item) => item.sourceLevel === "traditional_rule")
  const modernLocation = movingTrigramInference
    ? "传统术数类推（非经典原文）：动爻所在经卦优先参考其变化后的经卦，另一经卦只作辅助；这一主次方法没有直接篇章出处。"
    : "传统类推：未提供动爻所在经卦的主次规则。"
  const relationEvidence = relationInference?.evidence.find((item) => item.sourceLevel === "classical_text")
  const relationNote = relationInference ? `体用关系：${context.analysis.fiveElementRelation?.bodyElement ?? "未知"}体、${context.analysis.fiveElementRelation?.useElement ?? "未知"}用，${context.analysis.fiveElementRelation?.relation ?? "关系未提供"}。` : "体用关系未提供。"
  const modernAnalogy = TRIGRAM_MODERN_ANALOGIES[movingTrigram.number]

  return {
    judgment,
    analysis: [
      `卦象变化：本卦${context.analysis.originalHexagram.name}、${context.analysis.mutualHexagram ? `互卦${context.analysis.mutualHexagram.name}` : "互卦未提供"}、变卦${context.analysis.changedHexagram.name}，第${context.analysis.movingLine}爻动。`,
      relationNote,
      `寻物判断：${relationInference?.conclusion ?? "当前没有足够体用依据形成传统判断。"}`,
      `位置象意：${classicalLocation} ${modernLocation}`,
      modernAnalogy ?? "现代场景类比：当前没有足够依据补充具体生活环境提示。",
      "互卦仅用于展示卦象变化，不作为定位依据。",
    ].join("\n"),
  }
}

function lostItemActions(question: string, context: InterpretationContext): string[] {
  const actions = ["先确认最后一次确定物品仍在身边的时间和地点；若记不清，可核对照片、消息或同行者等现实线索。"]
  const places = [
    ["学校", /学校|校园/],
    ["教室", /教室|课堂|课桌|讲台/],
    ["食堂", /食堂|餐厅|饭堂/],
    ["图书馆", /图书馆|阅览室|自习室/],
    ["宿舍", /宿舍|寝室/],
  ] as const
  const namedPlaces = places.flatMap(([name, pattern]) => {
    const match = pattern.exec(question)
    return match ? [{ name, index: match.index }] : []
  }).sort((a, b) => a.index - b.index).map(({ name }) => name)
  if (namedPlaces.length) {
    actions.push(`你提到了${namedPlaces.join("、")}，但提及顺序不能说明实际到访顺序。先按实际行动路线逆向复盘，再逐一核对这些地点；目前没有依据判断哪一处更可能。`)
  } else {
    actions.push("按实际行动路线逆向排查最后停留的地点及离开后的路线；目前没有足够地点信息来设定场所优先级。")
  }
  const movingTrigram = movingChangedTrigram(context)
  const modernAnalogy = TRIGRAM_MODERN_ANALOGIES[movingTrigram.number]
  const locationInference = context.inferenceResult?.inferences.find((item) => item.ruleId.startsWith("lost-item.classical.changed-trigram."))
  const locationCue = locationInference?.conclusion.match(/方位为([^，]+)，场所物象包括：(.+?)。/)
  const actionLocation = locationCue
    ? `依本次动经卦象「${locationCue[1]}」方向作象征性参考，按路线回查${locationCue[2]}相关环境；`
    : "目前没有足够的位置推演依据，按路线回查最后停留处；"
  actions.push(`${actionLocation}${modernAnalogy ? `${modernAnalogy} ` : "没有足够依据补充具体生活类比。 "}这只是辅助观察方向，不是实际位置判断。以最后确认物品在身边的地点为参照，再核对真实路线和相关场所，并向相关场所管理人员或失物招领处询问。`)
  return actions
}

function sceneText(context: InterpretationContext): {
  judgment: string
  actions: string[]
  focus: string
} {
  const question = context.question.trim() || "（未提供问题内容）"
  const focus = context.scene.focusDimensions.join("、")
  switch (context.scene.id) {
    case "lost_item":
      const lost = lostItemInference(context)
      return {
        judgment: lost.judgment,
        actions: lostItemActions(question, context),
        focus: lost.analysis,
      }
    case "career":
      return {
        judgment: `当前更建议先提高申请材料与目标岗位的匹配度，再分批投递并跟进；卦象不能判断录用结果。问题：${question}`,
        actions: ["选定三类目标岗位，逐项列出必须条件和可补足条件。", "按岗位描述改写简历中的相关经历，并请可信任的人校对。", "记录投递日期、联系人和跟进时间，每周复盘回应情况。"],
        focus,
      }
    case "study":
      return {
        judgment: `建议先把当前研究瓶颈写成一个可验证的问题，再用材料和方法逐项检验；卦象不能替代论证。问题：${question}`,
        actions: ["用一段话写清研究问题、已有证据和仍缺的信息。", "列出关键论点对应的来源或数据，标记尚未核实之处。", "拆分下一周可完成的阅读、实验或写作任务并安排时间。"],
        focus,
      }
    case "relationship":
      return {
        judgment: `建议先围绕一件具体事件沟通彼此的感受、需求和边界，再讨论可执行的相处约定；不能据卦象推断对方内心。问题：${question}`,
        actions: ["选择双方都能专注的时间，只讨论一个近期具体分歧。", "用“我感到／我需要”表达体验，并询问对方的看法。", "把双方认可的下一步约定说清楚，同时尊重拒绝和暂停沟通的边界。"],
        focus,
      }
    default:
      return {
        judgment: `就你提出的问题，建议先核实关键事实并比较主要选项的成本，再采取一个可逆的小步骤；目前不据卦象断定现实结果。问题：${question}`,
        actions: ["把当前已确认的事实与尚未确认的判断分开记录。", "列出两个主要选项各自的收益、成本和可逆性。", "选一个一周内可完成、风险较低的步骤，并设定复盘时间。"],
        focus,
      }
  }
}

export class MockInterpretationProvider implements InterpretationProvider {
  async generate(context: InterpretationContext): Promise<InterpretationResult> {
    const scene = sceneText(context)
    const configuredBoundaries = context.scene.boundaries
    return {
      coreJudgment: context.scene.id === "lost_item" ? scene.judgment : `[模拟解读] ${scene.judgment}`,
      classicalEvidence: context.scene.id === "lost_item" ? lostItemClassicalEvidence(context) : [],
      situationAnalysis: `${situation(context)} ${context.scene.id === "lost_item" ? `${scene.focus} 卦象不提供真实定位，不能据此放弃现实寻找。` : `${inferenceSummary(context)} 本场景关注${scene.focus}。以上是依据传入数据的模拟分析，不是古籍引文。`}`,
      actions: scene.actions,
      riskReminders: context.scene.id === "lost_item"
        ? ["传统方位与物象不构成真实定位，也不能保证找回；请以路线回溯和场所核查为准。"]
        : [...configuredBoundaries, "卦象只提供反思线索，不能替代现实核查或专业意见。"],
      uncertainty: context.scene.id === "lost_item"
        ? "卦象只提供传统象征参考，不能确认物品的现实位置或能否找回；请依据最后确认时间、实际路线和场所核查结果继续寻找。"
        : "这是规则模板生成的模拟解读，不是真实 AI 输出或确定性预测；问题信息和可用分析字段有限，未提供的背景不会作推断。",
    }
  }
}
