/** 收支类型 */
export type RecordType = 'expense' | 'income'

/** 自定义收支分类 */
export interface Category {
  /** 分类唯一标识 */
  id: string
  /** 分类名称 */
  name: string
  /** 所属收支类型 */
  type: RecordType
}

/** 一条收支记录 */
export interface LedgerRecord {
  /** 记录唯一标识 */
  id: string
  /** 收支类型 */
  type: RecordType
  /** 金额，单位元，始终为正数 */
  amount: number
  /** 分类标识 */
  categoryId: string
  /** 记账日期，格式 YYYY-MM-DD */
  date: string
  /** 备注，可为空字符串 */
  note: string
  /** 创建时间戳，用于同日排序 */
  createdAt: number
}

/** 汇总结果 */
export interface Summary {
  income: number
  expense: number
  balance: number
}

/** 分类维度汇总 */
export interface CategorySummary {
  categoryId: string
  categoryName: string
  type: RecordType
  total: number
  count: number
  /** 占同类型总额的百分比，0 ~ 100 */
  percent: number
}

/** 月份维度汇总 */
export interface MonthSummary extends Summary {
  /** 月份，格式 YYYY-MM */
  month: string
  count: number
}
