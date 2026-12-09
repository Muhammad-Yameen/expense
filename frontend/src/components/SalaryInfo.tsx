import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Info, X } from 'lucide-react'
import { cx } from './ui'

const WIDTH = 300

/** Info button explaining that salary records are not counted in wealth. The popover is rendered into document.body (portal) so it overlays everything and is never clipped by scrolling containers. */
export function SalaryInfo({ size = 'md', className }: { size?: 'sm' | 'md'; className?: string }) {
  const btn = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  const toggle = () => {
    if (pos) return setPos(null)
    const r = btn.current?.getBoundingClientRect()
    if (!r) return
    const left = Math.max(8, Math.min(r.left, window.innerWidth - WIDTH - 8))
    setPos({ top: r.bottom + 8, left })
  }
  const close = () => setPos(null)

  // Close when the page scrolls or resizes, so the popover never drifts away from its button.
  useEffect(() => {
    if (!pos) return
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => { window.removeEventListener('resize', close); window.removeEventListener('scroll', close, true) }
  }, [pos])

  return (
    <>
      <button ref={btn} type="button" onClick={toggle} aria-label="About salary records" aria-expanded={!!pos}
        className={cx('flex shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-brand-50 hover:text-brand-600',
          size === 'sm' ? 'h-6 w-6' : 'h-7 w-7', className)}>
        <Info className={size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'} />
      </button>
      {pos && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={close} />
          <div role="dialog" style={{ top: pos.top, left: pos.left, width: WIDTH }}
            className="fixed z-[61] rounded-xl border border-slate-200 bg-white p-4 text-left text-sm font-normal tracking-normal text-slate-600 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Info className="h-4 w-4" /></span>
              <p className="leading-6">
                Salary is just a record and is <strong className="text-slate-900">not calculated in your wealth</strong>. If you want it counted, add your salary in the{' '}
                <Link to="/app/income" onClick={close} className="font-medium text-brand-600 hover:underline">Income</Link> section.
              </p>
              <button type="button" onClick={close} aria-label="Close" className="text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
            </div>
          </div>
        </>,
        document.body,
      )}
    </>
  )
}
