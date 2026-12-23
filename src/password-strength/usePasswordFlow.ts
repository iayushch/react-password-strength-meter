import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useReducedMotion } from 'motion/react'
import gsap from 'gsap'
import { createRandom } from './lib/random'
import {
  commonTimeline,
  createMeter,
  nudgeLock,
  lockCloseTimeline,
  lockOpenTimeline,
  makeParticles,
  rejectTimeline,
  resetLock,
  successTimeline,
  type Meter,
} from './choreography'
import { MAX_LENGTH, MIN_LEVEL, NOISE, RULES, estimate, suggestPassword, type RuleId } from './strength'
import { savePassword } from './service'

export type Stage = 'entry' | 'saving' | 'saved'

export interface PasswordHandle {
  focus(): void
  /** Type one character (or a short string) at the end. */
  type(text: string): void
  backspace(): void
  toggleReveal(): void
  /** Generate a strong password; pass a seed for a repeatable suggestion. */
  suggest(seed?: number): void
  submit(): void
  reset(): void
}

const ruleWords: Record<RuleId, string> = {
  length: 'more characters',
  case: 'a capital letter',
  number: 'a number',
  symbol: 'a symbol',
}

function joinWords(ids: RuleId[]) {
  const w = ids.map((id) => ruleWords[id])
  return w.length <= 1 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`
}

/**
 * The password state machine shared by the mobile card and the web sign-up page.
 * The real value and strength update on every key; the meter, lock and bursts only *show* it.
 */
export function usePasswordFlow({
  rootRef,
  accent,
  theme,
  particles,
  tube,
  onSaved,
}: {
  rootRef: RefObject<HTMLDivElement | null>
  accent: string
  theme: 'light' | 'dark'
  particles: boolean
  tube: { width: number; height: number }
  onSaved?: (r: { savedAt: Date }) => void
}) {
  const [password, setPassword] = useState('')
  const [revealed, setRevealed] = useState(true)
  const [stage, setStage] = useState<Stage>('entry')
  const [focused, setFocused] = useState(false)
  const [rejects, setRejects] = useState(0)
  const [error, setError] = useState<string | null>(null)
  /** While a suggestion settles: the characters on screen and how many have locked in. */
  const [scramble, setScramble] = useState<{ text: string; resolved: number } | null>(null)

  const reduce = useReducedMotion() ?? false
  const specs = useMemo(() => makeParticles(4), [])
  const strength = useMemo(() => estimate(password), [password])
  const locked = strength.level === 4

  const pwRef = useRef(password)
  const stageRef = useRef(stage)
  const busyRef = useRef(false)
  pwRef.current = password
  stageRef.current = stage
  const inputRef = useRef<HTMLInputElement>(null)
  const meterRef = useRef<Meter | null>(null)
  const lockTl = useRef<gsap.core.Timeline | null>(null)
  const fxTl = useRef<gsap.core.Timeline | null>(null)
  const scrambleTw = useRef<gsap.core.Tween | null>(null)
  const runRef = useRef(0)
  const accentRef = useRef(accent)
  const darkRef = useRef(theme === 'dark')
  accentRef.current = accent
  darkRef.current = theme === 'dark'

  // the fluid meter lives for the component's lifetime
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    resetLock(root, false)
    meterRef.current = createMeter({
      root,
      width: tube.width,
      height: tube.height,
      reduce,
      accent: () => accentRef.current,
      dark: () => darkRef.current,
    })
    return () => {
      meterRef.current?.kill()
      meterRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce])

  useEffect(() => meterRef.current?.refresh(), [accent, theme])

  // while a suggestion is wiping the old value the meter keeps its strength colours (no flash of accent)
  const scrambling = scramble !== null
  useEffect(() => {
    meterRef.current?.set(strength.fill, password.length > 0 || scrambling)
  }, [strength.fill, password.length, scrambling])

  // the padlock nods when the level changes while typing, and shudders when a common password is spotted
  const lastLevel = useRef(0)
  const wasCommon = useRef(false)
  useEffect(() => {
    const root = rootRef.current
    const prev = lastLevel.current
    lastLevel.current = password.length ? strength.level : 0
    const common = strength.common
    const becameCommon = common && !wasCommon.current
    wasCommon.current = common
    if (!root || stageRef.current !== 'entry') return
    if (becameCommon) {
      fxTl.current?.kill()
      fxTl.current = commonTimeline(root, reduce)
      return
    }
    if (password.length && strength.level !== prev && strength.level < 4 && !common) nudgeLock(root, strength.level > prev, reduce)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strength.level, strength.common, password.length])

  // the padlock follows "Strong"
  const wasLocked = useRef(false)
  useEffect(() => {
    const root = rootRef.current
    if (!root || locked === wasLocked.current) return
    wasLocked.current = locked
    lockTl.current?.kill()
    if (locked) {
      lockTl.current = lockCloseTimeline(root, { particles, reduce, specs })
      meterRef.current?.sweep(0.04)
    } else {
      lockTl.current = lockOpenTimeline(root, reduce)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked])

  useEffect(
    () => () => {
      runRef.current++
      lockTl.current?.kill()
      fxTl.current?.kill()
      scrambleTw.current?.kill()
    },
    [],
  )

  const editable = stage === 'entry' && !scramble

  function focus() {
    if (stageRef.current !== 'entry') return
    setFocused(true)
    inputRef.current?.focus({ preventScroll: true })
  }

  function apply(next: string) {
    const clean = next.replace(/[\r\n\t]/g, '').slice(0, MAX_LENGTH)
    pwRef.current = clean
    setPassword(clean)
    setError(null)
  }

  function type(text: string) {
    if (stageRef.current !== 'entry' || busyRef.current) return
    apply(pwRef.current + text)
  }

  function backspace() {
    if (stageRef.current !== 'entry' || busyRef.current) return
    apply(pwRef.current.slice(0, -1))
  }

  function suggest(seed?: number) {
    if (stageRef.current !== 'entry' || busyRef.current) return
    const target = suggestPassword(seed === undefined ? undefined : createRandom(seed).next)
    busyRef.current = true
    setRevealed(true)
    setError(null)
    focus()
    const noise = createRandom(seed ?? 99)
    const pool = Array.from({ length: 64 }, () => NOISE[Math.floor(noise.next() * NOISE.length)])
    const n = target.length
    const from = pwRef.current.length // the old characters turn into noise in place
    const APPEAR = 0.16 // noise fills the field
    const STEP = 0.06 // each character locks in after the previous one (rules tick as they're met)
    const total = APPEAR + 0.12 + n * STEP
    const o = { t: 0 }
    let shown = -1
    scrambleTw.current?.kill()
    const update = () => {
      const t = o.t * total
      const visible = Math.min(n, Math.max(from, Math.ceil((t / APPEAR) * n)))
      const resolved = Math.max(0, Math.min(n, Math.floor((t - APPEAR - 0.12) / STEP) + 1))
      const tick = Math.floor(t / 0.05)
      let text = target.slice(0, resolved)
      for (let i = resolved; i < visible; i++) text += pool[(i * 7 + tick * 13) % pool.length]
      setScramble({ text, resolved })
      // the old password is wiped with the noise (meter empties), then rises with every locked character
      if (resolved !== shown) {
        shown = resolved
        pwRef.current = target.slice(0, resolved)
        setPassword(pwRef.current)
      }
    }
    if (reduce) {
      busyRef.current = false
      apply(target)
      return
    }
    scrambleTw.current = gsap.to(o, {
      t: 1,
      duration: total,
      ease: 'none',
      onUpdate: update,
      onComplete: () => {
        busyRef.current = false
        setScramble(null)
        apply(target)
      },
    })
  }

  function submit() {
    const root = rootRef.current
    if (!root || stageRef.current !== 'entry' || busyRef.current || !pwRef.current.length) return
    const s = estimate(pwRef.current)
    if (s.level < MIN_LEVEL) {
      setRejects((n) => n + 1)
      setError(
        s.common
          ? 'Too common — it’s on every hacker’s list.'
          : `Add ${joinWords(s.missing.length ? s.missing : ['length'])} to continue.`,
      )
      fxTl.current?.kill()
      fxTl.current = rejectTimeline(root, reduce)
      meterRef.current?.kick(1.4)
      focus()
      return
    }
    const run = ++runRef.current
    stageRef.current = 'saving'
    setStage('saving')
    setRevealed(false)
    setFocused(false)
    inputRef.current?.blur()
    void savePassword(pwRef.current).then((res) => {
      if (run !== runRef.current || !rootRef.current) return
      stageRef.current = 'saved'
      setStage('saved')
      onSaved?.({ savedAt: res.savedAt })
      fxTl.current?.kill()
      fxTl.current = successTimeline(rootRef.current, meterRef.current, { particles, reduce, specs })
    })
  }

  function reset() {
    runRef.current++
    busyRef.current = false
    scrambleTw.current?.kill()
    lockTl.current?.kill()
    fxTl.current?.kill()
    if (rootRef.current) resetLock(rootRef.current, false)
    wasLocked.current = false
    pwRef.current = ''
    stageRef.current = 'entry'
    setPassword('')
    setScramble(null)
    setRevealed(true)
    setStage('entry')
    setError(null)
    setRejects(0)
    setFocused(false)
  }

  const handle: PasswordHandle = {
    focus,
    type,
    backspace,
    toggleReveal: () => setRevealed((v) => !v),
    suggest,
    submit,
    reset,
  }

  const status: { kind: 'hint' | 'crack' | 'warn' | 'error' | 'saved'; text: string } =
    stage !== 'entry'
      ? { kind: 'saved', text: stage === 'saved' ? 'Saved with end-to-end encryption' : 'Encrypting and saving…' }
      : error
        ? { kind: 'error', text: error }
        : strength.common
          ? { kind: 'warn', text: 'Too common — easy to guess' }
          : password.length
            ? { kind: 'crack', text: strength.crack }
            : { kind: 'hint', text: `Use ${RULES[0].label} with a mix of everything.` }

  return {
    password,
    display: scramble?.text ?? password,
    resolved: scramble ? scramble.resolved : Infinity,
    scrambling: !!scramble,
    revealed,
    setRevealed,
    stage,
    focused,
    setFocused,
    strength,
    locked,
    rejects,
    /** A submit was just refused (cleared by the next edit). */
    refused: error !== null,
    status,
    editable,
    reduce,
    specs,
    inputRef,
    apply,
    focus,
    handle,
  }
}

export type PasswordFlow = ReturnType<typeof usePasswordFlow>
