import { Heart, Lock, Sprout } from 'lucide-react'
import { useSeo } from '../../lib/useSeo'

export default function About() {
  useSeo('about', 'About — Expense Manager')
  return (
    <div className="mx-auto max-w-3xl px-4 py-20">
      <h1 className="text-4xl font-bold tracking-tight">Like a notebook, but smarter.</h1>
      <p className="mt-6 text-lg text-slate-600">
        Most finance apps are loud: charts everywhere, alerts, upsells. We wanted the opposite. A calm place to write down what you spent,
        who you lent money to, and whether your salary arrived in full.
      </p>
      <p className="mt-4 text-slate-600">
        Expense Manager is built for real life: salaries that come in parts, friends who pay you back slowly, and wallets that hold more than one currency.
      </p>
      <div className="mt-12 grid gap-6 sm:grid-cols-3">
        {[[Lock, 'Private by default', 'Your records are yours. We never sell your data.'],
          [Heart, 'Calm by design', 'No clutter. Just what you need to see.'],
          [Sprout, 'Built to last', 'We grow with our users, not for the next funding round.']].map(([Icon, t, d]) => {
          const I = Icon as typeof Lock
          return (
            <div key={t as string} className="rounded-xl border border-slate-200 p-5">
              <I className="h-5 w-5 text-brand-700" />
              <h3 className="mt-3 font-semibold">{t as string}</h3>
              <p className="mt-1 text-sm text-slate-600">{d as string}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
