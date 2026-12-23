import './password.css'
import { useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { GREEN } from './choreography'
import { BUTTON_H, CONTENT_W, FIELD_H, TUBE_H } from './layout'
import { ButtonLabel, Checklist, FluidTube, Lock, PasswordField, StatusLine, StrengthHeader, SuggestLink, swap, useOnChange } from './parts'
import { usePasswordFlow, type PasswordHandle } from './usePasswordFlow'


export type { PasswordHandle }

export interface PasswordStrengthProps {
  ref?: Ref<PasswordHandle>
  theme?: 'light' | 'dark'
  accent?: string
  particles?: boolean
  /** Called on every change of the real value (never waits for the animation). */
  onChange?: (s: { password: string; level: number; label: string }) => void
  onSaved?: (r: { savedAt: Date }) => void
}

const COPY = {
  entry: { title: 'Create a password', sub: 'Make it long, mixed and hard to guess.' },
  saved: { title: 'You’re all set', sub: 'Your account is protected by a strong password.' },
}

/**
 * Mobile card: a glossy padlock, a password field and a glass tube of liquid that flows and
 * changes colour with every key. Strong snaps the padlock shut.
 */
export function PasswordStrength({ ref, theme = 'light', accent = '#5B5CF0', particles = true, onChange, onSaved }: PasswordStrengthProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const flow = usePasswordFlow({ rootRef, accent, theme, particles, tube: { width: CONTENT_W, height: TUBE_H }, onSaved })
  const { stage, password, strength } = flow
  useImperativeHandle(ref, () => flow.handle)
  useOnChange(flow, onChange)

  const copy = stage === 'saved' ? COPY.saved : COPY.entry
  const compact = stage === 'saving'
  const saved = stage === 'saved'
  const ready = password.length > 0
  const btnColor = saved ? GREEN : accent

  return (
    <div
      ref={rootRef}
      className="sl-pw"
      data-theme={theme}
      data-stage={stage}
      data-level={strength.level}
      style={{ '--accent': accent } as CSSProperties}
      role="group"
      aria-labelledby="sl-pw-title"
    >
      {/* ---------- emblem ---------- */}
      <div className="mx-auto" style={{ width: 84 }}>
        <Lock size={84} specs={flow.specs} particles={particles} />
      </div>

      {/* ---------- copy ---------- */}
      <div className="mt-4 text-center">
        <div className="relative h-[30px]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.h2 key={copy.title} id="sl-pw-title" className="sl-pw__title absolute inset-x-0" {...swap}>
              {copy.title}
            </motion.h2>
          </AnimatePresence>
        </div>
        <div className="relative mt-1.5 h-[20px]">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p key={copy.sub} className="sl-pw__sub absolute inset-x-0" {...swap} transition={{ ...swap.transition, delay: 0.05 }}>
              {copy.sub}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      {/* ---------- field ---------- */}
      <div className="mt-6 flex items-center justify-between">
        <span className="sl-pw__label">Password</span>
        <SuggestLink flow={flow} />
      </div>
      <div className="mt-2">
        <PasswordField flow={flow} height={FIELD_H} />
      </div>

      {/* ---------- meter ---------- */}
      <div className="mt-5">
        <StrengthHeader flow={flow} />
        <div className="mt-2">
          <FluidTube width={CONTENT_W} height={TUBE_H} />
        </div>
        <div className="mt-2.5">
          <StatusLine flow={flow} />
        </div>
      </div>

      {/* ---------- rules ---------- */}
      <div className="mt-4">
        <Checklist flow={flow} />
      </div>

      {/* ---------- action ---------- */}
      <div className="mt-6 flex justify-center" style={{ height: BUTTON_H }}>
        <motion.button
          type="button"
          className="sl-pw__btn flex items-center justify-center"
          aria-label={saved ? 'Account created, start over' : 'Create account'}
          aria-busy={compact}
          disabled={saved ? false : !ready || stage !== 'entry' || flow.scrambling}
          onClick={() => (saved ? flow.handle.reset() : flow.handle.submit())}
          whileTap={ready && stage === 'entry' ? { scale: 0.97 } : undefined}
          initial={false}
          animate={{
            width: compact ? BUTTON_H : CONTENT_W,
            backgroundColor: btnColor,
            opacity: compact || saved || ready ? 1 : 0.42,
            boxShadow: `0 1px 2px rgba(0,0,0,0.18), 0 12px 26px -10px ${alpha(btnColor, ready || compact || saved ? 0.7 : 0)}`,
          }}
          transition={{
            width: spring.morph,
            backgroundColor: { duration: 0.35 },
            opacity: { duration: 0.25 },
            boxShadow: { duration: 0.35 },
          }}
        >
          <ButtonLabel stage={stage} />
        </motion.button>
      </div>
    </div>
  )
}
