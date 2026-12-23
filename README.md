# React Password Strength Meter

A password field that reacts to every key. Common passwords drain the meter red, rules tick live as you type, and
"Suggest strong" writes a password that meets every rule. Comes as a full web sign-up page and a mobile card.

Built with React, TypeScript, GSAP and Motion, styled with Tailwind CSS v4.

## Run it

```bash
npm install
npm run dev
```

Type `hello123`, erase it, then press **Suggest strong**.

## Use it in your project
Copy the `src/password-strength/` folder, install `gsap` and `motion` (and Tailwind CSS v4), then:

```tsx
import { PasswordStrengthWeb, PasswordStrength } from './password-strength'

<PasswordStrengthWeb />
<PasswordStrength />
```

The web page is 1200 × 742 px and the card is 380 px wide. `src/App.tsx` shows the page on wide screens and the card on narrow ones.

## Connect your API
Replace `savePassword` in `src/password-strength/service.ts` with a call to your server. The scoring rules are in `strength.ts`.
The meter is a guide for the user: check the password again on your server.

## Props
| Prop | Default | What it does |
| --- | --- | --- |
| `theme` | `'light'` | `'light'` or `'dark'`. |
| `accent` | `#5B5CF0` | The main colour. Any CSS hex colour. |
| `particles` | `true` | Sparks at the big moments. |
| `email` | sample | The address on the sign-up page (web only). |
| `onChange(state)` | | Called with `{ password, level, label }` on every change. |
| `onSaved(result)` | | Called once the password is saved. |

---

Made by [@starloom.in](https://instagram.com/starloom.in). Leave a ⭐ if you like it!
