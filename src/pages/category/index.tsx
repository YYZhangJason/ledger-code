import { useMemo, useState } from 'react'
import { View, Text, Input } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'

import type { Category, LedgerRecord, RecordType } from '../../types/ledger'
import { GetCurrentUser, Logout } from '../../services/auth'
import {
  AddCategory,
  LoadCategories,
  LoadRecords,
  MoveCategory,
  RemoveCategory
} from '../../services/ledger'
import './index.scss'

const TYPE_OPTIONS: { value: RecordType; label: string }[] = [
  { value: 'expense', label: '支出类型' },
  { value: 'income', label: '收入类型' }
]

export default function CategoryManage()
{
  const [categories, setCategories] = useState<Category[]>([])
  const [records, setRecords] = useState<LedgerRecord[]>([])
  const [type, setType] = useState<RecordType>('expense')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')

  useDidShow(() =>
  {
    const user = GetCurrentUser()
    if (!user)
    {
      Taro.reLaunch({ url: '/pages/login/index' })
      return
    }
    setUsername(user.username)
    setCategories(LoadCategories())
    setRecords(LoadRecords())
  })

  const visibleCategories = useMemo(
    () => categories.filter(item => item.type === type),
    [categories, type]
  )

  const usageMap = useMemo(() =>
  {
    const map: Record<string, number> = {}
    records.forEach(item =>
    {
      map[item.categoryId] = (map[item.categoryId] || 0) + 1
    })
    return map
  }, [records])

  const handleAdd = () =>
  {
    const trimmed = name.trim()
    if (!trimmed)
    {
      Taro.showToast({ title: '请输入类型名称', icon: 'none' })
      return
    }
    const category = AddCategory(trimmed, type)
    if (!category)
    {
      Taro.showToast({ title: '该类型已存在', icon: 'none' })
      return
    }
    setName('')
    setCategories(LoadCategories())
    Taro.showToast({ title: '添加成功', icon: 'none', duration: 800 })
  }

  const handleMove = (category: Category, direction: -1 | 1) =>
  {
    setCategories(MoveCategory(category.id, direction))
  }

  const handleDelete = (category: Category) =>
  {
    const used = usageMap[category.id] || 0
    if (used > 0)
    {
      Taro.showToast({
        title: `该类型下已有 ${used} 笔记录，无法删除`,
        icon: 'none'
      })
      return
    }
    Taro.showModal({
      title: '删除类型',
      content: `确定删除「${category.name}」吗？`,
      confirmColor: '#f2553d'
    }).then(result =>
    {
      if (!result.confirm)
      {
        return
      }
      RemoveCategory(category.id)
      setCategories(LoadCategories())
      Taro.showToast({ title: '已删除', icon: 'none', duration: 800 })
    })
  }

  const handleLogout = () =>
  {
    Taro.showModal({
      title: '退出登录',
      content: '退出后账号数据仍保存在本机，重新登录即可恢复',
      confirmColor: '#2f6bff'
    }).then(result =>
    {
      if (!result.confirm)
      {
        return
      }
      Logout()
      Taro.reLaunch({ url: '/pages/login/index' })
    })
  }

  return (
    <View className='page category-page'>
      <View className='card tip-card'>
        <Text className='tip-text'>
          类型用于记账时选择，并可在账单页按类型筛选收支记录
        </Text>
      </View>

      <View className='type-switch'>
        {TYPE_OPTIONS.map(option => (
          <View
            key={option.value}
            className={
              'type-switch-item ' +
              (type === option.value ? 'type-switch-active' : '')
            }
            onClick={() => setType(option.value)}
          >
            {option.label}
          </View>
        ))}
      </View>

      <View className='card add-card'>
        <Input
          className='add-input'
          value={name}
          maxlength={10}
          placeholder={
            type === 'expense'
              ? '新增支出类型，如：咖啡'
              : '新增收入类型，如：稿费'
          }
          placeholderClass='add-placeholder'
          onInput={event => setName(event.detail.value)}
          onConfirm={handleAdd}
        />
        <View className='add-button' onClick={handleAdd}>
          添加
        </View>
      </View>

      <View className='card category-list'>
        {visibleCategories.length === 0 ? (
          <View className='empty'>
            还没有类型
            <Text className='empty-hint'>在上方输入框添加一个吧</Text>
          </View>
        ) : (
          visibleCategories.map((item, index) => (
            <View className='category-row' key={item.id}>
              <View
                className={
                  'category-icon ' +
                  (type === 'expense'
                    ? 'category-icon-expense'
                    : 'category-icon-income')
                }
              >
                {item.name.slice(0, 1)}
              </View>
              <View className='category-main'>
                <Text className='category-name'>{item.name}</Text>
                <Text className='category-usage'>
                  {usageMap[item.id] ? `${usageMap[item.id]} 笔记录` : '暂无记录'}
                </Text>
              </View>
              <View className='category-actions'>
                <View
                  className={
                    'category-move ' +
                    (index === 0 ? 'category-move-disabled' : '')
                  }
                  onClick={() =>
                  {
                    if (index > 0)
                    {
                      handleMove(item, -1)
                    }
                  }}
                >
                  ↑
                </View>
                <View
                  className={
                    'category-move ' +
                    (index === visibleCategories.length - 1
                      ? 'category-move-disabled'
                      : '')
                  }
                  onClick={() =>
                  {
                    if (index < visibleCategories.length - 1)
                    {
                      handleMove(item, 1)
                    }
                  }}
                >
                  ↓
                </View>
              </View>
              <View
                className='category-delete'
                onClick={() => handleDelete(item)}
              >
                删除
              </View>
            </View>
          ))
        )}
      </View>

      <View className='card account-card'>
        <View className='account-main'>
          <Text className='account-label'>当前账号</Text>
          <Text className='account-name'>{username}</Text>
        </View>
        <View className='account-logout' onClick={handleLogout}>
          退出登录
        </View>
      </View>
    </View>
  )
}
