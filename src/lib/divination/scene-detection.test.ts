import assert from "node:assert/strict"
import { test } from "node:test"
import { detectScene } from "./scene-detection.ts"

const samples: Array<[string, string]> = [
  ["钥匙丢了，不知道在哪里，怎么找回？", "lost_item"],
  ["我想找工作，面试该如何准备？", "career"],
  ["我的论文研究遇到瓶颈，下一步如何推进？", "study"],
  ["我和男朋友最近相处有矛盾，该怎么沟通？", "relationship"],
  ["最近的选择应该怎么权衡利弊？", "general"],
  ["手机不见了，能找回来吗？", "lost_item"],
  ["我的耳机掉在哪里了", "lost_item"],
  ["我的耳机去哪里", "lost_item"],
  ["我的钥匙找不到了", "lost_item"],
  ["我的眼镜找不到了，在哪里", "lost_item"],
  ["我的书落在哪里了", "lost_item"],
  ["我的耳机丢了", "lost_item"],
  ["我的手机不知道放哪儿了", "lost_item"],
  ["我的钱包去哪里了", "lost_item"],
  ["我的鼠标忘记在哪里了", "lost_item"],
  ["我的杯子忘记在哪里了", "lost_item"],
  ["我的杯子 忘记在哪里了", "lost_item"],
  ["我的键盘找不到了", "lost_item"],
  ["我的钥匙不见了", "lost_item"],
  ["我的耳机丢了", "lost_item"],
  ["我的钱包不知道放哪儿了", "lost_item"],
  ["我的眼罩去哪里了", "lost_item"],
  ["鼠标在哪里买", "general"],
  ["眼镜去哪里买", "general"],
  ["钥匙怎么配", "general"],
  ["手机在哪里买", "general"],
  ["书应该放在哪里", "general"],
  ["我找不到工作", "general"],
  ["杯子怎么清洗", "general"],
  ["我想买个杯子", "general"],
  ["手机不知道丢哪儿了", "lost_item"],
  ["我的东西不见了", "lost_item"],
  ["帮我找一下遗失的物品", "lost_item"],
  ["我的耳机音质怎么样？", "general"],
  ["手机电池能用多久？", "general"],
  ["我的耳机去哪里买？", "general"],
  ["眼镜去哪里买", "general"],
  ["明确表达眼镜遗失：我的眼镜丢了", "lost_item"],
  ["明确表达耳机不见：我的耳机不见了", "lost_item"],
  ["钥匙没丢，但手机不见了", "lost_item"],
  ["钥匙怎么配", "general"],
  ["手机在哪里买", "general"],
  ["书应该放在哪里", "general"],
  ["准备跳槽，下一份工作机会如何？", "career"],
  ["考研复习和考试状态如何安排？", "study"],
  ["和喜欢的人如何相处沟通？", "relationship"],
  ["找工作时感情也影响状态，该怎么处理？", "general"],
  ["", "general"],
  ["最近怎么样？", "general"],
]

for (const [question, expected] of samples) {
  test(`detects ${expected} for ${question || "empty input"}`, () => {
    const result = detectScene(question)
    assert.equal(result.scene.id, expected)
    assert.equal(result.question, question)
  })
}

test("structured lost-item request resolves shopping, loss, and mixed-sentence intent", () => {
  const expectations = [
    ["眼镜去哪里买", "general", "other", null, null],
    ["我的耳机去哪里买？", "general", "other", null, null],
    ["我的眼镜丢了", "lost_item", "lost_item", "眼镜", "personal"],
    ["我的耳机不见了", "lost_item", "lost_item", "耳机", "digitalAndOffice"],
    ["钥匙没丢，但手机不见了", "lost_item", "lost_item", "手机", "digitalAndOffice"],
  ] as const
  for (const [question, sceneId, intent, itemName, itemCategory] of expectations) {
    const result = detectScene(question)
    assert.equal(result.scene.id, sceneId, question)
    assert.equal(result.lostItemRequest.intent, intent, question)
    assert.equal(result.lostItemRequest.itemName, itemName, question)
    assert.equal(result.lostItemRequest.itemCategory, itemCategory, question)
    assert.equal(result.lostItemRequest.originalInput, question)
  }
})
