import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert, Clock3, Eye, EyeOff, KeyRound, ShieldCheck, TriangleAlert } from './password-strength-icons'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { GREEN, type ParticleSpec } from './choreography'
import { RULES, type RuleId } from './strength'
import type { PasswordFlow } from './usePasswordFlow'

export const swap = {
  initial: { opacity: 0, y: 10, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  // exits never wait for an entry delay
  exit: { opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.2, delay: 0 } },
  transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
}

/** Crisp vertical roll for values that change while typing (no blur, so it never looks smeared). */
export const roll = {
  initial: { opacity: 0, y: 7 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -7, transition: { duration: 0.14, delay: 0 } },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
}

const v = (name: string) => `var(${name})`

// ---------------------------------------------------------------------------------------------
// padlock

/**
 * Glossy, moulded padlock (pure SVG). Every colour reads the live meter variables
 * (--mc, --mc-hi, --mc-lo), so the lock flows from the accent through red → green with the meter.
 * The shackle, keyhole and check are separate parts that GSAP moves and draws.
 */
export function Lock({ size = 92, specs, particles = true }: { size?: number; specs: ParticleSpec[]; particles?: boolean }) {
  const uid = useId().replace(/[:«»]/g, '')
  const k = size / 100
  return (
    <div className="relative" style={{ width: size, height: size * 1.16 }}>
      {/* floor shadow in the lock's colour */}
      <div
        aria-hidden
        className="absolute left-1/2 rounded-[50%]"
        style={{
          bottom: -4 * k,
          width: 70 * k,
          height: 13 * k,
          marginLeft: -35 * k,
          filter: `blur(${8 * k}px)`,
          background: 'color-mix(in srgb, var(--mc) 55%, transparent)',
        }}
      />
      {/* effects radiate from the lock body */}
      <div aria-hidden className="pointer-events-none absolute" style={{ left: 50 * k, top: 80 * k, width: 0, height: 0 }}>
        <div
          data-part="lock-halo"
          className="absolute rounded-full"
          style={{
            left: -80 * k,
            top: -80 * k,
            width: 160 * k,
            height: 160 * k,
            opacity: 0,
            background: `radial-gradient(circle, ${alpha(GREEN, 0.5)} 0%, ${alpha(GREEN, 0.16)} 42%, ${alpha(GREEN, 0)} 70%)`,
          }}
        />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            data-part="lock-ring"
            className="absolute rounded-full"
            style={{
              left: -44 * k,
              top: -44 * k,
              width: 88 * k,
              height: 88 * k,
              opacity: 0,
              border: `${2.4 - i * 0.5}px solid ${GREEN}`,
              boxShadow: `0 0 16px ${alpha(GREEN, 0.35)}, inset 0 0 10px ${alpha(GREEN, 0.22)}`,
            }}
          />
        ))}
        {particles && specs.map((s, i) => <Particle key={i} spec={s} scale={k} />)}
      </div>

      <div data-part="lock-float" className="relative">
        <div data-part="lock-pop" style={{ transformOrigin: '50% 100%' }}>
          <svg width={size} height={size * 1.16} viewBox="0 0 100 116" style={{ overflow: 'visible', display: 'block' }} aria-hidden>
            <defs>
              <linearGradient id={`${uid}-shackle`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" style={{ stopColor: v('--mc-hi') }} />
                <stop offset="0.45" style={{ stopColor: '#ffffff', stopOpacity: 0.95 }} />
                <stop offset="1" style={{ stopColor: v('--mc-lo') }} />
              </linearGradient>
              <linearGradient id={`${uid}-shackle-tint`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: v('--mc'), stopOpacity: 0.35 }} />
                <stop offset="1" style={{ stopColor: v('--mc'), stopOpacity: 0.75 }} />
              </linearGradient>
              <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: v('--mc-hi') }} />
                <stop offset="0.55" style={{ stopColor: v('--mc') }} />
                <stop offset="1" style={{ stopColor: v('--mc-lo') }} />
              </linearGradient>
              <radialGradient id={`${uid}-vol`} cx="0.75" cy="0.85" r="0.8">
                <stop offset="0" style={{ stopColor: v('--mc-lo'), stopOpacity: 0.6 }} />
                <stop offset="1" style={{ stopColor: v('--mc-lo'), stopOpacity: 0 }} />
              </radialGradient>
              <radialGradient id={`${uid}-bounce`} cx="0.5" cy="1.05" r="0.55">
                <stop offset="0" style={{ stopColor: '#ffffff', stopOpacity: 0.45 }} />
                <stop offset="1" style={{ stopColor: '#ffffff', stopOpacity: 0 }} />
              </radialGradient>
              <linearGradient id={`${uid}-gloss`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                <stop offset="0.4" stopColor="#fff" stopOpacity="0.12" />
                <stop offset="1" stopColor="#fff" stopOpacity="0.4" />
              </linearGradient>
              <clipPath id={`${uid}-clip`}>
                <rect x="12" y="50" width="76" height="60" rx="19" />
              </clipPath>
              <filter id={`${uid}-glyph`} x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow dx="0" dy="2" stdDeviation="1.5" floodColor="#000" floodOpacity="0.22" />
              </filter>
            </defs>

            {/* shackle (behind the body so its legs disappear into it) */}
            <g data-part="shackle">
              <path d="M33 60V35.5a17 17 0 0 1 34 0V60" fill="none" stroke={`url(#${uid}-shackle)`} strokeWidth="10.5" strokeLinecap="round" />
              <path d="M33 60V35.5a17 17 0 0 1 34 0V60" fill="none" stroke={`url(#${uid}-shackle-tint)`} strokeWidth="10.5" strokeLinecap="round" />
              <path d="M30.6 56V35.5a19.4 19.4 0 0 1 9-16.4" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* body */}
            <rect x="12" y="50" width="76" height="60" rx="19" fill={`url(#${uid}-body)`} />
            <rect x="12" y="50" width="76" height="60" rx="19" fill={`url(#${uid}-vol)`} />
            <rect x="12" y="50" width="76" height="60" rx="19" fill={`url(#${uid}-bounce)`} />
            <g clipPath={`url(#${uid}-clip)`}>
              <ellipse cx="44" cy="55" rx="40" ry="17" fill={`url(#${uid}-gloss)`} opacity="0.6" />
            </g>
            <rect x="12.8" y="50.8" width="74.4" height="58.4" rx="18.2" fill="none" stroke={`url(#${uid}-rim)`} strokeWidth="1.6" />

            {/* keyhole, engraved */}
            <g data-part="keyhole">
              <path
                d="M50 69.5a6.6 6.6 0 0 1 3.6 12.1l1.3 7.6a2.4 2.4 0 0 1-2.4 2.8h-5a2.4 2.4 0 0 1-2.4-2.8l1.3-7.6A6.6 6.6 0 0 1 50 69.5Z"
                style={{ fill: v('--mc-lo') }}
                opacity="0.9"
              />
              <path d="M45.6 90.6h8.8" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
            </g>
            {/* check, drawn with stroke-dashoffset on a pathLength of 1 */}
            <g filter={`url(#${uid}-glyph)`}>
              <path
                data-part="lock-check"
                d="M36.5 80.5L46 89.5L64.5 70.5"
                pathLength={1}
                fill="none"
                stroke="#fff"
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="1 1"
                strokeDashoffset="1"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}

