import { execFileSync } from "node:child_process"
import assert from "node:assert/strict"
import { test } from "node:test"
import { getLunarDate } from "./calendar.ts"

function localDate(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day, 12)
}

const cases = [
  { label: "A", solar: [2024, 2, 10], lunar: [2024, 1, 1], branch: 5, branchName: "辰", leap: false },
  { label: "B", solar: [2025, 1, 28], lunar: [2024, 12, 29], branch: 5, branchName: "辰", leap: false },
  { label: "C", solar: [2025, 1, 29], lunar: [2025, 1, 1], branch: 6, branchName: "巳", leap: false },
  { label: "D", solar: [2023, 2, 20], lunar: [2023, 2, 1], branch: 4, branchName: "卯", leap: false },
  { label: "E", solar: [2023, 3, 22], lunar: [2023, 2, 1], branch: 4, branchName: "卯", leap: true },
] as const

for (const sample of cases) {
  test(`HKO calendar sample ${sample.label}`, () => {
    const result = getLunarDate(localDate(sample.solar[0], sample.solar[1], sample.solar[2]))
    assert.deepEqual(
      [result.lunarYear, result.lunarMonth, result.lunarDay],
      sample.lunar,
    )
    assert.equal(result.yearBranch, sample.branch)
    assert.equal(result.yearBranchName, sample.branchName)
    assert.equal(result.isLeapMonth, sample.leap)
  })
}

test("same local civil date converts identically in different device time zones", () => {
  const script = `import { getLunarDate } from './src/lib/divination/calendar.ts'; console.log(JSON.stringify(getLunarDate(new Date(2023, 2, 22, 12))))`
  const convertInZone = (timeZone: string) => JSON.parse(execFileSync(
    process.execPath,
    ["--experimental-strip-types", "--input-type=module", "-e", script],
    { cwd: process.cwd(), env: { ...process.env, TZ: timeZone }, encoding: "utf8" },
  ))

  assert.deepEqual(convertInZone("Asia/Shanghai"), convertInZone("America/Los_Angeles"))
})

test("rejects invalid dates and years outside the supported solar range", () => {
  assert.throws(() => getLunarDate(new Date(Number.NaN)), /有效的日期时间/)
  assert.throws(() => getLunarDate(localDate(1899, 12, 31)), /1900 至 2100 年/)
  assert.throws(() => getLunarDate(localDate(2101, 1, 1)), /1900 至 2100 年/)
})
