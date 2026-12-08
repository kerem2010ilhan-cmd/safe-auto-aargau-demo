import { useId } from 'react'
import type { BodyType } from '../data/vehicles'

/**
 * Original, neutral side-profile illustration per body type.
 * Used instead of photos so no real vehicle is presented as inventory.
 */
const SHAPES: Record<BodyType, { body: string; glass: string; wheels: [number, number]; pillar: number }> = {
  Limousine: {
    body: 'M18 120 C18 106 26 100 44 97 L104 90 C128 70 150 60 184 58 L246 58 C270 58 288 70 306 88 L352 94 C372 97 382 104 382 116 L382 124 L18 124 Z',
    glass: 'M118 90 C136 74 154 66 184 65 L244 65 C262 65 276 74 292 90 Z',
    wheels: [96, 304], pillar: 206,
  },
  SUV: {
    body: 'M20 122 C20 104 28 96 48 94 L92 90 C110 66 126 50 160 48 L282 48 C300 48 312 60 324 84 L360 90 C376 92 382 102 382 114 L382 126 L20 126 Z',
    glass: 'M104 90 C118 70 132 56 162 56 L278 56 C292 56 302 68 312 88 Z',
    wheels: [98, 302], pillar: 214,
  },
  Kombi: {
    body: 'M18 120 C18 106 26 100 44 97 L100 90 C124 70 144 60 178 58 L330 58 C346 58 352 72 358 92 C374 96 382 104 382 116 L382 124 L18 124 Z',
    glass: 'M114 90 C132 74 150 66 180 65 L326 65 C336 65 342 76 346 90 Z',
    wheels: [96, 304], pillar: 226,
  },
  'Coupé': {
    body: 'M16 120 C16 108 24 102 44 99 L118 92 C150 70 176 62 206 62 L238 62 C268 64 292 80 314 94 L356 98 C374 100 384 108 384 118 L384 124 L16 124 Z',
    glass: 'M134 92 C160 74 182 68 208 68 L236 68 C258 70 276 80 294 92 Z',
    wheels: [94, 306], pillar: 0,
  },
  Kompakt: {
    body: 'M30 120 C30 106 38 100 56 97 L108 90 C128 68 148 56 180 54 L292 54 C312 54 322 70 334 94 C356 98 370 104 370 116 L370 124 L30 124 Z',
    glass: 'M120 90 C138 70 154 62 182 61 L288 61 C302 61 310 74 318 90 Z',
    wheels: [110, 290], pillar: 212,
  },
}

interface Props {
  bodyType: BodyType
  paint: string
  className?: string
  label?: string
}

export function VehicleArt({ bodyType, paint, className = '', label }: Props) {
  const uid = useId().replace(/:/g, '')
  const s = SHAPES[bodyType]
  return (
    <svg viewBox="0 0 400 170" className={className} role="img" aria-label={label ?? `Illustration: ${bodyType}`}>
      <defs>
        <linearGradient id={`paint-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={paint} stopOpacity="1" />
          <stop offset="0.45" stopColor={paint} />
          <stop offset="1" stopColor="#000" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={`sheen-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`top-${uid}`} x1="0" y1="0.3" x2="0" y2="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4048" />
          <stop offset="1" stopColor="#0c0d10" />
        </linearGradient>
        <radialGradient id={`rim-${uid}`} cx="0.4" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#f1f2f3" />
          <stop offset="0.6" stopColor="#8b9099" />
          <stop offset="1" stopColor="#3a3e44" />
        </radialGradient>
        <radialGradient id={`shadow-${uid}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.85" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* ground shadow */}
      <ellipse cx="200" cy="150" rx="190" ry="12" fill={`url(#shadow-${uid})`} />
      {/* body */}
      <path d={s.body} fill={`url(#paint-${uid})`} />
      {/* studio top-light so dark paints still read against the dark backdrop */}
      <path d={s.body} fill={`url(#top-${uid})`} />
      <path d={s.body} fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="1" />
      {/* glasshouse */}
      <path d={s.glass} fill={`url(#glass-${uid})`} />
      {s.pillar > 0 && <rect x={s.pillar} y="56" width="5" height="36" fill={paint} opacity="0.9" />}
      {/* shoulder highlight */}
      <path d="M40 100 L360 100" stroke={`url(#sheen-${uid})`} strokeWidth="1.5" />
      {/* lights */}
      <path d="M370 104 l12 2 v6 l-14 -2 z" fill="#f4f4f2" opacity="0.85" />
      <path d="M20 104 l10 -1 v6 l-11 1 z" fill="#c8102e" opacity="0.9" />
      {/* wheels */}
      {s.wheels.map(x => (
        <g key={x}>
          <circle cx={x} cy="124" r="27" fill="#0a0a0b" />
          <circle cx={x} cy="124" r="18" fill={`url(#rim-${uid})`} />
          {[0, 72, 144, 216, 288].map(a => (
            <rect key={a} x={x - 1.5} y={110} width="3" height="14" rx="1.5" fill="#2a2d31" transform={`rotate(${a} ${x} 124)`} />
          ))}
          <circle cx={x} cy="124" r="4.5" fill="#1b1d20" />
        </g>
      ))}
    </svg>
  )
}
