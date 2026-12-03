import Taro from '@tarojs/taro'

import type { Category, LedgerRecord, RecordType } from '../types/ledger'
import { GetCurrentUser, GetUserScopedKey } from './auth'

/** 记录存储键前缀，实际键会追加用户标识 */
const RECORD_KEY = 'ledger_records_v1'
/** 分类存储键前缀，实际键会追加用户标识 */
const CATEGORY_KEY = 'ledger_categories_v1'

/** 生成当前登录用户对应的存储键，未登录时回退到公共键 */
function GetScopedKey(baseKey: string): string
{
  const user = GetCurrentUser()
  return user ? GetUserScopedKey(baseKey, user.id) : baseKey
}

/** 首次使用时的默认分类 */
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: '餐饮', type: 'expense' },
  { id: 'transport', name: '交通', type: 'expense' },
  { id: 'shopping', name: '购物', type: 'expense' },
  { id: 'housing', name: '居住', type: 'expense' },
  { id: 'entertainment', name: '娱乐', type: 'expense' },
  { id: 'medical', name: '医疗', type: 'expense' },
  { id: 'other-expense', name: '其他', type: 'expense' },
  { id: 'salary', name: '工资', type: 'income' },
  { id: 'bonus', name: '奖金', type: 'income' },
  { id: 'investment', name: '理财', type: 'income' },
  { id: 'part-time', name: '兼职', type: 'income' },
  { id: 'other-income', name: '其他收入', type: 'income' }
]

/** 生成唯一标识 */
export function GenerateId(): string
{
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function IsRecordType(value: unknown): value is RecordType
{
  return value === 'expense' || value === 'income'
}

/** 读取分类，存储缺失或损坏时回退到默认分类 */
export function LoadCategories(): Category[]
{
  const raw = Taro.getStorageSync(GetScopedKey(CATEGORY_KEY))
  if (!Array.isArray(raw))
  {
    return DEFAULT_CATEGORIES.map(item => ({ ...item }))
  }
  const list = raw.filter(
    (item): item is Category =>
      !!item && typeof item.id === 'string' && typeof item.name === 'string' &&
      IsRecordType(item.type)
  )
  return list
}

export function SaveCategories(list: Category[]): void
{
  Taro.setStorageSync(GetScopedKey(CATEGORY_KEY), list)
}

/** 读取全部记录，按日期与创建时间倒序 */
export function LoadRecords(): LedgerRecord[]
{
  const raw = Taro.getStorageSync(GetScopedKey(RECORD_KEY))
  if (!Array.isArray(raw))
  {
    return []
  }
  const list = raw.filter(
    (item): item is LedgerRecord =>
      !!item && typeof item.id === 'string' && typeof item.amount === 'number' &&
      typeof item.date === 'string' && IsRecordType(item.type)
  )
  return list.sort((left, right) =>
  {
    if (left.date === right.date)
    {
      return right.createdAt - left.createdAt
    }
    return left.date < right.date ? 1 : -1
  })
}

export function SaveRecords(list: LedgerRecord[]): void
{
  Taro.setStorageSync(GetScopedKey(RECORD_KEY), list)
}

export function FindRecord(id: string): LedgerRecord | undefined
{
  return LoadRecords().find(item => item.id === id)
}

/** 新增或更新一条记录，返回更新后的记录列表 */
export function UpsertRecord(record: LedgerRecord): void
{
  const list = LoadRecords()
  const index = list.findIndex(item => item.id === record.id)
  if (index >= 0)
  {
    list[index] = record
  }
  else
  {
    list.push(record)
  }
  SaveRecords(list)
}

export function RemoveRecord(id: string): void
{
  SaveRecords(LoadRecords().filter(item => item.id !== id))
}

/** 统计某分类被使用的记录数 */
export function CountRecordsByCategory(categoryId: string): number
{
  return LoadRecords().filter(item => item.categoryId === categoryId).length
}

/**
 * 新增自定义分类
 * @param name 分类名称，已去除首尾空格
 * @param type 收支类型
 * @returns 新增的分类；名称为空或同类型下重名时返回 null
 */
export function AddCategory(name: string, type: RecordType): Category | null
{
  const trimmed = name.trim()
  if (!trimmed)
  {
    return null
  }
  const list = LoadCategories()
  const duplicated = list.some(
    item => item.type === type && item.name === trimmed
  )
  if (duplicated)
  {
    return null
  }
  const category: Category = { id: GenerateId(), name: trimmed, type }
  SaveCategories([...list, category])
  return category
}

export function RemoveCategory(id: string): void
{
  SaveCategories(LoadCategories().filter(item => item.id !== id))
}

/**
 * 调整分类在当前收支类型内的顺序
 * @param id 分类唯一标识
 * @param direction 调整方向，-1 上移，1 下移
 * @returns 调整后的完整分类列表
 */
export function MoveCategory(id: string, direction: -1 | 1): Category[]
{
  const list = LoadCategories()
  const index = list.findIndex(item => item.id === id)
  if (index < 0)
  {
    return list
  }
  const type = list[index].type
  let target = -1
  if (direction < 0)
  {
    for (let i = index - 1; i >= 0; i -= 1)
    {
      if (list[i].type === type)
      {
        target = i
        break
      }
    }
  }
  else
  {
    for (let i = index + 1; i < list.length; i += 1)
    {
      if (list[i].type === type)
      {
        target = i
        break
      }
    }
  }
  if (target < 0)
  {
    return list
  }
  const next = [...list]
  const temp = next[index]
  next[index] = next[target]
  next[target] = temp
  SaveCategories(next)
  return next
}
