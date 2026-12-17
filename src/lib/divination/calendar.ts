import solarLunar from "solarlunar"

const MIN_SOLAR_YEAR = 1900
const MAX_SOLAR_YEAR = 2100
const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const

export interface LunarDateInfo {
  lunarYear: number
  lunarMonth: number
  lunarDay: number
  isLeapMonth: boolean
  yearBranch: number
  yearBranchName: (typeof EARTHLY_BRANCHES)[number]
}

/** Convert a captured device-local date to its Chinese lunar date. */
export function getLunarDate(date: Date): LunarDateInfo {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new TypeError("请提供有效的日期时间")
  }

  const solarYear = date.getFullYear()
  if (solarYear < MIN_SOLAR_YEAR || solarYear > MAX_SOLAR_YEAR) {
    throw new RangeError(`农历转换仅支持公历 ${MIN_SOLAR_YEAR} 至 ${MAX_SOLAR_YEAR} 年`)
  }

  let converted: ReturnType<typeof solarLunar.solar2lunar>
  try {
    converted = solarLunar.solar2lunar(solarYear, date.getMonth() + 1, date.getDate())
  } catch {
    throw new Error("农历转换失败，请检查输入日期")
  }

  if (
    converted === -1 ||
    !Number.isInteger(converted.lYear) ||
    !Number.isInteger(converted.lMonth) ||
    !Number.isInteger(converted.lDay) ||
    converted.lMonth < 1 || converted.lMonth > 12 ||
    converted.lDay < 1 || converted.lDay > 30 ||
    typeof converted.isLeap !== "boolean"
  ) {
    throw new Error("农历转换未返回有效日期")
  }

  // Earthly-branch years cycle from 甲子 (year 4) and follow the lunar year,
  // not the library's gzYear field (which can use a 立春 boundary).
  const yearBranch = ((converted.lYear - 4) % 12 + 12) % 12 + 1

  return {
    lunarYear: converted.lYear,
    lunarMonth: converted.lMonth,
    lunarDay: converted.lDay,
    isLeapMonth: converted.isLeap,
    yearBranch,
    yearBranchName: EARTHLY_BRANCHES[yearBranch - 1],
  }
}
