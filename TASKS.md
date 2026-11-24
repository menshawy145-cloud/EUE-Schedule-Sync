# Implementation & Verification Tasks: Direct Outlook Web Compose & Blank Page Fix

## Task Checklist

- [x] **0. Prepare**
  - [x] Create project backup (excluding `node_modules` and `.git`) at `C:\Users\USER\mohamed_elmenshawy_eue_app_final_backup_pre_outlook_compose`
  - [x] Local git commit (`d276af4`: pre-outlook-compose state)
  - [x] Document previous deployment ID (`dpl_4eCKLETeVTy4ueA5WuHy1m6Kr1rD` / `https://eue-psi.vercel.app`)
  - [x] Inspect existing Reverse Verification & Forgot Password flows
  - [x] Write `TASKS.md`

- [x] **1. Frontend Implementation**
  - [x] Research/verify `login_hint` support in `outlook.office.com/mail/deeplink/compose` (omitted per Microsoft docs)
  - [x] Implement `src/utils/outlookCompose.js` (`buildOutlookComposeUrl`, `buildCopyText`)
  - [x] Implement `src/components/ReverseVerificationActions.js` (shared component for RegisterScreen & LoginScreen forgot password)
  - [x] Integrate into `RegisterScreen.js`
  - [x] Integrate into `LoginScreen.js` (Forgot Password modal)
  - [x] Implement comprehensive unit tests (`__tests__/outlookCompose.test.js` and component tests)
  - [x] Run and pass tests (13/13 passing)

- [x] **1.1 Blank Screen Diagnosis & Hardening Fix**
  - [x] Diagnosed root cause via headless Edge DevTools Protocol: `RegisterScreen.js` lacked `useEffect` import from `react` while invoking `useEffect` for cooldown timer, throwing `ReferenceError: useEffect is not defined` and unmounting entire React tree to blank `#root`.
  - [x] Added `useEffect` to `RegisterScreen.js`.
  - [x] Added `Alert` to `App.js` and `DashboardScreen.js` to prevent undeclared identifier crashes.
  - [x] Added `ErrorBoundary` class component around `NavigationRoot` in `App.js` with styled reload fallback so unhandled errors never render a blank white page.
  - [x] Hardened `AuthContext.js` to reset `token` and `user` to `null` if `/auth/me` fails.
  - [x] Hardened `api.js` with 12-second `AbortController` timeout to prevent hanging network calls on mobile/slow connections.

- [x] **2. Rebuild & Redeploy**
  - [x] Run `npx expo export --platform web` (425 modules, 796 kB bundle)
  - [x] Verify `.vercel/project.json` matches target `eue` project (`prj_nxfFdLFZpGDB37m9NXV9ES0VjTXH`)
  - [x] Deploy via `npx vercel --prod --yes` (Deployment: `dpl_5kV6PyLUKRAYRycDJSeoriRowFtK`)
  - [x] Verify live bundle contains `outlook.office.com/mail/deeplink/compose`
  - [x] Backend health check (`GET /` and `/openapi.json`) on PythonAnywhere
  - [x] Compare backend SHA-256 hashes local vs remote
  - [x] Document `/docs` and `/openapi.json` public reachability finding

- [x] **3. Live End-to-End Test (Test Account: mo***@uol.eue.edu.eg)**
  - [x] Database backup of `eue_schedule.db` created
  - [x] Pre-check user row, pending codes, lockout, cooldown state
  - [x] Trigger OTP request (recorded latency 3123ms, status 200, `email_sent: true`)
  - [x] Test CORS: `https://eue-psi.vercel.app`, OPTIONS preflight, hostile origin
  - [x] Test 60-second cooldown rejection (HTTP 429) without second email
  - [x] Verify GAS `check_verification` relay path (HTTP 200, OAuth permission granted)
  - [x] Live browser test on `https://eue-psi.vercel.app` at 390x844 and desktop: Login, Register navigation, Forgot Password modal, 0 console errors, 0 uncaught exceptions.

- [ ] **4. Clean Up (Awaiting explicit user confirmation)**
  - [ ] Delete only verification code row `ID: 97312657-2a4e-4d52-90c1-09fbcafffc11` created during this test
  - [ ] Confirm `users` table untouched

- [x] **5. Final Report**
  - [x] PASS / FAIL / NOT TESTED table
  - [x] Rollback instructions
  - [x] Proposals & findings
  - [x] Confirm no secrets, tokens, or codes leaked
