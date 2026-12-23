import './password.css'
import './web.css'
import { useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Fingerprint, Mail, Radar, ShieldCheck } from './password-strength-icons'
import { spring } from './lib/tokens'
import { alpha } from './lib/color'
import { GREEN } from './choreography'
import { WEB_COL_W, WEB_TUBE_H } from './layout'
import { ButtonLabel, Checklist, FluidTube, Lock, PasswordField, StatusLine, StrengthHeader, SuggestLink, roll, swap, useOnChange } from './parts'
import { usePasswordFlow, type PasswordHandle } from './usePasswordFlow'


export interface PasswordStrengthWebProps {
  ref?: Ref<PasswordHandle>
  theme?: 'light' | 'dark'
  accent?: string
  particles?: boolean
  email?: string
  onChange?: (s: { password: string; level: number; label: string }) => void
  onSaved?: (r: { savedAt: Date }) => void
}

const NAV = ['Product', 'Security', 'Pricing', 'Docs']
const STEPS = ['Account', 'Security', 'Profile']
const TRUST = [
  { icon: ShieldCheck, label: 'End-to-end encrypted' },
  { icon: Radar, label: 'Breach monitoring' },
  { icon: Fingerprint, label: 'Passkey ready' },
]

/**
 * Web sign-up page, step 2 (security). The form sits on the right; on the left a vault panel holds
 * a large padlock and a strength read-out, and its whole backdrop washes with the meter colour.
 */
