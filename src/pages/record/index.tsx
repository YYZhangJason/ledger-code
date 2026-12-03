import { useMemo, useState } from 'react'
import { View, Text, Input, Picker } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'

import type { Category, LedgerRecord, RecordType } from '../../types/ledger'
import { GetCurrentUser } from '../../services/auth'
import {
  FindRecord,
  GenerateId,
  LoadCategories,
  RemoveRecord,
  UpsertRecord
} from '../../services/ledger'
import { GetTodayString, RoundMoney } from '../../utils/format'
import './index.scss'

const TYPE_OPTIONS: { value: RecordType; label: string }[] = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' }
]

export default function RecordEdit()
{
  const router = useRouter()
  const editingId = router.params.id || ''
  const editing = useMemo(
    () => (editingId ? FindRecord(editingId) : undefined),
    [editingId]
  )

  const [categories, setCategories] = useState<Category[]>(LoadCategories)
  const [type, setType] = useState<RecordType>(editing ? editing.type : 'expense')
  const [amount, setAmount] = useState<string>(
    editing ? String(editing.amount) : ''
  )
  const [categoryId, setCategoryId] = useState<string>(
    editing ? editing.categoryId : ''
  )
  const [date, setDate] = useState<string>(
    editing ? editing.date : GetTodayString()
  )
  const [note, setNote] = useState<string>(editing ? editing.note : '')

  useDidShow(() =>
  {
    if (!GetCurrentUser())
    {
      Taro.reLaunch({ url: '/pages/login/index' })
      return
    }
    setCategories(LoadCategories())
  })

  const typeCategories = useMemo(
    () => categories.filter(item => item.type === type),
    [categories, type]
  )

  const handleTypeChange = (nextType: RecordType) =>
  {
    if (nextType === type)
    {
      return
    }
    setType(nextType)
    const first = categories.find(item => item.type === nextType)
    setCategoryId(first ? first.id : '')
  }

  const handleSave = () =>
  {
    const value = RoundMoney(Number(amount))
    if (!amount || Number.isNaN(value) || value <= 0)
    {
      Taro.showToast({ title: '请输入有效金额', icon: 'none' })
      return
    }
    if (!categoryId)
    {
      Taro.showToast({ title: '请选择收支类型', icon: 'none' })
      return
    }
    const record: LedgerRecord = {
      id: editing ? editing.id : GenerateId(),
      type,
      amount: value,
      categoryId,
      date,
      note: note.trim(),
      createdAt: editing ? editing.createdAt : Date.now()
    }
    UpsertRecord(record)
    Taro.showToast({
      title: editing ? '已保存' : '已记账',
      icon: 'success',
      duration: 800
    })
    setTimeout(() =>
    {
      Taro.navigateBack()
    }, 700)
  }

  const handleDelete = () =>
  {
    if (!editing)
    {
      return
    }
    Taro.showModal({
      title: '删除记录',
      content: '删除后不可恢复，确定删除这笔记录吗？',
      confirmColor: '#f2553d'
    }).then(result =>
    {
      if (!result.confirm)
      {
        return
      }
      RemoveRecord(editing.id)
      Taro.showToast({ title: '已删除', icon: 'none', duration: 800 })
      setTimeout(() =>
      {
        Taro.navigateBack()
      }, 500)
    })
  }

  return (
    <View className='page record-page'>
      <View className='type-switch'>
        {TYPE_OPTIONS.map(option => (
          <View
            key={option.value}
            className={
              'type-switch-item ' +
              (type === option.value
                ? `type-switch-active type-switch-${option.value}`
                : '')
            }
            onClick={() => handleTypeChange(option.value)}
          >
            {option.label}
          </View>
        ))}
      </View>

      <View className='card amount-card'>
        <Text className='field-label'>金额</Text>
        <View className='amount-input-row'>
          <Text className='amount-symbol'>¥</Text>
          <Input
            className='amount-input'
            type='digit'
            value={amount}
            placeholder='0.00'
            placeholderClass='amount-placeholder'
            onInput={event => setAmount(event.detail.value)}
          />
        </View>
      </View>

      <View className='card block-card'>
        <View className='block-header'>
          <Text className='field-label'>类型</Text>
          <Text className='block-hint'>可在「类型」页添加自定义类型</Text>
        </View>
        {typeCategories.length === 0 ? (
          <View className='category-empty'>
            暂无{type === 'expense' ? '支出' : '收入'}类型，请先到「类型」页添加
          </View>
        ) : (
          <View className='category-grid'>
            {typeCategories.map(item => (
              <View
                key={item.id}
                className={
                  'category-item ' +
                  (categoryId === item.id ? 'category-item-active' : '')
                }
                onClick={() => setCategoryId(item.id)}
              >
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
                <Text className='category-name'>{item.name}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View className='card field-row'>
        <Text className='field-label'>日期</Text>
        <Picker
          mode='date'
          value={date}
          end={GetTodayString()}
          onChange={event => setDate(event.detail.value)}
        >
          <View className='field-value'>
            <Text>{date}</Text>
            <View className='field-arrow' />
          </View>
        </Picker>
      </View>

      <View className='card field-row'>
        <Text className='field-label'>备注</Text>
        <Input
          className='note-input'
          value={note}
          maxlength={50}
          placeholder='添加备注（选填）'
          placeholderClass='note-placeholder'
          onInput={event => setNote(event.detail.value)}
        />
      </View>

      {editing ? (
        <View className='delete-button' onClick={handleDelete}>
          删除这笔记录
        </View>
      ) : null}

      <View className='save-bar'>
        <View className='save-button' onClick={handleSave}>
          保存
        </View>
      </View>
    </View>
  )
}
