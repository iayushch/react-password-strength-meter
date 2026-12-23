import gsap from 'gsap'
import { createRandom } from './lib/random'
import { darken, lighten, mix } from './lib/color'

/**
 * Password Strength timelines. Every animation answers an action; nothing moves on its own.
 *
 *  - typing: the liquid steps up with each key, one short slosh per key
 *  - common password: the liquid drains red, the tube and the lock shudder
 *  - erasing: characters collapse, the liquid drains, the rules untick
 *  - "Suggest strong": noise floods the field, then the suggestion locks in from left to right
 *  - every rule met: the liquid turns green, the shackle snaps shut and the check draws
 *  - "Create account": characters seal into dots, the button becomes a loader, then a drawn check
 */

// ---------------------------------------------------------------------------------------------
// colour scale

export const GREEN = '#22C55E'
export const RED = '#EF4444'

const STOPS: [number, string][] = [
  [0, '#FF3B30'],
  [0.28, '#FF6A1F'],
  [0.5, '#FFAE0F'],
  [0.72, '#A6D334'],
  [0.92, '#34C759'],
  [1, '#22C55E'],
]

/** Meter colour for a fill of 0–1 (continuous). */
export function meterColor(s: number): string {
  const v = Math.max(0, Math.min(1, s))
  for (let i = 1; i < STOPS.length; i++) {
    const [p1, c1] = STOPS[i]
    const [p0, c0] = STOPS[i - 1]
    if (v <= p1) return mix(c0, c1, (v - p0) / (p1 - p0))
  }
  return STOPS[STOPS.length - 1][1]
}

const toHex = (rgb: string) => {
  const m = rgb.match(/\d+/g)
  if (!m) return rgb
  return '#' + m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, '0')).join('')
}

// ---------------------------------------------------------------------------------------------
// the fluid meter: one GSAP-driven state object, rendered every tick into two SVG paths and a
// set of CSS colour variables on the root (no React render per frame)

export interface MeterOptions {
  root: HTMLElement
  width: number
  height: number
  reduce: boolean
  accent: () => string
  dark: () => boolean
}

export interface Meter {
  /** Flow to a new fill (0–1). `active` = there is any input (colour leaves the accent). */
  set(fill: number, active: boolean): void
  /** Extra slosh (a wave spike that decays). */
  kick(strength?: number): void
  /** Light sweep through the liquid. */
  sweep(delay?: number): gsap.core.Tween | null
  /** Re-apply colours now (theme / accent changed). */
  refresh(): void
  kill(): void
}