function Particle({ spec, scale }: { spec: ParticleSpec; scale: number }) {
  const size = spec.size * Math.max(0.8, scale)
  const base: CSSProperties = { position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, opacity: 0 }
  if (spec.kind === 'spark') {
    return (
      <svg data-part="particle" style={base} viewBox="0 0 20 20">
        <path d="M10 0C10.8 6 14 9.2 20 10 14 10.8 10.8 14 10 20 9.2 14 6 10.8 0 10 6 9.2 9.2 6 10 0Z" fill={spec.color} />
      </svg>
    )
  }
  return (
    <span
      data-part="particle"
      style={{
        ...base,
        borderRadius: '50%',
        background: `radial-gradient(circle at 35% 30%, #ffffff 0%, ${spec.color} 45%, ${spec.color} 100%)`,
        boxShadow: `0 0 8px ${alpha(spec.color, 0.6)}`,
      }}
    />
  )
}

// ---------------------------------------------------------------------------------------------
// the fluid tube

/** Glass tube holding the liquid. The two liquid paths are rewritten every frame by the meter. */
export function FluidTube({ width, height }: { width: number; height: number }) {
  const uid = useId().replace(/[:«»]/g, '')
  const r = height / 2
  return (
    <div data-part="tube" className="sl-pw__tube" style={{ width, height, borderRadius: r }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sl-pw__tube-svg" aria-hidden>
        <defs>
          <clipPath id={`${uid}-clip`}>
            <rect x="0" y="0" width={width} height={height} rx={r} />
          </clipPath>
          <linearGradient id={`${uid}-liquid`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: v('--mc-hi') }} />
            <stop offset="0.45" style={{ stopColor: v('--mc') }} />
            <stop offset="1" style={{ stopColor: v('--mc-lo') }} />
          </linearGradient>
          <filter id={`${uid}-glow`} x="-10%" y="-60%" width="120%" height="260%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.5" style={{ floodColor: v('--mc'), floodOpacity: 0.45 }} />
          </filter>
          <linearGradient id={`${uid}-sweep`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g clipPath={`url(#${uid}-clip)`}>
          {[0.25, 0.5, 0.75].map((p) => (
            <rect key={p} x={width * p - 0.75} y={height * 0.28} width="1.5" height={height * 0.44} rx="0.75" className="sl-pw__notch" />
          ))}
        </g>
        {/* the liquid casts a soft glow of its own colour (outside the clip so it can spill) */}
        <g filter={`url(#${uid}-glow)`}>
          <g clipPath={`url(#${uid}-clip)`}>
            <path data-part="liquid-back" d="M0 0Z" style={{ fill: v('--mc-hi') }} opacity="0.55" />
            <path data-part="liquid-front" d="M0 0Z" fill={`url(#${uid}-liquid)`} />
          </g>
        </g>
        <g clipPath={`url(#${uid}-clip)`}>
          <g transform={`skewX(-24)`}>
            <rect data-part="tube-sweep" x="0" y="-2" width="110" height={height + 4} fill={`url(#${uid}-sweep)`} opacity="0" />
          </g>
          {/* glass highlight on top of everything */}
          <rect x={r * 0.5} y="1.5" width={width - r} height={height * 0.42} rx={height * 0.21} fill={`url(#${uid}-glass)`} />
        </g>
      </svg>
    </div>
  )
}

/** "Strength" + the level label, coloured by the meter. */
export function StrengthHeader({ flow, compact = false }: { flow: PasswordFlow; compact?: boolean }) {
  const { strength, password, stage } = flow
  const label = !password.length ? '—' : stage === 'saved' ? 'Strong · saved' : strength.label
  return (
    <div className={`flex items-center justify-between ${compact ? 'text-[13px]' : 'text-[13.5px]'}`}>
      <span className="font-medium" style={{ color: 'var(--ink-2)' }}>
        Password strength
      </span>
      <span className="relative h-[20px] min-w-[120px] text-right">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={label}
            className="sl-pw__level absolute right-0 whitespace-nowrap"
            style={{ color: password.length ? 'var(--mc-ink)' : 'var(--ink-3)' }}
            initial={{ opacity: 0, y: 7, scale: label.startsWith('Strong') ? 0.8 : 1 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -7, transition: { duration: 0.14, delay: 0 } }}
            transition={label.startsWith('Strong') ? spring.bouncy : roll.transition}
          >
            {label}
          </motion.span>
        </AnimatePresence>
      </span>
    </div>
  )
}

/** One line under the meter: hint, crack time, warning, error or the saved message (aria-live). */
export function StatusLine({ flow, align = 'left' }: { flow: PasswordFlow; align?: 'left' | 'center' }) {
  const { status } = flow
  const key = status.kind === 'crack' ? 'crack' : `${status.kind}:${status.text}`
  const color =
    status.kind === 'error' ? 'var(--err-ink)' : status.kind === 'warn' ? 'var(--warn-ink)' : status.kind === 'saved' ? 'var(--ok-ink)' : 'var(--ink-3)'
  return (
    <div className="relative h-[20px] text-[13px]" aria-live="polite" id="sl-pw-status">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={key}
          className={`absolute inset-x-0 flex items-center gap-1.5 whitespace-nowrap ${align === 'center' ? 'justify-center' : ''}`}
          style={{ color }}
          {...roll}
        >
          {status.kind === 'crack' && <Clock3 size={14} strokeWidth={2.2} />}
          {status.kind === 'warn' && <TriangleAlert size={14} strokeWidth={2.3} />}
          {status.kind === 'error' && <CircleAlert size={14} strokeWidth={2.4} />}
          {status.kind === 'saved' && <ShieldCheck size={14} strokeWidth={2.3} />}
          {status.kind === 'crack' ? (
            <span>
              Time to crack ·{' '}
              <span className="relative inline-block font-semibold" style={{ color: 'var(--ink)' }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={status.text} className="inline-block" {...roll}>
                    {status.text}
                  </motion.span>
                </AnimatePresence>
              </span>
            </span>
          ) : (
            <span className={status.kind === 'hint' ? '' : 'font-medium'}>{status.text}</span>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// ---------------------------------------------------------------------------------------------
// rules

export function Checklist({ flow, columns = 2 }: { flow: PasswordFlow; columns?: 2 | 4 }) {
  const { strength, rejects, refused } = flow
  return (
    <ul className={`grid gap-x-3 gap-y-2.5 ${columns === 4 ? 'grid-cols-4' : 'grid-cols-2'}`} aria-label="Password requirements">
      {RULES.map((r, i) => (
        <Rule key={r.id} id={r.id} label={r.label} met={strength.rules[r.id]} flash={refused && !strength.rules[r.id]} rejects={rejects} index={i} />
      ))}
    </ul>
  )
}

function Rule({ label, met, flash, rejects, index }: { id: RuleId; label: string; met: boolean; flash: boolean; rejects: number; index: number }) {
  return (
    <motion.li
      className="sl-pw__rule flex items-center gap-2"
      data-met={met}
      aria-label={`${label}: ${met ? 'met' : 'not met'}`}
      animate={flash ? { x: [0, -4, 4, -2, 0] } : { x: 0 }}
      transition={{ duration: 0.4, delay: flash ? index * 0.04 : 0 }}
      key={flash ? `f${rejects}` : 'n'}
    >
      <span className="sl-pw__tick relative grid size-[20px] shrink-0 place-items-center rounded-full">
        <motion.span
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(180deg, var(--mc-hi), var(--mc) 55%, var(--mc-lo))',
            boxShadow: '0 3px 8px -2px color-mix(in srgb, var(--mc) 60%, transparent), inset 0 1px 0 rgba(255,255,255,0.5)',
          }}
          initial={false}
          animate={met ? { scale: [0.4, 1.18, 1], opacity: 1 } : { scale: 0.4, opacity: 0 }}
          transition={met ? { duration: 0.42, times: [0, 0.55, 1], ease: 'easeOut' } : { duration: 0.2 }}
        />
        {flash && (
          <motion.span
            key={rejects}
            className="absolute inset-[-3px] rounded-full"
            style={{ boxShadow: '0 0 0 2px var(--err)' }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1.05, 1, 1] }}
            transition={{ duration: 1.3, times: [0, 0.12, 0.6, 1], delay: index * 0.04 }}
          />
        )}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="relative" aria-hidden>
          <motion.path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="#fff"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: met ? 1 : 0, opacity: met ? 1 : 0 }}
            transition={met ? { pathLength: { duration: 0.32, delay: 0.14, ease: [0.65, 0, 0.35, 1] }, opacity: { duration: 0.05, delay: 0.14 } } : { duration: 0.15 }}
          />
        </svg>
      </span>
      <motion.span
        className="text-[13px] whitespace-nowrap"
        initial={false}
        animate={{ opacity: met ? 1 : 0.62, x: met ? [0, 2, 0] : 0 }}
        transition={{ duration: 0.3 }}
        style={{ color: flash ? 'var(--err-ink)' : 'var(--ink)', fontWeight: met ? 560 : 480 }}
      >
        {label}
      </motion.span>
    </motion.li>
  )
}

