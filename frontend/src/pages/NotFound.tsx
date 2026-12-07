import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-bold text-brand-700">404</p>
      <p className="mt-4 text-lg font-medium">This page doesn't exist.</p>
      <Link to="/" className="mt-6 rounded-lg bg-brand-700 px-4 py-2 text-sm font-medium text-white">Back to home</Link>
    </div>
  )
}
