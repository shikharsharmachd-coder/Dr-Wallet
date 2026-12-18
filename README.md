# Dr. Wallet — React version

The Dr. Wallet site rebuilt with React + Vite + React Router.

```powershell
npm.cmd install
npm.cmd run dev      # http://localhost:5173
npm.cmd run build    # production build in dist/
npm.cmd test         # run the automated tests (Vitest)
```

**Live site:** <https://shikharsharmachd-coder.github.io/Dr-Wallet/>

## Deployment

Every push to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml), which builds the
app and publishes `dist/` to GitHub Pages (repo **Settings → Pages → Source: GitHub Actions**).
`npm run build` also copies `index.html` to `404.html`, so refreshing on a page like `/Dr-Wallet/dashboard`
still loads the app instead of GitHub's 404 page.

## Tests

`npm test` runs the automated tests in `src/utils/*.test.js` with [Vitest](https://vitest.dev):
category detection, the "safe to spend" maths, Hot Topics, ledger filters, fixed-cost due dates
and form validation. GitHub runs them on every push before deploying, so a failing test stops the deploy.

## Routes

| URL          | Page                         |
|--------------|------------------------------|
| `/`          | Loading screen → `/home`     |
| `/home`      | Home                         |
| `/about`     | About                        |
| `/contact`   | Contact + FAQ                |
| `/signin`    | Sign in                      |
| `/signup`    | Sign up                      |
| `/dashboard` | Dashboard (login required)   |

## Folder structure

```text
src/
  pages/        one component per page
  components/   Navbar, Footer, Modal, Captcha, PasswordField, UserMenu, ...
    dashboard/  BudgetCard, FixedCosts, FlipChartCard, QuickAdd, HotTopics, Ledger, ...
  context/      ThemeContext, AuthContext, ToastContext
  hooks/        usePageStyles, useDashData, useReveal, useScrollToHash
  data/         arrays of page content (cards, icons, FAQs, categories)
  utils/        storage, validation, captcha, dashboard calculations
  styles/       the original CSS files, unchanged
```

## Concepts used

1. **useState** — every form field, error messages, theme, modals, filters, dashboard data.
2. **useRef** — focusing inputs (first invalid field, quick-add input after adding),
   the flip-card's drag state, the user menu's outside-click check, the loader's animation frame.
3. **useEffect** — loader timer, saving the theme, page titles, scroll-to-section,
   scroll-reveal observer, closing menus on outside click, Escape key for the manager modal.
4. **Rendering from arrays** — feature cards, hero chips, chart bars, ledger rows, steps, values,
   FAQs, categories are all arrays in `src/data/` rendered with `.map()`.
5. **Promises** — `signIn`, `signUp`, `updateProfile` (AuthContext) and the contact form's
   `sendMessage` return Promises and are used with `async/await` and `try/catch`.

All data stays in `localStorage` using the same keys as the HTML version,
so accounts and expenses created there still work here.

Live site: https://dr-wallet.vercel.app

## Project Improvements

Dr. Wallet is continuously evolving through documentation updates, feature enhancements, and bug fixes to improve the overall user experience.
