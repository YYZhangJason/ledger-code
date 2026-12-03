/** 金额与日期展示工具 */

const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function Pad(value: number): string
{
  return value < 10 ? `0${value}` : `${value}`
}

/** 按 YYYY-MM-DD 解析为本地日期，避免 iOS 下 new Date 解析失败 */
export function ParseDate(date: string): Date
{
  const [year, month, day] = date.split('-').map(item => Number(item))
  return new Date(year, (month || 1) - 1, day || 1)
}

export function GetTodayString(): string
{
  const now = new Date()
  return `${now.getFullYear()}-${Pad(now.getMonth() + 1)}-${Pad(now.getDate())}`
}

export function GetCurrentMonthKey(): string
{
  const now = new Date()
  return `${now.getFullYear()}-${Pad(now.getMonth() + 1)}`
}

export function GetCurrentYear(): string
{
  return `${new Date().getFullYear()}`
}

/** 从日期或月份中取出月份键 YYYY-MM */
export function GetMonthKey(date: string): string
{
  return date.slice(0, 7)
}

/** 保留两位小数，规避浮点误差 */
export function RoundMoney(value: number): number
{
  return Math.round(value * 100) / 100
}

/** 金额格式化为带千分位的两位小数，如 12,345.60 */
export function FormatMoney(value: number): string
{
  const fixed = Math.abs(RoundMoney(value)).toFixed(2)
  const [integer, decimal] = fixed.split('.')
  const withSeparator = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return value < 0 ? `-${withSeparator}.${decimal}` : `${withSeparator}.${decimal}`
}

/** 月份键格式化为 2026年12月 */
export function FormatMonthTitle(month: string): string
{
  const [year, monthValue] = month.split('-')
  return `${year}年${Number(monthValue)}月`
}

/** 日期格式化为 12月03日 */
export function FormatDateShort(date: string): string
{
  const value = ParseDate(date)
  return `${value.getMonth() + 1}月${Pad(value.getDate())}日`
}

/** 日期分组标题：今天 / 昨天 / 12月03日 周三 */
export function FormatDateLabel(date: string): string
{
  const today = GetTodayString()
  if (date === today)
  {
    return '今天'
  }
  const todayTime = ParseDate(today).getTime()
  const dateTime = ParseDate(date).getTime()
  if (todayTime - dateTime === 24 * 60 * 60 * 1000)
  {
    return '昨天'
  }
  return `${FormatDateShort(date)} ${WEEKDAY_NAMES[ParseDate(date).getDay()]}`
}
