import Taro from '@tarojs/taro'

/** 用户表存储键 */
const USER_KEY = 'ledger_users_v1'
/** 当前会话存储键 */
const SESSION_KEY = 'ledger_session_v1'
/** 旧版本全量记录键，仅用于首个账号注册时迁移数据 */
const LEGACY_RECORD_KEY = 'ledger_records_v1'
/** 旧版本全量分类键，仅用于首个账号注册时迁移数据 */
const LEGACY_CATEGORY_KEY = 'ledger_categories_v1'

/** 本地账号信息，密码仅保存哈希值，不保存明文 */
export interface LedgerUser
{
  /** 用户唯一标识 */
  id: string
  /** 用户名 */
  username: string
  /** 密码哈希 */
  passwordHash: string
  /** 注册时间戳 */
  createdAt: number
}

/** 当前登录用户信息，不含密码 */
export interface SessionUser
{
  /** 用户唯一标识 */
  id: string
  /** 用户名 */
  username: string
}

/** 注册或登录结果 */
export interface AuthResult
{
  /** 是否成功 */
  ok: boolean
  /** 失败原因或成功提示 */
  message: string
  /** 成功时返回当前登录用户 */
  user?: SessionUser
}

/** 生成用户唯一标识 */
function GenerateUserId(): string
{
  return `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/** 计算密码哈希，本地账号仅用于避免明文存储 */
function HashPassword(username: string, password: string): string
{
  const text = `${username.toLowerCase()}::${password}`
  let hash = 5381
  for (let index = 0; index < text.length; index += 1)
  {
    hash = (hash * 33) ^ text.charCodeAt(index)
  }
  return (hash >>> 0).toString(16)
}

/** 生成按用户隔离的存储键 */
export function GetUserScopedKey(baseKey: string, userId: string): string
{
  return `${baseKey}_${userId}`
}

/** 读取全部本地账号，兼容存储损坏的情况 */
function LoadUsers(): LedgerUser[]
{
  const raw = Taro.getStorageSync(USER_KEY)
  if (!Array.isArray(raw))
  {
    return []
  }
  return raw.filter(
    (item): item is LedgerUser =>
      !!item && typeof item.id === 'string' &&
      typeof item.username === 'string' &&
      typeof item.passwordHash === 'string'
  )
}

function SaveUsers(list: LedgerUser[]): void
{
  Taro.setStorageSync(USER_KEY, list)
}

/** 读取当前登录用户，未登录返回 null */
export function GetCurrentUser(): SessionUser | null
{
  const raw = Taro.getStorageSync(SESSION_KEY)
  if (!raw || typeof raw !== 'object')
  {
    return null
  }
  const user = raw as SessionUser
  if (typeof user.id !== 'string' || typeof user.username !== 'string')
  {
    return null
  }
  return { id: user.id, username: user.username }
}

function SaveSession(user: SessionUser): void
{
  Taro.setStorageSync(SESSION_KEY, user)
}

/** 退出登录，仅清除会话，账号与数据仍保留在本机 */
export function Logout(): void
{
  Taro.removeStorageSync(SESSION_KEY)
}

/** 首个账号注册时，把旧版本未按用户隔离的数据迁移到该账号下 */
function MigrateLegacyData(userId: string): void
{
  const legacyRecords = Taro.getStorageSync(LEGACY_RECORD_KEY)
  if (Array.isArray(legacyRecords))
  {
    Taro.setStorageSync(
      GetUserScopedKey(LEGACY_RECORD_KEY, userId),
      legacyRecords
    )
    Taro.removeStorageSync(LEGACY_RECORD_KEY)
  }
  const legacyCategories = Taro.getStorageSync(LEGACY_CATEGORY_KEY)
  if (Array.isArray(legacyCategories))
  {
    Taro.setStorageSync(
      GetUserScopedKey(LEGACY_CATEGORY_KEY, userId),
      legacyCategories
    )
    Taro.removeStorageSync(LEGACY_CATEGORY_KEY)
  }
}

/**
 * 注册本地账号
 * @param username 用户名，去除首尾空格后需为 3-20 个字符
 * @param password 密码，至少 6 位
 * @returns 注册结果，成功后自动登录
 */
export function Register(username: string, password: string): AuthResult
{
  const name = username.trim()
  if (name.length < 3 || name.length > 20)
  {
    return { ok: false, message: '用户名需为 3-20 个字符' }
  }
  if (password.length < 6)
  {
    return { ok: false, message: '密码至少 6 位' }
  }
  const users = LoadUsers()
  const duplicated = users.some(
    item => item.username.toLowerCase() === name.toLowerCase()
  )
  if (duplicated)
  {
    return { ok: false, message: '该用户名已注册' }
  }
  const isFirstUser = users.length === 0
  const user: LedgerUser = {
    id: GenerateUserId(),
    username: name,
    passwordHash: HashPassword(name, password),
    createdAt: Date.now()
  }
  SaveUsers([...users, user])
  if (isFirstUser)
  {
    MigrateLegacyData(user.id)
  }
  const session: SessionUser = { id: user.id, username: user.username }
  SaveSession(session)
  return { ok: true, message: '注册成功', user: session }
}

/**
 * 登录本地账号
 * @param username 用户名
 * @param password 密码
 * @returns 登录结果，成功后写入会话
 */
export function Login(username: string, password: string): AuthResult
{
  const name = username.trim()
  if (!name || !password)
  {
    return { ok: false, message: '请输入用户名和密码' }
  }
  const user = LoadUsers().find(
    item => item.username.toLowerCase() === name.toLowerCase()
  )
  if (!user || user.passwordHash !== HashPassword(user.username, password))
  {
    return { ok: false, message: '用户名或密码不正确' }
  }
  const session: SessionUser = { id: user.id, username: user.username }
  SaveSession(session)
  return { ok: true, message: '登录成功', user: session }
}
