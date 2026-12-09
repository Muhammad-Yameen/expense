import { Wallet } from 'lucide-react'

export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Expense Manager'

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-md shadow-brand-600/30"><Wallet className="h-4 w-4" /></span>
      <span className={light ? 'font-semibold text-white' : 'font-semibold text-slate-900'}>{APP_NAME}</span>
    </span>
  )
}
