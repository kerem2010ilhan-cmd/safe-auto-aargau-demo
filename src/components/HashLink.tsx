import type { ComponentProps } from 'react'
import { useLocation, useNavigate } from 'react-router'

/** Scrolls to an element id, respecting reduced-motion. */
export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return false
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  return true
}

/**
 * Link to a section on the home page ("/#id").
 * On the home page it scrolls smoothly; elsewhere it navigates home first
 * (the Layout then scrolls to the hash once the page has rendered).
 */
export function HashLink({ to, onClick, ...rest }: { to: string } & Omit<ComponentProps<'a'>, 'href'>) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const id = to.split('#')[1] ?? ''
  return (
    <a
      href={to}
      onClick={e => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        if (pathname === '/') {
          history.replaceState(null, '', `#${id}`)
          scrollToId(id)
        } else {
          navigate(`/#${id}`)
        }
      }}
      {...rest}
    />
  )
}
