import { useEffect } from 'react'
import { api } from './api'

function setMeta(attr: 'name' | 'property', key: string, value?: string | null) {
  if (!value) return
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
  el.content = value
}

/** Applies the title and meta tags an admin set for this page. */
export function useSeo(pageKey: string, fallbackTitle: string) {
  useEffect(() => {
    document.title = fallbackTitle
    api.get(`/public/seo/${pageKey}`).then(({ data }) => {
      document.title = data.page_title || fallbackTitle
      setMeta('name', 'description', data.meta_description)
      setMeta('name', 'keywords', data.meta_keywords)
      setMeta('property', 'og:title', data.og_title || data.page_title)
      setMeta('property', 'og:description', data.og_description || data.meta_description)
      setMeta('property', 'og:image', data.og_image)
    }).catch(() => {})
  }, [pageKey, fallbackTitle])
}
