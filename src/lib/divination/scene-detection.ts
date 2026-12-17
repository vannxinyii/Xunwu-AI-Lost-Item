import { SCENES, SCENE_KEYWORDS } from "./scenes.ts"
import type { LostItemRequest, SceneConfig } from "./interpretation.ts"
import { LOST_ITEM_OBJECT_CATEGORIES } from "./scenes.ts"

export interface SceneDetectionResult {
  question: string
  scene: SceneConfig
  lostItemRequest: LostItemRequest
}

const EXPLICIT_LOSS_INTENT = /丢|遗失|找不到|找不着|不见|掉|落|忘记|忘了|不知道.{0,4}(放|在哪|哪里)|寻找/
const EXCLUDED_INTENT = /没(?:有)?丢|还在|已经找(?:到|回)|找回来了|补办|挂失|怎么配|配钥匙|哪(?:里|儿)能修|怎么修|想买|要买|购买|清洗|放在哪里比较好|应该放在哪里|(?:去哪里|去哪儿|哪里|哪儿)买|哪里可以买|哪儿可以买/
const NON_PHYSICAL = /电脑里(?:的)?|手机里(?:的)?|硬盘|网盘|云盘|电子版|文件|文档|论文|照片|视频|数据|账号|密码|朋友|同事|宠物|猫|狗/

const KNOWN_ITEMS = new Map(Object.entries(LOST_ITEM_OBJECT_CATEGORIES).flatMap(([category, names]) => names.map((name) => [name, category] as const)))

function extractItem(question: string): { name: string; category: string } | null {
  for (const [name, category] of [...KNOWN_ITEMS].sort(([a], [b]) => b.length - a.length)) {
    if (question.includes(name)) return { name, category }
  }
  const match = question.match(/(?:我的|我那个|那个|昨天那个|随身的|桌上的)?([\u4e00-\u9fa5A-Za-z0-9]{2,12}(?:工具|摆件|物件|物品))(?=找不到|找不着|不见|丢|遗失|忘记|忘了|不知道|去哪里|去哪儿)/)
  return match ? { name: match[1], category: "其他物品" } : null
}

export function detectScene(question: string): SceneDetectionResult {
  const normalizedQuestion = question.toLowerCase()
  const segments = normalizedQuestion.split(/[，。；,;]/)
  const activeSegment = segments.find((part) => EXPLICIT_LOSS_INTENT.test(part) && !EXCLUDED_INTENT.test(part) && !NON_PHYSICAL.test(part))
  const excluded = !activeSegment && EXCLUDED_INTENT.test(normalizedQuestion)
  const nonPhysical = !activeSegment && NON_PHYSICAL.test(normalizedQuestion)
  const item = extractItem(activeSegment ?? normalizedQuestion)
  const explicitlyLost = !!activeSegment && !nonPhysical
  const scores = Object.entries(SCENE_KEYWORDS).map(([id, groups]) => {
    const matchedGroups = groups.filter((group) => group.some((keyword) => normalizedQuestion.includes(keyword.toLowerCase())))
    // A lost-item classification requires both loss intent and an object term;
    // merely asking about a phone or headphones is not enough.
    const purchaseIntent = /(?:去哪里|去哪儿|哪里|哪儿)买|哪里可以买|哪儿可以买|购买/.test(normalizedQuestion)
    const asksWhereItemWent = /(?:去哪里|去哪儿)/.test(normalizedQuestion) && !purchaseIntent
    const hasLossIntent = matchedGroups.includes(groups[0]) && !purchaseIntent
    const hasLossAndObject = id !== "lost_item" || (!excluded && !nonPhysical && (explicitlyLost || (matchedGroups.includes(groups[1]) && (hasLossIntent || asksWhereItemWent))))
    return { id, score: hasLossAndObject ? matchedGroups.length : 0 }
  }).sort((a, b) => b.score - a.score)
  const [top, second] = scores
  const sceneId = top.score >= 2 && top.score > (second?.score ?? 0) ? top.id : "general"
  const isLost = sceneId === "lost_item" && !excluded && !nonPhysical
  return {
    question,
    scene: SCENES[isLost ? "lost_item" : sceneId],
    lostItemRequest: {
      intent: isLost ? "lost_item" : (explicitlyLost || excluded || nonPhysical ? "other" : "uncertain"),
      itemName: isLost ? item?.name ?? null : null,
      itemCategory: isLost ? item?.category ?? null : null,
      originalInput: question,
    },
  }
}