export function createMeter({ root, width, height, reduce, accent, dark }: MeterOptions): Meter {
  const q = <T extends Element>(s: string) => Array.from(root.querySelectorAll<T>(s))
  const st = { s: 0, k: 0, amp: 0, phase: 0 }
  const idle = 0 // no idle wobble: the liquid only moves when the value changes
  let sTw: gsap.core.Tween | null = null
  let kTw: gsap.core.Tween | null = null
  let aTw: gsap.core.Tween | null = null
  const spin = reduce ? null : gsap.to(st, { phase: Math.PI * 2, duration: 1.7, ease: 'none', repeat: -1 })
  let last = ''
  let lastD = ''
  const N = 22

  const wave = (xe: number, amp: number, phase: number, lead: number) => {
    if (xe <= 0.3) return 'M0 0Z'
    const a = Math.min(amp, xe * 0.45)
    let d = `M-8 0`
    for (let i = 0; i <= N; i++) {
      const y = (i / N) * height
      const t = i / N
      // a travelling sine plus a forward bulge in the middle (the meniscus)
      const x = xe + lead + a * Math.sin(t * Math.PI * 1.8 + phase) + (a * 0.55 + 1.6) * Math.sin(t * Math.PI)
      d += ` L${x.toFixed(2)} ${y.toFixed(2)}`
    }
    return d + ` L-8 ${height} Z`
  }

  const paint = (force = false) => {
    const c = toHex(mix(accent(), toHex(meterColor(st.s)), Math.max(0, Math.min(1, st.k))))
    if (force || c !== last) {
      last = c
      const isDark = dark()
      root.style.setProperty('--mc', c)
      root.style.setProperty('--mc-hi', lighten(c, 0.42))
      root.style.setProperty('--mc-lo', darken(c, 0.26))
      root.style.setProperty('--mc-ink', isDark ? lighten(c, 0.12) : darken(c, 0.3))
    }
  }

  const render = () => {
    const xe = Math.max(0, Math.min(1.08, st.s)) * width
    const amp = st.amp + idle
    const front = wave(xe, amp, st.phase, 0)
    if (front !== lastD) {
      lastD = front
      const back = wave(xe, amp * 0.85, -st.phase * 1.35 + 2.1, xe > 1 ? 3.5 : 0)
      q<SVGPathElement>('[data-part="liquid-front"]').forEach((p) => p.setAttribute('d', front))
      q<SVGPathElement>('[data-part="liquid-back"]').forEach((p) => p.setAttribute('d', back))
    }
    paint()
  }
  gsap.ticker.add(render)
  render()

  const kick = (strength = 1) => {
    if (reduce) return
    aTw?.kill()
    st.amp = Math.max(st.amp, 0.8 + 2.6 * strength)
    aTw = gsap.to(st, { amp: 0, duration: 0.6, ease: 'power2.out' })
  }

  return {
    set(fill, active) {
      const delta = Math.abs(fill - st.s)
      sTw?.kill()
      sTw = gsap.to(st, {
        s: fill,
        duration: reduce ? 0.2 : fill >= 0.999 ? 0.55 : fill < st.s ? 0.4 : 0.36,
        ease: reduce ? 'power2.out' : fill >= 0.999 ? 'back.out(1.6)' : fill < st.s ? 'power2.inOut' : 'power3.out',
      })
      kTw?.kill()
      kTw = gsap.to(st, { k: active ? 1 : 0, duration: 0.22, ease: 'power2.out' })
      if (delta > 0.001) kick(Math.min(1, delta * 3))
    },
    kick,
    sweep(delay = 0) {
      if (reduce) return null
      const els = q<SVGRectElement>('[data-part="tube-sweep"]')
      if (!els.length) return null
      return gsap.fromTo(
        els,
        { x: -140, opacity: 1 },
        { x: width + 40, duration: 0.75, delay, ease: 'power2.inOut', immediateRender: false, onComplete: () => void gsap.set(els, { opacity: 0 }) },
      )
    },
    refresh() {
      paint(true)
    },
    kill() {
      gsap.ticker.remove(render)
      spin?.kill()
      sTw?.kill()
      kTw?.kill()
      aTw?.kill()
    },
  }
}

// ---------------------------------------------------------------------------------------------
// padlock + bursts

export const PARTICLE_COUNT = 14

export interface ParticleSpec {
  angle: number
  distance: number
  size: number
  delay: number
  duration: number
  spin: number
  kind: 'dot' | 'spark'
  color: string
}

export function makeParticles(seed = 4): ParticleSpec[] {
  const rnd = createRandom(seed)
  const palette = ['#22C55E', '#4ADE80', '#86EFAC', '#16A34A', '#BBF7D0', '#A6D334']
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => {
    const kind = i % 4 === 0 ? 'spark' : 'dot'
    return {
      angle: (i / PARTICLE_COUNT) * Math.PI * 2 + rnd.range(-0.2, 0.2),
      distance: rnd.range(58, 96),
      size: kind === 'spark' ? rnd.range(11, 15) : rnd.range(4.5, 8.5),
      delay: rnd.range(0, 0.1),
      duration: rnd.range(0.7, 0.95),
      spin: rnd.range(-160, 160),
      kind,
      color: rnd.pick(palette),
    }
  })
}

interface Hooks {
  particles: boolean
  reduce: boolean
  specs: ParticleSpec[]
}

const lockParts = (root: HTMLElement) => {
  const one = (s: string) => root.querySelector<HTMLElement>(`[data-part="${s}"]`)
  const all = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(`[data-part="${s}"]`))
  return {
    pop: one('lock-pop'),
    shackle: one('shackle'),
    keyhole: one('keyhole'),
    check: one('lock-check'),
    rings: all('lock-ring'),
    halo: one('lock-halo'),
    particles: all('particle'),
  }
}

/** Where the shackle sits when the lock is open (SVG units, pivot on the left leg). */
const OPEN = { y: -11, rotation: -16, svgOrigin: '33 50' }

