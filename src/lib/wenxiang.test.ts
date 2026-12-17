import { afterEach, test } from "node:test"
import assert from "node:assert/strict"
import {
  CATEGORIES,
  CURRENT_KEY,
  DEMO,
  STORAGE_KEY,
  formatDate,
  isReading,
  loadReadings,
  readStored,
  persistReadingInterpretation,
  writeStored,
  type Reading,
} from "./wenxiang.ts"

const example: Reading = {
  id: "EXAMPLE",
  question: "下一步该如何准备？",
  category: "事业",
  createdAt: "2026-05-20T08:30:00.000Z",
  demo: true,
}

const sampleInterpretation = {
  coreJudgment: "先核实关键事实。",
  classicalEvidence: [],
  situationAnalysis: "本卦示例，模拟分析。",
  actions: ["列清事实", "安排复盘"],
  riskReminders: ["仅供反思"],
  uncertainty: "模拟解读，不是确定预测。",
}

const castStub = {
  time: { capturedAt: example.createdAt },
  result: { originalHexagram: {}, changedHexagram: {} },
} as unknown as NonNullable<Reading["casting"]>

function mockStorage() {
  const data = new Map<string, string>()
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    },
  })
  return data
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "localStorage")
})

test("reading validation rejects malformed, non-demo and invalid date records", () => {
  assert.equal(isReading(example), true)
  for (const value of [
    null,
    [],
    {},
    { ...example, question: " " },
    { ...example, category: "未知" },
    { ...example, demo: false },
    { ...example, createdAt: "invalid" },
  ]) {
    assert.equal(isReading(value), false)
  }
  assert.equal(CATEGORIES.length, 6)
})

test("local saves round-trip and corrupted records are filtered", () => {
  const data = mockStorage()
  assert.deepEqual(loadReadings(), [])
  assert.equal(
    writeStored(STORAGE_KEY, [example, null, { question: "bad" }]),
    true,
  )
  assert.deepEqual(loadReadings(), [example])
  data.set(STORAGE_KEY, "{invalid json")
  assert.deepEqual(loadReadings(), [])
  data.set(STORAGE_KEY, "{}")
  assert.deepEqual(loadReadings(), [])
})

test("completed interpretation persists on its history record and current record", () => {
  mockStorage()
  const real: Reading = {
    ...example,
    demo: false,
    casting: castStub,
  }
  const saved = persistReadingInterpretation(real, sampleInterpretation)
  assert.deepEqual(saved?.interpretation, sampleInterpretation)
  assert.deepEqual(loadReadings(), [saved])
  assert.equal(isReading(readStored(CURRENT_KEY, null)), true)
  assert.deepEqual(readStored<Reading | null>(CURRENT_KEY, null)?.interpretation, sampleInterpretation)
})

test("interpretations stay bound to their own reading ids; legacy DEMO remains valid", () => {
  mockStorage()
  const first: Reading = { ...example, id: "FIRST", demo: false, casting: castStub }
  const second: Reading = { ...first, id: "SECOND" }
  persistReadingInterpretation(first, sampleInterpretation)
  const other = { ...sampleInterpretation, coreJudgment: "另一条记录的判断。" }
  persistReadingInterpretation(second, other)
  const stored = loadReadings()
  assert.equal(stored.find((item) => item.id === "FIRST")?.interpretation?.coreJudgment, sampleInterpretation.coreJudgment)
  assert.equal(stored.find((item) => item.id === "SECOND")?.interpretation?.coreJudgment, other.coreJudgment)
  assert.equal(isReading(example), true)
})

test("legacy real readings without interpretation remain readable and incomplete results are not saved", () => {
  const legacyReal: Reading = { ...example, demo: false, casting: castStub }
  assert.equal(isReading(legacyReal), true)
  mockStorage()
  assert.equal(persistReadingInterpretation(legacyReal, { coreJudgment: "不完整" } as never), null)
  assert.deepEqual(loadReadings(), [])
})

test("unavailable storage fails safely rather than reporting success", () => {
  assert.equal(writeStored(STORAGE_KEY, [example]), false)
  assert.deepEqual(readStored(STORAGE_KEY, []), [])
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("Storage blocked")
    },
  })
  assert.deepEqual(loadReadings(), [])
  assert.equal(writeStored(STORAGE_KEY, []), false)
})

test("the fixed example has correct bottom-up trigrams and moving line", () => {
  assert.deepEqual(DEMO.lines.slice(0, 3), [false, false, true])
  assert.deepEqual(DEMO.lines.slice(3), [false, true, true])
  const changed = DEMO.lines.map((line, index) =>
    index === DEMO.movingLine - 1 ? !line : line,
  )
  assert.deepEqual(changed, DEMO.changedLines)
  assert.equal(DEMO.changedName, "巽为风")
})

test("time formatting uses readable local dates and optional seconds", () => {
  const date = new Date(2026, 4, 20, 8, 3, 6)
  assert.equal(formatDate(date), "2026.05.20  08:03")
  assert.equal(formatDate(date, true), "2026.05.20  08:03:06")
})