// ---------------------------------------------------------------------------------------------
// the field

const DOT_CELL = 13

export function PasswordField({
  flow,
  height = 58,
  fontSize = 19,
  placeholder = 'Create a password',
  label = 'Password',
}: {
  flow: PasswordFlow
  height?: number
  fontSize?: number
  placeholder?: string
  label?: string
}) {
  const { display, resolved, revealed, setRevealed, focused, setFocused, editable, stage, inputRef, apply, focus, password, reduce } = flow
  const areaRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  const masked = !revealed
  const sealing = stage !== 'entry'

  // keep the caret in view when the password is longer than the field
  useLayoutEffect(() => {
    const row = rowRef.current
    const area = areaRef.current
    if (!row || !area) return
    const measure = () => setOffset(Math.min(0, area.offsetWidth - row.scrollWidth - 6))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(row)
    return () => ro.disconnect()
  }, [])

  const chars = Array.from(display)
  const showCaret = focused && editable

  return (
    <div
      data-part="field"
      className="sl-pw__field relative flex items-center"
      style={{ height }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return
        focus()
      }}
    >
      {/* focus ring in the live meter colour; red flash on a refused submit */}
      <motion.div
        aria-hidden
        className="sl-pw__ring pointer-events-none absolute inset-0"
        initial={false}
        animate={{ opacity: focused && editable ? 1 : 0, scale: focused && editable ? 1 : 0.985 }}
        transition={{ duration: 0.22 }}
      />
      <div aria-hidden className="sl-pw__err-ring pointer-events-none absolute inset-0" />

      <span className="sl-pw__key ml-4 grid shrink-0 place-items-center" aria-hidden>
        <KeyRound size={18} strokeWidth={2.2} />
      </span>

      <div ref={areaRef} className="relative mx-3 h-full min-w-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          {!chars.length && (
            <motion.span
              key="ph"
              className="absolute inset-y-0 left-0 flex items-center whitespace-nowrap"
              style={{ color: 'var(--ink-3)', fontSize: fontSize - 2.5 }}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: showCaret ? 6 : 0 }}
              exit={{ opacity: 0, x: 10, transition: { duration: 0.14, delay: 0 } }}
              transition={{ duration: 0.22 }}
            >
              {placeholder}
            </motion.span>
          )}
        </AnimatePresence>
        <motion.div
          ref={rowRef}
          aria-hidden
          className="sl-pw__glyphs absolute inset-y-0 left-0 flex items-center whitespace-nowrap"
          style={{ fontSize }}
          animate={{ x: offset }}
          transition={reduce ? { duration: 0 } : spring.smooth}
        >
          <AnimatePresence initial={false}>
            {chars.map((c, i) => (
              <Glyph key={i} ch={c} masked={masked} dim={i >= resolved} delay={sealing ? i * 0.028 : 0} fontSize={fontSize} />
            ))}
          </AnimatePresence>
          {showCaret && <Caret height={fontSize + 4} />}
        </motion.div>
      </div>

      <motion.button
        type="button"
        className="sl-pw__eye mr-2.5 grid size-10 shrink-0 place-items-center rounded-full"
        aria-label={revealed ? 'Hide password' : 'Show password'}
        aria-pressed={revealed}
        onClick={() => setRevealed((x) => !x)}
        whileTap={{ scale: 0.88 }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={revealed ? 'on' : 'off'}
            className="flex"
            initial={{ opacity: 0, scale: 0.6, rotate: -30 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotate: 30, transition: { duration: 0.12, delay: 0 } }}
            transition={spring.snappy}
          >
            {revealed ? <EyeOff size={19} strokeWidth={2.1} /> : <Eye size={19} strokeWidth={2.1} />}
          </motion.span>
        </AnimatePresence>
      </motion.button>

      <input
        ref={inputRef}
        className="sl-pw__input"
        type={revealed ? 'text' : 'password'}
        value={password}
        name="new-password"
        autoComplete="new-password"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={40}
        aria-label={label}
        aria-describedby="sl-pw-status"
        disabled={!editable}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => apply(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') flow.handle.submit()
        }}
      />
    </div>
  )
}