function burst(tl: gsap.core.Timeline, root: HTMLElement, at: number, { particles, reduce, specs }: Hooks) {
  const p = lockParts(root)
  if (reduce) return
  // one ring only: the moment, not fireworks
  if (p.rings[0]) {
    tl.fromTo(p.rings[0], { scale: 0.8, opacity: 0.8 }, { scale: 2.1, opacity: 0, duration: 0.8, ease: 'power2.out', immediateRender: false }, at + 0.04)
  }
  if (!particles) return
  p.particles.forEach((el, i) => {
    const s = specs[i]
    if (!s) return
    const o = { t: 0 }
    const dx = Math.cos(s.angle) * s.distance
    const dy = Math.sin(s.angle) * s.distance * 0.9
    tl.to(
      o,
      {
        t: 1,
        duration: s.duration,
        ease: 'none',
        onUpdate: () => {
          const t = o.t
          const e = 1 - Math.pow(1 - t, 3)
          gsap.set(el, {
            x: dx * e,
            y: dy * e + 22 * t * t,
            scale: t < 0.12 ? t / 0.12 : 1 - Math.max(0, t - 0.55) * 1.6,
            opacity: t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4,
            rotation: s.spin * t,
          })
        },
      },
      at + 0.06 + s.delay,
    )
  })
}

