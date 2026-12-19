export type Role = 'admin' | 'user'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  country: string | null
  mobile_number: string | null
  default_currency: string
  referral_code: string | null
  created_at: string
}

export interface Category { id: number; name: string; icon: string; color: string }

export type PaymentType = 'cash' | 'debit_card' | 'credit_card' | 'bank_transfer' | 'other'
export interface CurrencyTotal { currency: string; total: number; count?: number }

export interface PaymentSource {
  id: number; name: string; type: PaymentType; icon: string; color: string; is_default: boolean
  outstanding_by_currency: CurrencyTotal[]
}

export interface Expense {
  id: number; description: string; amount: number; currency: string; date: string; category: string
  notes: string | null; payment_source_id: number | null; credit_card_settled: boolean
  payment_source?: { id: number; name: string; type: PaymentType } | null
}

export interface IncomeRecord { id: number; amount: number; currency: string; source: string; description: string | null; date: string }

export interface Debt {
  id: number; person_name: string; type: 'owe' | 'owed'; amount: number; returned_amount: number; currency: string
  status: 'pending' | 'partial' | 'settled'; date: string; reason: string | null; settled_at: string | null
}

export interface DebtRepayment {
  id: number; debt_id: number; amount: number; date: string; note: string | null
}

export interface SalaryRecord {
  id: number; month: string; expected_amount: number; received_amount: number; currency: string
  status: 'pending' | 'partial' | 'full'; notes: string | null; received_date: string | null
}

export interface Pricing {
  id: number; country_code: string; country_name: string; currency: string
  monthly_price: number; yearly_price: number; referral_bonus_percent: number; is_active?: boolean
}

export interface Subscription {
  id: number; user_id: number; billing_cycle: 'monthly' | 'yearly' | 'lifetime'; country_code: string; currency: string; price: number
  status: 'active' | 'cancelled' | 'expired'; started_at: string; expires_at: string; cancelled_at: string | null
  user?: { id: number; name: string; email: string }
}

export interface SubscriptionPlan {
  id: number; key: 'monthly' | 'yearly' | 'lifetime'; name: string; price: number; currency: string
  duration_days: number | null; is_active: boolean; features: string[] | null; sort_order: number
}

export interface SubscriptionRequest {
  id: number; user_id: number; subscription_plan_id: number | null
  plan_key: string; plan_name: string; price: number; currency: string
  phone: string; whatsapp: string; message: string | null
  status: 'pending' | 'approved' | 'rejected' | 'activated'
  admin_notes: string | null; payment_method: string | null; payment_reference: string | null
  user_subscription_id: number | null; activated_at: string | null; created_at: string
  user?: { id: number; name: string; email: string; mobile_number: string | null }
  user_subscription?: Subscription | null
}

export interface PaymentContactSettings {
  phone: string | null; whatsapp: string | null; email: string | null
  payment_instructions: string | null; bank_details: string | null
  payment_link: string | null; request_message: string | null
}

export interface ModuleLimit { planType: string; limit: number | null; current: number; adCreditsRemaining: number; canWatchAd: boolean }

export interface Paginated<T> { data: T[]; current_page: number; last_page: number; total: number }

/** GET /public/policies list item — no `content` (full body only comes from the single-policy endpoint). */
export interface PolicySummary {
  id: string; title: string; slug: string; version: string
  effectiveDate: string; lastUpdated: string; isActive: boolean; displayOrder: number
}
export interface Policy extends PolicySummary { content: string }
