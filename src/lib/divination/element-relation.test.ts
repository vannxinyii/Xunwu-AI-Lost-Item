import assert from "node:assert/strict"
import { test } from "node:test"
import type { FiveElement } from "./interpretation.ts"
import { determineFiveElementRelation } from "./element-relation.ts"

const elements: FiveElement[] = ["木", "火", "土", "金", "水"]
const expected: Record<FiveElement, Record<FiveElement, string>> = {
  木: { 木: "比和", 火: "体生用", 土: "体克用", 金: "用克体", 水: "用生体" },
  火: { 木: "用生体", 火: "比和", 土: "体生用", 金: "体克用", 水: "用克体" },
  土: { 木: "用克体", 火: "用生体", 土: "比和", 金: "体生用", 水: "体克用" },
  金: { 木: "体克用", 火: "用克体", 土: "用生体", 金: "比和", 水: "体生用" },
  水: { 木: "体生用", 火: "体克用", 土: "用克体", 金: "用生体", 水: "比和" },
}

test("calculates all five-element relations with correct body/use direction", () => {
  for (const body of elements) {
    for (const use of elements) {
      assert.equal(determineFiveElementRelation(body, use), expected[body][use], `${body}体、${use}用`)
    }
  }
})

test("covers each named relation", () => {
  const relations = new Set(elements.flatMap((body) =>
    elements.map((use) => determineFiveElementRelation(body, use)),
  ))
  assert.deepEqual([...relations].sort(), ["体克用", "体生用", "用克体", "用生体", "比和"].sort())
})