/** Strong reached: the shackle snaps shut, the keyhole becomes a check, sparks fly. */
export function lockCloseTimeline(root: HTMLElement, hooks: Hooks) {
  const p = lockParts(root)
  const tl = gsap.timeline()
  if (p.shackle) tl.to(p.shackle, { y: 0, rotation: 0, svgOrigin: OPEN.svgOrigin, duration: hooks.reduce ? 0.15 : 0.24, ease: 'power3.in' }, 0)
  const hit = hooks.reduce ? 0.15 : 0.22
  if (p.pop && !hooks.reduce) {
    tl.to(
      p.pop,
      { keyframes: { scaleY: [1, 0.86, 1.07, 0.98, 1], scaleX: [1, 1.09, 0.96, 1.01, 1], easeEach: 'sine.inOut' }, duration: 0.55, transformOrigin: '50% 100%' },
      hit,
    )
  }
  if (p.keyhole) tl.to(p.keyhole, { scale: 0, opacity: 0, duration: 0.14, ease: 'power2.in', transformOrigin: '50% 50%' }, hit - 0.02)
  if (p.check) {
    tl.fromTo(p.check, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.inOut', immediateRender: false }, hit + 0.07)
  }
  tl.to(root, { '--glow': 0.6, duration: 0.3, ease: 'power2.out' }, hit)
  tl.to(root, { '--glow': 0.25, duration: 0.9, ease: 'power2.inOut' }, hit + 0.4)
  burst(tl, root, hit + 0.02, hooks)
  return tl
}

/** Dropped below Strong again: the check lifts off, the keyhole returns, the shackle springs open. */
export function lockOpenTimeline(root: HTMLElement, reduce: boolean) {
  const p = lockParts(root)
  const tl = gsap.timeline()
  if (p.check) tl.to(p.check, { strokeDashoffset: 1, duration: 0.16, ease: 'power2.in' }, 0)
  if (p.keyhole) tl.to(p.keyhole, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2.4)', transformOrigin: '50% 50%' }, 0.1)
  if (p.shackle) tl.to(p.shackle, { ...OPEN, duration: reduce ? 0.15 : 0.5, ease: 'back.out(2.6)' }, 0.04)
  tl.to(root, { '--glow': 0, duration: 0.5, ease: 'power2.out' }, 0)
  return tl
}

/** The level changed while typing: the padlock answers with one small nod (no idle motion). */
export function nudgeLock(root: HTMLElement, up: boolean, reduce: boolean) {
  const pop = root.querySelector<HTMLElement>('[data-part="lock-pop"]')
  if (!pop || reduce) return null
  gsap.killTweensOf(pop, 'scale,y')
  return gsap.to(pop, {
    keyframes: up ? { scale: [1, 1.07, 1], y: [0, -3, 0] } : { scale: [1, 0.95, 1], y: [0, 2, 0] },
    duration: 0.34,
    ease: 'sine.inOut',
    transformOrigin: '50% 100%',
  })
}

/** A well-known password was just recognised: the tube and the lock shudder once. */
export function commonTimeline(root: HTMLElement, reduce: boolean) {
  const tl = gsap.timeline()
  if (reduce) return tl
  const one = (s: string) => root.querySelector<HTMLElement>(`[data-part="${s}"]`)
  const tube = one('tube')
  const pop = one('lock-pop')
  if (tube) tl.to(tube, { keyframes: { x: [0, -5, 4, -2, 0], easeEach: 'sine.inOut' }, duration: 0.36 }, 0)
  if (pop) tl.to(pop, { keyframes: { rotation: [0, -7, 5, -2, 0], easeEach: 'sine.inOut' }, duration: 0.42, transformOrigin: '50% 60%' }, 0.02)
  return tl
}

/** Submit refused: tube + field shake, the padlock wobbles, a red flash runs over the field. */
export function rejectTimeline(root: HTMLElement, reduce: boolean) {
  const tl = gsap.timeline()
  const one = (s: string) => root.querySelector<HTMLElement>(`[data-part="${s}"]`)
  const tube = one('tube')
  const field = one('field')
  const pop = one('lock-pop')
  tl.fromTo(root, { '--err-a': 0 }, { '--err-a': 1, duration: 0.16, ease: 'power2.out', immediateRender: false }, 0)
  tl.to(root, { '--err-a': 0, duration: 0.9, ease: 'power2.inOut' }, 0.7)
  if (reduce) return tl
  if (field) tl.to(field, { keyframes: { x: [0, -12, 10, -7, 4, -1.5, 0], easeEach: 'sine.inOut' }, duration: 0.55 }, 0)
  if (tube) tl.to(tube, { keyframes: { x: [0, -9, 8, -5, 3, 0], easeEach: 'sine.inOut' }, duration: 0.5 }, 0.05)
  if (pop) tl.to(pop, { keyframes: { rotation: [0, -10, 8, -5, 2.5, 0], easeEach: 'sine.inOut' }, duration: 0.6, transformOrigin: '50% 60%' }, 0.02)
  return tl
}

/** Saved: one more shimmer and a soft green bloom round the card. */
export function successTimeline(root: HTMLElement, meter: Meter | null, hooks: Hooks) {
  const tl = gsap.timeline()
  tl.call(() => {
    meter?.kick(0.8)
    meter?.sweep()
  }, [], 0)
  tl.to(root, { '--glow': 0.7, duration: 0.35, ease: 'power2.out' }, 0.05)
  tl.to(root, { '--glow': 0.3, duration: 1.0, ease: 'power2.inOut' }, 0.45)
  const p = lockParts(root)
  if (p.pop && !hooks.reduce) {
    tl.to(p.pop, { keyframes: { scale: [1, 1.12, 0.97, 1], easeEach: 'sine.inOut' }, duration: 0.55, transformOrigin: '50% 60%' }, 0.02)
  }
  return tl
}

/** Return every GSAP-owned lock property to its resting (open) value. */
export function resetLock(root: HTMLElement, locked = false) {
  const p = lockParts(root)
  gsap.killTweensOf([root, p.pop, p.shackle, p.keyhole, p.check, p.halo, ...p.rings, ...p.particles].filter(Boolean))
  gsap.set(root, { '--glow': 0, '--err-a': 0 })
  if (p.pop) gsap.set(p.pop, { scale: 1, scaleX: 1, scaleY: 1, rotation: 0 })
  if (p.shackle) gsap.set(p.shackle, locked ? { y: 0, rotation: 0, svgOrigin: OPEN.svgOrigin } : OPEN)
  if (p.keyhole) gsap.set(p.keyhole, { scale: locked ? 0 : 1, opacity: locked ? 0 : 1, transformOrigin: '50% 50%' })
  if (p.check) gsap.set(p.check, { strokeDashoffset: locked ? 0 : 1 })
  gsap.set([p.halo, ...p.rings, ...p.particles].filter(Boolean), { opacity: 0 })
  const one = (s: string) => root.querySelector<HTMLElement>(`[data-part="${s}"]`)
  const shakers = [one('field'), one('tube')].filter(Boolean)
  gsap.killTweensOf(shakers)
  gsap.set(shakers, { x: 0 })
}