export function PasswordStrengthWeb({
  ref,
  theme = 'light',
  accent = '#5B5CF0',
  particles = true,
  email = 'maya.chen@cobalt.app',
  onChange,
  onSaved,
}: PasswordStrengthWebProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const flow = usePasswordFlow({ rootRef, accent, theme, particles, tube: { width: WEB_COL_W, height: WEB_TUBE_H }, onSaved })
  const { stage, password, strength } = flow
  useImperativeHandle(ref, () => flow.handle)
  useOnChange(flow, onChange)

  const dark = theme === 'dark'
  const saved = stage === 'saved'
  const compact = stage === 'saving'
  const ready = password.length > 0
  const btnColor = saved ? GREEN : accent
  const big = !password.length ? 'Waiting for a password' : saved ? 'Vault secured' : strength.label
  const bigSub = !password.length
    ? 'Your strength read-out appears here'
    : saved
      ? 'Saved with end-to-end encryption'
      : strength.common
        ? 'Found in breached-password lists'
        : `Would take ${strength.crack === 'instantly' ? 'no time' : strength.crack} to crack`

  return (
    <div ref={rootRef} className="sl-signup" data-theme={theme} data-stage={stage} style={{ '--accent': accent } as CSSProperties} aria-label="Create your account">
      {/* ---------- header ---------- */}
      <header className="sl-signup__header flex items-center px-10">
        <div className="flex items-center gap-2.5">
          <span className="sl-signup__logo grid size-8 place-items-center rounded-[10px]">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
              <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Z" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
              <circle cx="12" cy="12" r="3" fill="#fff" />
            </svg>
          </span>
          <span className="sl-signup__display text-[18px] font-bold">Cobalt</span>
        </div>
        <nav className="sl-signup__nav ml-12 flex gap-8" aria-label="Main">
          {NAV.map((n) => (
            <a key={n} href="#" onClick={(e) => e.preventDefault()}>
              {n}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-[13.5px]">
          <span style={{ color: 'var(--ink-3)' }}>Already have an account?</span>
          <button type="button" className="sl-signup__ghost h-9 rounded-full px-4 font-semibold">
            Sign in
          </button>
        </div>
      </header>

      <div className="flex gap-20 px-10 pt-6">
        {/* ---------- vault panel (left) ---------- */}
        <section className="sl-signup__panel relative shrink-0 overflow-hidden" style={{ width: 600, height: 626 }} aria-label="Password strength">
          <div aria-hidden className="absolute inset-0">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                data-part="vault-ring"
                className="sl-signup__vault-ring absolute top-[232px] left-1/2 rounded-full"
                style={{
                  width: 230 + i * 110,
                  height: 230 + i * 110,
                  marginLeft: -(230 + i * 110) / 2,
                  marginTop: -(230 + i * 110) / 2,
                  opacity: 1 - i * 0.2,
                  borderStyle: i % 2 ? 'dashed' : 'solid',
                }}
              />
            ))}
          </div>

          <div className="absolute top-[128px] left-1/2" style={{ marginLeft: -75 }}>
            <Lock size={150} specs={flow.specs} particles={particles} />
          </div>

          <div className="absolute inset-x-0 top-[372px] text-center">
            <div className="relative h-[46px]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={big}
                  className="sl-signup__display absolute inset-x-0 text-[38px] leading-[46px] font-[680]"
                  style={{ color: password.length ? 'var(--mc-ink)' : 'var(--ink-3)' }}
                  initial={{ opacity: 0, y: 12, scale: big === 'Strong' || saved ? 0.86 : 1 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, transition: { duration: 0.16, delay: 0 } }}
                  transition={big === 'Strong' || saved ? spring.bouncy : roll.transition}
                >
                  {big}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="relative mt-1 h-[22px] text-[15px]" style={{ color: 'var(--ink-2)' }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={bigSub} className="absolute inset-x-0" {...roll}>
                  {bigSub}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-7 flex justify-center gap-2.5">
            {TRUST.map(({ icon: Icon, label }) => (
              <span key={label} className="sl-signup__glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold">
                <Icon size={14} strokeWidth={2.2} style={{ color: 'var(--mc-ink)' }} />
                {label}
              </span>
            ))}
          </div>
        </section>

        {/* ---------- form (right) ---------- */}
        <section className="flex flex-col justify-center" style={{ width: WEB_COL_W, height: 626 }}>
          <ol className="flex items-center gap-2 text-[12.5px] font-semibold" aria-label="Sign-up progress">
            {STEPS.map((s, i) => {
              const done = i === 0 || (i === 1 && saved)
              const current = i === 1 && !saved
              return (
                <li key={s} className="flex items-center gap-2" aria-current={current ? 'step' : undefined}>
                  <motion.span
                    className="grid size-[22px] place-items-center rounded-full text-[11px]"
                    initial={false}
                    animate={{
                      backgroundColor: done ? (i === 1 ? GREEN : accent) : current ? alpha(accent, 0.14) : 'rgba(0,0,0,0)',
                      color: done ? '#ffffff' : current ? accent : dark ? '#6e6e78' : '#9a9caa',
                      boxShadow: done || current ? `inset 0 0 0 1.5px ${alpha(accent, 0)}` : `inset 0 0 0 1.5px ${dark ? '#3a3a42' : '#d9dae2'}`,
                    }}
                    transition={{ duration: 0.3 }}
                  >
                    {done ? <Check size={12} strokeWidth={3.4} /> : i + 1}
                  </motion.span>
                  <span style={{ color: current ? 'var(--ink)' : 'var(--ink-3)' }}>{s}</span>
                  {i < STEPS.length - 1 && <span className="sl-signup__step-line mx-1 h-px w-8" />}
                </li>
              )
            })}
          </ol>

          <div className="relative mt-5 h-[42px]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h1 key={saved ? 'done' : 'set'} className="sl-signup__display absolute inset-x-0 text-[36px] leading-[42px] font-[680]" {...swap}>
                {saved ? 'You’re all set' : 'Set your password'}
              </motion.h1>
            </AnimatePresence>
          </div>
          <p className="mt-1.5 text-[15px]" style={{ color: 'var(--ink-2)' }}>
            Choose something only you would know.
          </p>

          <div className="sl-signup__email mt-4 flex h-[34px] items-center gap-2 self-start rounded-full pr-3 pl-2.5 text-[13.5px]">
            <Mail size={15} strokeWidth={2.2} style={{ color: 'var(--ink-2)' }} />
            <span className="font-medium">{email}</span>
            <span className="grid size-[16px] place-items-center rounded-full text-white" style={{ background: GREEN }}>
              <Check size={10} strokeWidth={3.6} />
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <span className="sl-pw__label">Password</span>
            <SuggestLink flow={flow} />
          </div>
          <div className="mt-2">
            <PasswordField flow={flow} height={56} fontSize={18.5} placeholder="Create a strong password" />
          </div>

          <div className="mt-4">
            <StrengthHeader flow={flow} compact />
            <div className="mt-2">
              <FluidTube width={WEB_COL_W} height={WEB_TUBE_H} />
            </div>
            <div className="mt-2.5">
              <StatusLine flow={flow} />
            </div>
          </div>

          <div className="mt-3">
            <Checklist flow={flow} />
          </div>

          <div className="mt-6 flex justify-center" style={{ height: 54 }}>
            <motion.button
              type="button"
              className="sl-pw__btn flex items-center justify-center"
              aria-label={saved ? 'Account created, start over' : 'Create account'}
              aria-busy={compact}
              disabled={saved ? false : !ready || stage !== 'entry' || flow.scrambling}
              onClick={() => (saved ? flow.handle.reset() : flow.handle.submit())}
              whileTap={ready && stage === 'entry' ? { scale: 0.98 } : undefined}
              initial={false}
              animate={{
                width: compact ? 54 : WEB_COL_W,
                backgroundColor: btnColor,
                opacity: compact || saved || ready ? 1 : 0.42,
                boxShadow: `0 1px 2px rgba(0,0,0,0.18), 0 14px 30px -12px ${alpha(btnColor, ready || compact || saved ? 0.7 : 0)}`,
              }}
              transition={{ width: spring.morph, backgroundColor: { duration: 0.35 }, opacity: { duration: 0.25 }, boxShadow: { duration: 0.35 } }}
            >
              <ButtonLabel stage={stage} idle="Create account" done="Account created" />
            </motion.button>
          </div>
          <p className="mt-3.5 text-center text-[12.5px]" style={{ color: 'var(--ink-3)' }}>
            By continuing you agree to the <span style={{ color: 'var(--ink-2)', textDecoration: 'underline' }}>Terms</span> and{' '}
            <span style={{ color: 'var(--ink-2)', textDecoration: 'underline' }}>Privacy Policy</span>.
          </p>
        </section>
      </div>
    </div>
  )
}
