import { useRef, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion, useReducedMotion } from 'framer-motion'
import { Info } from 'lucide-react'

/* ---------- Buttons with magnetic hover + sheen ---------- */
type Variant = 'primary' | 'ghost' | 'light'
const variants: Record<Variant, string> = {
  primary: 'bg-chalk text-ink hover:bg-white',
  light: 'bg-white/10 text-chalk hover:bg-white/15 backdrop-blur',
  ghost: 'border border-white/20 text-chalk hover:border-white/60',
}
const base =
  'group relative inline-flex h-13 items-center justify-center gap-3 overflow-hidden rounded-full px-7 text-[15px] font-medium tracking-wide transition-[background,border-color,color] duration-300 select-none'

function useMagnet<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const reduce = useReducedMotion()
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const x = (e.clientX - r.left - r.width / 2) * 0.18
    const y = (e.clientY - r.top - r.height / 2) * 0.28
    ref.current.style.transform = `translate(${x}px, ${y}px)`
  }
  const onLeave = () => { if (ref.current) ref.current.style.transform = '' }
  return { ref, onPointerMove: onMove, onPointerLeave: onLeave }
}

const Sheen = () => (
  <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100" />
)

interface BtnProps { variant?: Variant; children: ReactNode; className?: string }

export function ButtonLink({ to, variant = 'primary', children, className = '', ...rest }: BtnProps & { to: string } & Omit<ComponentProps<'a'>, 'href'>) {
  const m = useMagnet<HTMLAnchorElement>()
  const cls = `${base} ${variants[variant]} ${className}`
  const style = { transition: 'transform .5s var(--ease-premium), background .3s, border-color .3s' }
  // Hash links on the same page and external/tel links are plain anchors
  if (to.startsWith('tel:') || to.startsWith('http') || to.startsWith('#')) {
    return <a href={to} className={cls} style={style} {...m} {...rest}><Sheen />{children}</a>
  }
  return <Link to={to} className={cls} style={style} {...m} {...(rest as object)}><Sheen />{children}</Link>
}

export function Button({ variant = 'primary', children, className = '', ...rest }: BtnProps & ComponentProps<'button'>) {
  const m = useMagnet<HTMLButtonElement>()
  return (
    <button className={`${base} ${variants[variant]} ${className} disabled:cursor-wait disabled:opacity-60`} style={{ transition: 'transform .5s var(--ease-premium), background .3s' }} {...m} {...rest}>
      <Sheen />{children}
    </button>
  )
}

/* ---------- Demo label – shown on every sample listing ---------- */
export function DemoBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-ink/70 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-amber-200 backdrop-blur ${className}`}>
      <Info className="size-3" aria-hidden /> Beispielfahrzeug
    </span>
  )
}

/* ---------- Word-by-word headline reveal ---------- */
export function RevealHeading({ text, as: Tag = 'h2', className = '', id }: { text: string; as?: 'h1' | 'h2' | 'h3'; className?: string; id?: string }) {
  const words = text.split(' ')
  const MotionTag = motion[Tag]
  return (
    <MotionTag id={id} className={className} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-10% 0px' }} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-top">
          <motion.span
            className="inline-block"
            variants={{ hidden: { y: '110%' }, show: { y: 0, transition: { duration: 1, ease: [0.2, 0.7, 0.1, 1], delay: i * 0.07 } } }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </MotionTag>
  )
}

/* ---------- Fade-up on view ---------- */
export function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 1, ease: [0.2, 0.7, 0.1, 1], delay }}
    >
      {children}
    </motion.div>
  )
}