function Glyph({ ch, masked, dim, delay, fontSize }: { ch: string; masked: boolean; dim: boolean; delay: number; fontSize: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [w, setW] = useState<number | null>(null)
  useLayoutEffect(() => {
    if (ref.current) setW(ref.current.offsetWidth)
  }, [ch])
  const cell = masked ? DOT_CELL : (w ?? 0)
  const dot = Math.round(fontSize * 0.42)
  return (
    <motion.span
      className="sl-pw__glyph relative inline-block h-full"
      initial={{ y: 10, opacity: 0, scale: 0.6, width: 0 }}
      animate={{ y: 0, opacity: 1, scale: 1, width: cell }}
      // erased: the glyph shrinks into the caret
      exit={{ opacity: 0, scale: 0.4, y: 4, width: 0, transition: { duration: 0.12, ease: 'easeIn', delay: 0 } }}
      // scramble noise swaps characters every few frames: its width snaps instead of springing
      transition={{ ...spring.bouncy, width: dim ? { duration: 0 } : { ...spring.smooth, delay } }}
    >
      <motion.span
        ref={ref}
        className="absolute top-1/2 left-0 -translate-y-1/2"
        initial={false}
        animate={{ opacity: masked ? 0 : dim ? 0.38 : 1, scale: masked ? 0.3 : 1, filter: masked ? 'blur(3px)' : 'blur(0px)' }}
        transition={{ duration: 0.2, delay: masked ? delay : 0 }}
        style={{ color: dim ? 'var(--ink-3)' : 'var(--ink)' }}
      >
        {ch === ' ' ? ' ' : ch}
      </motion.span>
      <motion.span
        className="absolute top-1/2 left-1/2 rounded-full"
        style={{ width: dot, height: dot, marginLeft: -dot / 2, marginTop: -dot / 2, background: 'var(--ink)' }}
        initial={false}
        animate={{ scale: masked ? 1 : 0, opacity: masked ? 1 : 0 }}
        transition={masked ? { ...spring.bouncy, delay: delay + 0.08 } : { duration: 0.15 }}
      />
    </motion.span>
  )
}

function Caret({ height }: { height: number }) {
  return (
    <motion.span
      aria-hidden
      className="ml-[2px] inline-block rounded-full"
      style={{ width: 2.5, height, background: 'var(--mc)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [1, 1, 0, 0, 1] }}
      transition={{ duration: 1.05, times: [0, 0.45, 0.55, 0.92, 1], repeat: Infinity, ease: 'easeInOut' }}
    />
  )
}

// ---------------------------------------------------------------------------------------------
// small things

export function Spinner({ done }: { done: boolean }) {
  return (
    <motion.svg
      width="26"
      height="26"
      viewBox="0 0 26 26"
      animate={done ? { rotate: 360 } : { rotate: [0, 360] }}
      transition={done ? { duration: 0.4, ease: 'easeOut' } : { duration: 0.8, ease: 'linear', repeat: Infinity }}
    >
      <circle cx="13" cy="13" r="10" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="3" />
      <motion.circle
        cx="13"
        cy="13"
        r="10"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        initial={{ pathLength: 0.28 }}
        animate={{ pathLength: done ? 1 : 0.28 }}
        transition={{ duration: 0.42, ease: [0.65, 0, 0.35, 1] }}
      />
    </motion.svg>
  )
}

/** Button label for each stage (shared by mobile + web). */
export function ButtonLabel({ stage, idle = 'Create account', done = 'Account created' }: { stage: PasswordFlow['stage']; idle?: string; done?: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      {stage === 'entry' && (
        <motion.span key="idle" className="relative whitespace-nowrap" {...fade}>
          {idle}
        </motion.span>
      )}
      {stage === 'saving' && (
        <motion.span key="spin" className="relative flex" {...fade}>
          <Spinner done={false} />
        </motion.span>
      )}
      {stage === 'saved' && (
        <motion.span
          key="done"
          className="relative flex items-center gap-2 whitespace-nowrap"
          initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, transition: { duration: 0.12, delay: 0 } }}
          transition={{ duration: 0.4, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.span
            className="grid size-[24px] place-items-center rounded-full bg-white/25"
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ ...spring.bouncy, delay: 0.26 }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
              <motion.path
                d="M5 12.5l4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.42, ease: [0.65, 0, 0.35, 1] }}
              />
            </svg>
          </motion.span>
          {done}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

const fade = {
  initial: { opacity: 0, scale: 0.6 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.6, transition: { duration: 0.12, delay: 0 } },
  transition: { duration: 0.2 },
}

/** Little "Suggest strong" link with a sparkle. */
export function SuggestLink({ flow }: { flow: PasswordFlow }) {
  const disabled = flow.stage !== 'entry' || flow.scrambling
  return (
    <motion.button
      type="button"
      className="sl-pw__suggest flex items-center gap-1.5 text-[13px] font-semibold"
      disabled={disabled}
      onClick={() => flow.handle.suggest()}
      whileTap={disabled ? undefined : { scale: 0.94 }}
    >
      <motion.svg
        width="14"
        height="14"
        viewBox="0 0 20 20"
        aria-hidden
        animate={flow.scrambling ? { rotate: [0, 180], scale: [1, 1.25, 1] } : { rotate: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: 'easeInOut' }}
      >
        <path d="M10 0C10.8 6 14 9.2 20 10 14 10.8 10.8 14 10 20 9.2 14 6 10.8 0 10 6 9.2 9.2 6 10 0Z" fill="currentColor" />
      </motion.svg>
      Suggest strong
    </motion.button>
  )
}

/** Keeps the parent informed about the real value (never waits for animation). */
export function useOnChange(flow: PasswordFlow, onChange?: (s: { password: string; level: number; label: string }) => void) {
  useEffect(() => {
    onChange?.({ password: flow.password, level: flow.strength.level, label: flow.strength.label })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.password])
}
