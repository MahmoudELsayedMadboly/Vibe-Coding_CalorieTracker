# Integration notes for CT-Frontend

## Boundaries

Repository reviewed read-only on main, 19 December 2026. Use only MahmoudELsayedMadboly/Vibe-Coding_CalorieTracker. Refresh the review against your working revision before coding. The approved scope is the Grove V5 signed-out login presentation on the mobile-first PWA. Scope does not include a native rewrite, new authentication methods, other roles, dashboards, global themes or a standalone sign-up redesign.

| Location | What must survive |
|---|---|
| AGENTS.md | Read root and applicable nested instructions. Submit plan and wait for Mahmoud's authorization. After approval use a dedicated branch such as frontend/feature/grove-v5-login from the agreed base. Preserve existing work. |
| src/App.jsx around 5772–5864 | Session undefined shows a check in progress. Only the null-session branch shows the shared form. Scope new layout and typography locally. The authenticated shell must stay unchanged. |
| src/App.jsx around 1230–1280 | Reuse handleAuthSubmit, authMode, authEmail, authPassword, authBusy, authError and authNotice. Keep the existing localized error mapping. Preserve Supabase signInWithPassword and signUp behavior. |
| src/App.jsx around 1199–1210, 1308–1330 and 5865 onward | Preserve session listeners, loading and mandatory password-change checks. No demo redirect or bypass. A session alone does not authorize showing a dashboard. |
| src/main.jsx, src/i18n/index.js, src/i18n/i18n.css, src/locales/en.json and ar.json | Keep saved language, initialization before render, lazy Arabic loading and document direction. Continue using t, setLanguage and the existing language error path. Check usages before renaming a shared key. |
| vite.config.js | Preserve the standalone manifest, icons and service worker update strategy. Check asset cache behavior in the production build. |

## From prototype to product

- The archived HTML is an interactive visual reference. Its sample login always opens a fake client, and demo sign-up never registers a real account. Reuse none of this logic. Remove all review controls, device frames, sample credentials, the demo helper, prototype validation and fictitious navigation. Use empty initial credentials and allow browser autofill.
- Keep V5's Welcome back! heading and Email address label through localized strings. The repository's current title and email label differ. See Copy.json. The small helper is for the preview only. Reserve equivalent visual spacing without inserting new production copy. Keep the brand lockup left-to-right as approved, even within the Arabic view.
- Preserve the existing shared sign-up mode, strength rules, account confirmation notices and return to login. Do not remove the Sign up action. Reuse the common presentation where necessary to maintain the shared view. Show any separate sign-up visual change to Mahmoud for approval.
- The project uses React, Vite, Supabase and lucide-react. No additional library is required. Scope styles to this screen. The supplied mail, lock and eye vectors are the original prototype paths. Use the supplied mark or the original two-leaf shape treatment. Do not replace app-wide icons or PWA identity.

## State and interaction guidance

| State | Visible and functional result |
|---|---|
| Initial | One heading and a semantic form. The labels are real accessible labels, independent of value or placeholder. Use email autocomplete and current-password for login. Use new-password for sign-up. |
| Focus / autofill | 2 px forest outline, 2 px offset around the whole field. Maintain contrast with browser autofill. Ensure the accessible name excludes the reveal button text. Keep the active field visible when the keyboard opens. |
| Reveal | Mask by default. A non-submit eye button toggles visibility without clearing the value, moving the cursor unnecessarily or submitting. Change its localized name between Show password and Hide password. Re-mask when switching modes or leaving login. |
| Submit | Tap or Enter calls the existing handler once. Do not impose the prototype's six-character minimum, signup constraints or new email normalization on login. Keep the current missing-fields validation and error precedence. |
| Busy | Replace the action label with common.pleaseWait. Retain button size, disable repeat submits and expose busy status. Existing busy opacity is 0.6. Restore interactivity when the request resolves. |
| Failure | Preserve the entered values. Show the existing translated message below the action and before the mode switch. Announce errors and associate invalid fields with the message. Use a localized text alert with the supplied error colors and no color-only cues. |
| Sign up | Clear old notices and errors on mode change. Keep current account rules, translated password guidance and account confirmation handling. Preserve existing field retention. A notice uses the notice colors and polite announcement. |
| Language switch | Keep language on the opposite end of the heading. Switch field alignment and logical icon positions for Arabic. Keep email and credential values LTR. Preserve user input, language persistence and loading failure handling. Do not mirror the food photo. |
| Success | Let the current session listener, role checks and password gate determine the next view. No new success screen. |
| Missing assets | Fall back to warm cream with opaque off-white fields and dark readable text. Use existing Arabic glyph coverage and system sans fallback. The form stays usable without blur, image or web fonts. |

For errors and notices, retain the current 10 px top gap and 8 × 10 px padding. Let content expand in flow. Keep a readable local backing for messages and footer when expanded states reach detailed areas of the photograph. These are integration recommendations for states outside the approved resting view.

## PWA assets

Bundle the supplied portrait and landscape PNGs. Select the appropriate source according to Design.md. Avoid fetching both at startup when possible. Verify that cache limits, offline fallback, font files and service worker updates work as intended. Keep both font licenses with the fonts. Confirm any necessary cache configuration change in the plan. Never include prototype HTML, screenshots or demo content in the app.

The references cover the approved English resting state. Arabic adaptation, loading, validation and error treatment follow the existing product and require regression review. Use isolated fixtures for account creation and other actions involving writes.
