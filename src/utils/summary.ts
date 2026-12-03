import type {
  Category,
  CategorySummary,
  LedgerRecord,
  MonthSummary,
  RecordType,
  Summary
} from '../types/ledger'
import { GetMonthKey, RoundMoney } from './format'

/** 计算收入、支出与结余 */
export function SumRecords(records: LedgerRecord[]): Summary
{
  let income = 0
  let expense = 0
  records.forEach(item =>
  {
    if (item.type === 'income')
    {
      income += item.amount
    }
    else
    {
      expense += item.amount
    }
  })
  income = RoundMoney(income)
  expense = RoundMoney(expense)
  return { income, expense, balance: RoundMoney(income - expense) }
}

/** 按月份筛选，month 格式 YYYY-MM */
export function FilterByMonth(
  records: LedgerRecord[],
  month: string
): LedgerRecord[]
{
  return records.filter(item => GetMonthKey(item.date) === month)
}

/** 按年份筛选，year 格式 YYYY */
export function FilterByYear(
  records: LedgerRecord[],
  year: string
): LedgerRecord[]
{
  return records.filter(item => item.date.slice(0, 4) === year)
}

/** 按收支类型与分类筛选，type 或 categoryId 传 all 表示不限 */
export function FilterRecords(
  records: LedgerRecord[],
  type: RecordType | 'all',
  categoryId: string
): LedgerRecord[]
{
  return records.filter(item =>
  {
    if (type !== 'all' && item.type !== type)
    {
      return false
    }
    if (categoryId !== 'all' && item.categoryId !== categoryId)
    {
      return false
    }
    return true
  })
}

/** 按分类汇总某一收支类型的数据，金额降序 */
export function SummarizeByCategory(
  records: LedgerRecord[],
  categories: Category[],
  type: RecordType
): CategorySummary[]
{
  const nameMap: Record<string, string> = {}
  categories.forEach(item =>
  {
    nameMap[item.id] = item.name
  })

  const bucket: Record<string, { total: number; count: number }> = {}
  let total = 0
  records.forEach(item =>
  {
    if (item.type !== type)
    {
      return
    }
    total += item.amount
    const current = bucket[item.categoryId] || { total: 0, count: 0 }
    current.total += item.amount
    current.count += 1
    bucket[item.categoryId] = current
  })

  return Object.keys(bucket)
    .map(categoryId => ({
      categoryId,
      categoryName: nameMap[categoryId] || '未分类',
      type,
      total: RoundMoney(bucket[categoryId].total),
      count: bucket[categoryId].count,
      percent: total > 0
        ? Math.round((bucket[categoryId].total / total) * 100)
        : 0
    }))
    .sort((left, right) => right.total - left.total)
}

/** 统计某一年 12 个月的收支汇总 */
export function SummarizeByMonth(
  records: LedgerRecord[],
  year: string
): MonthSummary[]
{
  const yearRecords = FilterByYear(records, year)
  const result: MonthSummary[] = []
  for (let month = 1; month <= 12; month += 1)
  {
    const monthKey = `${year}-${month < 10 ? '0' : ''}${month}`
    const monthRecords = FilterByMonth(yearRecords, monthKey)
    const summary = SumRecords(monthRecords)
    result.push({
      month: monthKey,
      count: monthRecords.length,
      ...summary
    })
  }
  return result
}
