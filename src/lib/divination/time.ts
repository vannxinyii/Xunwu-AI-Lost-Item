import { BRANCHES } from "./constants.ts"

export interface LocalTimeInfo {
  /** Device-local civil date fields; these are not lunar date fields. */
  localYear: number
  localMonth: number
  localDay: number
  localHour: number
  hourBranch: number
  hourBranchName: (typeof BRANCHES)[number]
  capturedAt: string
  timeZone: string
}

export function getHourBranch(hour: number): number {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError("hour must be an integer from 0 to 23")
  }
  return (Math.floor(((hour + 1) % 24) / 2) % 12) + 1
}

/** Extracts local civil-time metadata only; lunar year/month/day conversion is not performed. */
export function getLocalTimeInfo(date: Date): LocalTimeInfo {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new TypeError("date must be a valid Date")
  }
  const hourBranch = getHourBranch(date.getHours())
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!timeZone) throw new Error("The device IANA time zone is unavailable")
  return {
    localYear: date.getFullYear(),
    localMonth: date.getMonth() + 1,
    localDay: date.getDate(),
    localHour: date.getHours(),
    hourBranch,
    hourBranchName: BRANCHES[hourBranch - 1],
    capturedAt: date.toISOString(),
    timeZone,
  }
}
