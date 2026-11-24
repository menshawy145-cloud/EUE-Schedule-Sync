# Implementation & Verification Tasks: Direct Outlook Web Compose

## Task Checklist

- [x] **0. Prepare**
  - [x] Create project backup (excluding `node_modules` and `.git`) at `C:\Users\USER\mohamed_elmenshawy_eue_app_final_backup_pre_outlook_compose`
  - [x] Local git commit (`d276af4`: pre-outlook-compose state)
  - [x] Document previous deployment ID (`dpl_4eCKLETeVTy4ueA5WuHy1m6Kr1rD` / `https://eue-psi.vercel.app`)
  - [x] Inspect existing Reverse Verification & Forgot Password flows
  - [x] Write `TASKS.md`

- [ ] **1. Frontend Implementation**
  - [ ] Research/verify `login_hint` support in `outlook.office.com/mail/deeplink/compose`
  - [ ] Implement `src/utils/outlookCompose.js` (`buildOutlookComposeUrl`)
  - [ ] Implement `src/components/ReverseVerificationActions.js` (shared component for RegisterScreen & LoginScreen forgot password)
  - [ ] Integrate into `RegisterScreen.js`
  - [ ] Integrate into `LoginScreen.js` (Forgot Password modal)
  - [ ] Implement comprehensive unit tests (`__tests__/outlookCompose.test.js` and component tests)
  - [ ] Run and pass tests

- [ ] **2. Rebuild & Redeploy**
  - [ ] Run `npx expo export --platform web`
  - [ ] Verify `.vercel/project.json` matches target `eue` project
  - [ ] Deploy via `npx vercel --prod --yes`
  - [ ] Verify live bundle contains `outlook.office.com/mail/deeplink/compose` and new copy text
  - [ ] Backend health check (`GET /` and `/openapi.json`) on PythonAnywhere
  - [ ] Compare backend SHA-256 hashes local vs remote
  - [ ] Document `/docs` and `/openapi.json` public reachability finding

- [ ] **3. Live End-to-End Test (Test Account: mohamed.elmenshawy26@uol.eue.edu.eg)**
  - [ ] Database backup of `eue_schedule.db`
  - [ ] Pre-check user row, pending codes, lockout, cooldown state
  - [ ] Trigger OTP request (record latency, status, content-type, masked response)
  - [ ] Test CORS: `https://eue-psi.vercel.app`, OPTIONS preflight, hostile origin
  - [ ] Test 60-second cooldown rejection (HTTP 429) without second email
  - [ ] Verify GAS `check_verification` relay path
  - [ ] User checks Outlook & confirms prefill / copy behavior
  - [ ] Regression checks (mobile 390x844 & desktop)

- [ ] **4. Clean Up**
  - [ ] Delete only verification codes generated during this test
  - [ ] Confirm `users` table untouched

- [ ] **5. Final Report**
  - [ ] PASS / FAIL / NOT TESTED table
  - [ ] Rollback instructions
  - [ ] Proposals & findings
  - [ ] Confirm no secrets, tokens, or codes leaked
