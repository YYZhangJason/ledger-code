import { useMemo, useState } from 'react'
import { View, Text, Picker } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'

import type { Category, LedgerRecord, RecordType } from '../../types/ledger'
import { GetCurrentUser } from '../../services/auth'
import { LoadCategories, LoadRecords } from '../../services/ledger'
import { FilterByMonth, FilterRecords, SumRecords } from '../../utils/summary'
import {
  FormatDateLabel,
  FormatDateShort,
  FormatMoney,
  FormatMonthTitle,
  GetCurrentMonthKey
} from '../../utils/format'
import './index.scss'

interface RecordGroup {
  date: string
  label: string
  records: LedgerRecord[]
  income: number
  expense: number
}

const TYPE_TABS: { value: 'all' | RecordType; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' }
]

/** 按日期分组，保持记录原有倒序 */
function GroupRecords(records: LedgerRecord[]): RecordGroup[]
{
  const groups: RecordGroup[] = []
  records.forEach(record =>
  {
    let group = groups[groups.length - 1]
    if (!group || group.date !== record.date)
    {
      group = {
        date: record.date,
        label: FormatDateLabel(record.date),
        records: [],
        income: 0,
        expense: 0
      }
      groups.push(group)
    }
    group.records.push(record)
    if (record.type === 'income')
    {
      group.income += record.amount
    }
    else
    {
      group.expense += record.amount
    }
  })
  return groups
}

export default function Index()
{
  const [records, setRecords] = useState<LedgerRecord[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [month, setMonth] = useState<string>(GetCurrentMonthKey())
  const [typeFilter, setTypeFilter] = useState<'all' | RecordType>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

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

  const monthRecords = useMemo(
    () => FilterByMonth(records, month),
    [records, month]
  )

  const summary = useMemo(() => SumRecords(monthRecords), [monthRecords])

  const visibleRecords = useMemo(
    () => FilterRecords(monthRecords, typeFilter, categoryFilter),
    [monthRecords, typeFilter, categoryFilter]
  )

  const groups = useMemo(() => GroupRecords(visibleRecords), [visibleRecords])

  const filterCategories = useMemo(
    () => categories.filter(
      item => typeFilter === 'all' || item.type === typeFilter
    ),
    [categories, typeFilter]
  )

  const categoryNameMap = useMemo(() =>
  {
    const map: Record<string, Category> = {}
    categories.forEach(item =>
    {
      map[item.id] = item
    })
    return map
  }, [categories])

  const handleTypeChange = (value: 'all' | RecordType) =>
  {
    setTypeFilter(value)
    setCategoryFilter('all')
  }

  const handleOpenRecord = (id?: string) =>
  {
    const url = id
      ? `/pages/record/index?id=${id}`
      : '/pages/record/index'
    Taro.navigateTo({ url })
  }

  return (
    <View className='page bill-page'>
      <View className='summary-card card'>
        <View className='summary-header'>
          <Picker
            mode='date'
            fields='month'
            value={month}
            onChange={event => setMonth(event.detail.value)}
          >
            <View className='month-trigger'>
              <Text className='month-text'>{FormatMonthTitle(month)}</Text>
              <View className='month-arrow' />
            </View>
          </Picker>
          <Text className='summary-count'>{monthRecords.length} 笔记录</Text>
        </View>

        <Text className='summary-label'>本月结余（元）</Text>
        <Text
          className={
            'summary-balance ' +
            (summary.balance < 0 ? 'amount-expense' : '')
          }
        >
          {FormatMoney(summary.balance)}
        </Text>

        <View className='summary-row'>
          <View className='summary-item'>
            <Text className='summary-item-label'>收入</Text>
            <Text className='summary-item-value amount-income'>
              {FormatMoney(summary.income)}
            </Text>
          </View>
          <View className='summary-divider' />
          <View className='summary-item'>
            <Text className='summary-item-label'>支出</Text>
            <Text className='summary-item-value amount-expense'>
              {FormatMoney(summary.expense)}
            </Text>
          </View>
        </View>
      </View>

      <View className='filter-bar'>
        <View className='type-tabs'>
          {TYPE_TABS.map(tab => (
            <View
              key={tab.value}
              className={
                'type-tab ' +
                (typeFilter === tab.value ? 'type-tab-active' : '')
              }
              onClick={() => handleTypeChange(tab.value)}
            >
              {tab.label}
            </View>
          ))}
        </View>

        <View className='category-chips'>
          <View
            className={
              'chip ' + (categoryFilter === 'all' ? 'chip-active' : '')
            }
            onClick={() => setCategoryFilter('all')}
          >
            全部类型
          </View>
          {filterCategories.map(item => (
            <View
              key={item.id}
              className={
                'chip ' + (categoryFilter === item.id ? 'chip-active' : '')
              }
              onClick={() => setCategoryFilter(item.id)}
            >
              {item.name}
            </View>
          ))}
        </View>
      </View>

      {groups.length === 0 ? (
        <View className='card empty-card'>
          <View className='empty'>
            本月还没有记录
            <Text className='empty-hint'>点击下方按钮记下第一笔收支</Text>
          </View>
          <View className='empty-action' onClick={() => handleOpenRecord()}>
            开始记账
          </View>
        </View>
      ) : (
        groups.map(group => (
          <View className='group' key={group.date}>
            <View className='group-header'>
              <Text className='group-date'>{group.label}</Text>
              <Text className='group-total'>
                支 {FormatMoney(group.expense)} · 收 {FormatMoney(group.income)}
              </Text>
            </View>
            <View className='card record-list'>
              {group.records.map(record =>
              {
                const category = categoryNameMap[record.categoryId]
                const name = category ? category.name : '未分类'
                return (
                  <View
                    className='record-item'
                    key={record.id}
                    onClick={() => handleOpenRecord(record.id)}
                  >
                    <View
                      className={
                        'record-icon ' +
                        (record.type === 'expense'
                          ? 'record-icon-expense'
                          : 'record-icon-income')
                      }
                    >
                      {name.slice(0, 1)}
                    </View>
                    <View className='record-main'>
                      <Text className='record-name'>{name}</Text>
                      <Text className='record-note'>
                        {record.note || FormatDateShort(record.date)}
                      </Text>
                    </View>
                    <Text
                      className={
                        'record-amount ' +
                        (record.type === 'expense'
                          ? 'amount-expense'
                          : 'amount-income')
                      }
                    >
                      {record.type === 'expense' ? '-' : '+'}
                      {FormatMoney(record.amount)}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>
        ))
      )}

      <View className='fab' onClick={() => handleOpenRecord()}>
        <Text className='fab-plus'>+</Text>
        <Text className='fab-text'>记一笔</Text>
      </View>
    </View>
  )
}
