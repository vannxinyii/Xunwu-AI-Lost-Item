import { calculateTimeCasting } from "./calculate.ts"
import { getLunarDate } from "./calendar.ts"
import { getLocalTimeInfo } from "./time.ts"

export interface CurrentTimeCastingResult {
  result: ReturnType<typeof calculateTimeCasting>
  time: {
    capturedAt: string
    timeZone: string
    localYear: number
    localMonth: number
    localDay: number
    localHour: number
    hourBranch: number
    hourBranchName: string
  }
  calendar: ReturnType<typeof getLunarDate>
}

/** Captures device time once, converts its local date, then performs time divination. */
export function castByCurrentTime(): CurrentTimeCastingResult {
  const capturedDate = new Date()
  const time = getLocalTimeInfo(capturedDate)
  const calendar = getLunarDate(capturedDate)
  const result = calculateTimeCasting({
    yearBranch: calendar.yearBranch,
    lunarMonth: calendar.lunarMonth,
    lunarDay: calendar.lunarDay,
    hourBranch: time.hourBranch,
    isLeapMonth: calendar.isLeapMonth,
    capturedAt: time.capturedAt,
    timeZone: time.timeZone,
  })

  return { result, time, calendar }
}
