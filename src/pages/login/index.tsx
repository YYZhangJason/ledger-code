import { useState } from 'react'
import { View, Text, Input } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'

import { GetCurrentUser, Login, Register } from '../../services/auth'
import './index.scss'

/** 登录页模式 */
type AuthMode = 'login' | 'register'

/** 登录成功后的首页路径 */
const HOME_URL = '/pages/index/index'

export default function LoginPage()
{
  const [mode, setMode] = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  useDidShow(() =>
  {
    // 已登录时直接进入首页，避免重复登录
    if (GetCurrentUser())
    {
      Taro.switchTab({ url: HOME_URL })
    }
  })

  const handleSwitchMode = (nextMode: AuthMode) =>
  {
    if (nextMode === mode)
    {
      return
    }
    setMode(nextMode)
    setPassword('')
    setConfirm('')
  }

  const handleSubmit = () =>
  {
    if (!username.trim() || !password)
    {
      Taro.showToast({ title: '请输入用户名和密码', icon: 'none' })
      return
    }
    if (mode === 'register' && password !== confirm)
    {
      Taro.showToast({ title: '两次输入的密码不一致', icon: 'none' })
      return
    }
    const result = mode === 'register'
      ? Register(username, password)
      : Login(username, password)
    if (!result.ok)
    {
      Taro.showToast({ title: result.message, icon: 'none' })
      return
    }
    Taro.showToast({ title: result.message, icon: 'success', duration: 600 })
    setTimeout(() =>
    {
      Taro.switchTab({ url: HOME_URL })
    }, 500)
  }

  return (
    <View className='login-page'>
      <View className='login-header'>
        <View className='login-logo'>¥</View>
        <Text className='login-title'>YiKa记账</Text>
        <Text className='login-subtitle'>记录每一笔收支，掌握自己的钱包</Text>
      </View>

      <View className='card login-card'>
        <View className='login-mode'>
          <View
            className={
              'login-mode-item ' + (mode === 'login' ? 'login-mode-active' : '')
            }
            onClick={() => handleSwitchMode('login')}
          >
            登录
          </View>
          <View
            className={
              'login-mode-item ' +
              (mode === 'register' ? 'login-mode-active' : '')
            }
            onClick={() => handleSwitchMode('register')}
          >
            注册
          </View>
        </View>

        <View className='login-field'>
          <Text className='login-field-label'>用户名</Text>
          <Input
            className='login-input'
            value={username}
            maxlength={20}
            placeholder='3-20 个字符'
            placeholderClass='login-placeholder'
            onInput={event => setUsername(event.detail.value)}
          />
        </View>

        <View className='login-field'>
          <Text className='login-field-label'>密码</Text>
          <Input
            className='login-input'
            password
            value={password}
            maxlength={20}
            placeholder={mode === 'register' ? '至少 6 位' : '请输入密码'}
            placeholderClass='login-placeholder'
            onInput={event => setPassword(event.detail.value)}
          />
        </View>

        {mode === 'register' ? (
          <View className='login-field'>
            <Text className='login-field-label'>确认密码</Text>
            <Input
              className='login-input'
              password
              value={confirm}
              maxlength={20}
              placeholder='再次输入密码'
              placeholderClass='login-placeholder'
              onInput={event => setConfirm(event.detail.value)}
            />
          </View>
        ) : null}

        <View className='login-submit' onClick={handleSubmit}>
          {mode === 'register' ? '注册并登录' : '登录'}
        </View>

        <Text className='login-tip'>
          账号与账目仅保存在本机，换手机或清除数据后无法恢复
        </Text>
      </View>
    </View>
  )
}
