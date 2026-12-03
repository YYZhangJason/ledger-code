import { useMemo, useState } from 'react'
import { View, Text } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'

import type { Category, CategorySummary, LedgerRecord } from '../../types/ledger'
import { GetCurrentUser } from '../../services/auth'
import { LoadCategories, LoadRecords } from '../../services/ledger'
import {
  FilterByMonth,
  FilterByYear,
  SummarizeByCategory,
  SummarizeByMonth,
  SumRecords
} from '../../utils/summary'
import {
  FormatMoney,
  FormatMonthTitle,
  GetCurrentMonthKey,
  GetCurrentYear
} from '../../utils/format'
import './index.scss'

type Scope = 'month' | 'year'

/** 计算相邻月份，delta 为 1 或 -1 */
function ShiftMonth(month: string, delta: number): string
{
  const [year, monthValue] = month.split('-').map(item => Number(item))
  const date = new Date(year, monthValue - 1 + delta, 1)
  const nextMonth = date.getMonth() + 1
  return `${date.getFullYear()}-${nextMonth < 10 ? '0' : ''}${nextMonth}`
}

interface BreakdownProps {
  title: string
  type: 'expense' | 'income'
  items: CategorySummary[]
  total: number
}

function CategoryBreakdown({ title, type, items, total }: BreakdownProps)
{
  return (
    <View className='card breakdown-card'>
      <View className='card-header'>
        <Text className='section-title'>{title}</Text>
        <Text className='section-subtitle'>合计 {FormatMoney(total)}</Text>
      </View>
      {items.length === 0 ? (
        <View className='breakdown-empty'>暂无数据</View>
      ) : (
        items.map(item => (
          <View className='breakdown-row' key={item.categoryId}>
            <View className='breakdown-top'>
              <View className='breakdown-name'>
                <View className={`dot dot-${type}`} />
                <Text className='breakdown-text'>{item.categoryName}</Text>
                <Text className='breakdown-count'>{item.count} 笔</Text>
              </View>
              <Text className={`breakdown-amount amount-${type}`}>
                {FormatMoney(item.total)}
              </Text>
            </View>
            <View className='bar-track'>
              <View
                className={`bar-fill bar-${type}`}
                style={{ width: `${item.percent}%` }}
              />
            </View>
            <Text className='breakdown-percent'>{item.percent}%</Text>
          </View>
        ))
      )}
    </View>
  )
}

export default function Stats()
{
  const [records, setRecords] = useState<LedgerRecord[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [scope, setScope] = useState<Scope>('month')
  const [month, setMonth] = useState<string>(GetCurrentMonthKey())
  const [year, setYear] = useState<string>(GetCurrentYear())

  useDidShow(() =>
  {
    if (!GetCurrentUser())
    {
      Taro.reLaunch({ url: '/pages/login/index' })
      return
    }
    setRecords(LoadRecords())
    setCategories(LoadCategories())
  })

  const periodRecords = useMemo(
    () => (scope === 'month'
      ? FilterByMonth(records, month)
      : FilterByYear(records, year)),
    [records, scope, month, year]
  )

  const summary = useMemo(() => SumRecords(periodRecords), [periodRecords])

  const expenseItems = useMemo(
    () => SummarizeByCategory(periodRecords, categories, 'expense'),
    [periodRecords, categories]
  )

  const incomeItems = useMemo(
    () => SummarizeByCategory(periodRecords, categories, 'income'),
    [periodRecords, categories]
  )

  const monthlySummaries = useMemo(
    () => SummarizeByMonth(records, year),
    [records, year]
  )

  const handleShift = (delta: number) =>
  {
    if (scope === 'month')
    {
      setMonth(ShiftMonth(month, delta))
      return
    }
    setYear(`${Number(year) + delta}`)
  }

  const periodTitle = scope === 'month'
    ? FormatMonthTitle(month)
    : `${year}年`

  return (
    <View className='page stats-page'>
      <View className='scope-switch'>
        <View
          className={
            'scope-item ' + (scope === 'month' ? 'scope-item-active' : '')
          }
          onClick={() => setScope('month')}
        >
          月度汇总
        </View>
        <View
          className={
            'scope-item ' + (scope === 'year' ? 'scope-item-active' : '')
          }
          onClick={() => setScope('year')}
        >
          年度汇总
        </View>
      </View>

      <View className='period-bar'>
        <View className='period-arrow' onClick={() => handleShift(-1)}>
          <View className='chevron chevron-left' />
        </View>
        <View className='period-center'>
          <Text className='period-text'>{periodTitle}</Text>
          <Text className='period-count'>{periodRecords.length} 笔记录</Text>
        </View>
        <View className='period-arrow' onClick={() => handleShift(1)}>
          <View className='chevron chevron-right' />
        </View>
      </View>

      <View className='card overview-card'>
        <View className='overview-item'>
          <Text className='overview-label'>收入</Text>
          <Text className='overview-value amount-income'>
            {FormatMoney(summary.income)}
          </Text>
        </View>
        <View className='overview-divider' />
        <View className='overview-item'>
          <Text className='overview-label'>支出</Text>
          <Text className='overview-value amount-expense'>
            {FormatMoney(summary.expense)}
          </Text>
        </View>
        <View className='overview-divider' />
        <View className='overview-item'>
          <Text className='overview-label'>结余</Text>
          <Text
            className={
              'overview-value ' +
              (summary.balance < 0 ? 'amount-expense' : 'amount-income')
            }
          >
            {FormatMoney(summary.balance)}
          </Text>
        </View>
      </View>

      <CategoryBreakdown
        title='支出构成'
        type='expense'
        items={expenseItems}
        total={summary.expense}
      />

      <CategoryBreakdown
        title='收入构成'
        type='income'
        items={incomeItems}
        total={summary.income}
      />

      {scope === 'year' ? (
        <View className='card month-card'>
          <View className='card-header'>
            <Text className='section-title'>月度明细</Text>
            <Text className='section-subtitle'>{year}年</Text>
          </View>
          <View className='month-row month-head'>
            <Text className='month-cell month-name'>月份</Text>
            <Text className='month-cell'>收入</Text>
            <Text className='month-cell'>支出</Text>
            <Text className='month-cell'>结余</Text>
          </View>
          {monthlySummaries.map(item => (
            <View
              className={
                'month-row ' + (item.count === 0 ? 'month-row-empty' : '')
              }
              key={item.month}
            >
              <Text className='month-cell month-name'>
                {Number(item.month.slice(5))}月
              </Text>
              <Text className='month-cell'>{FormatMoney(item.income)}</Text>
              <Text className='month-cell'>{FormatMoney(item.expense)}</Text>
              <Text
                className={
                  'month-cell ' +
                  (item.balance < 0 ? 'amount-expense' : 'month-balance')
                }
              >
                {FormatMoney(item.balance)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
