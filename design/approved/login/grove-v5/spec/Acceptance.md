# Grove V5 · Mobile-first acceptance checklist

This is a test plan for the implementation. Record pass, fail, blocked or skipped and evidence per row. Design preview inspection does not count as implementation QA.

| ID | Check | Expected result |
|---|---|---|
| 01 | 390 × 844, English | Compare Mobile.png. Continuous scene behind the controls. Full bowl, bottle cap, apple, tomatoes and measuring tape visible as composed. Fields about 335 × 58. Button 160 × 44. Omit demo copy, sample values and review controls. |
| 02 | 360 × 800 and 430 × 932 | Fields about 310 and 345 px wide, respectively. No split, clipped subjects, nonuniform center scale or horizontal scroll. |
| 03 | 320 × 568 and 844 × 390 | Compare Compact.png and Landscape.png. Compact removes the tagline. Short landscape restores it and removes the script. At default scale the still life stays clear of the controls. At 200% zoom preserve access to all controls through scrolling. |
| 04 | Breakpoints | Check 539/540, 629/630, 710/711 CSS px, square ±1 px and heights 650/651 and 760/761. Rotate both ways. No seams, empty borders, form collisions or distorted subjects. |
| 05 | 768 × 900 and 1280 × 800 | Compare Tablet.png and Desktop.png. Tablet uses portrait shot and a 160 × 44 button. Desktop uses landscape shot and a 186 × 46 button. Preserve left brand and right form, including at 1024 × 768. |
| 06 | Android Chrome and iPhone Safari, in browser and installed standalone | Check portrait, landscape, rotation, notches, home indicator and keyboard open/close. Focused field and actions stay reachable. No broken viewport, locked scroll or duplicate UI. Record actual devices and OS versions. |
| 07 | English and Arabic | Verify both directions, toggle, persistence after reload, failure state, long translated messages, logical icon positions, LTR credential values and unchanged photo. |
| 08 | Keyboard and assistive technology | Logical tab order through language, email, password, reveal, submit, mode change. Labels, names, focus, Enter, error announcement and status announcements work. No focus trap. |
| 09 | Touch and contrast | Aim for 44 × 44 px touch regions including invisible padding. Verify WCAG 2.2 AA against actual rendered backgrounds. Check normal text 4.5:1, large text and meaningful control boundaries 3:1. Inspect the subtle field outline and focus state. Flag contrast changes for review. |
| 10 | Missing, incorrect and unconfirmed credentials, throttling, network failure | Correct localized response, input retained, no password exposure, no navigation and a working retry. Login does not enforce sign-up strength rules. |
| 11 | Password reveal, autofill, repeated taps and slow submission | No accidental submit on reveal, correct input autocomplete, one request per submit, localized busy label, stable dimensions and recovery. |
| 12 | Sign up and return | Existing signup password guidance, validation, duplicate-account handling and confirmation notice survive. Old errors and notices clear when changing modes. Use mocks unless writes are authorized. |
| 13 | Session loading, returning user, success, forced password change, logout | Existing gates remain authoritative. No login flash while checking session. No role bypass, dashboard redesign or stale password visibility. |
| 14 | Reduced motion, missing background, fonts and blur disabled | Controls remain readable and operable, with no movement when motion is reduced. |
| 15 | Production PWA build | Run npm run build, npm run i18n:check and applicable existing tests. Check console, cache warnings, repeat launch, offline asset fallback and service-worker update. Do not imply offline login succeeds. |
| 16 | Scope and evidence | No unrelated screens, package upgrades or backend edits. Supply changed files, branch, working tree status, known limitations, test results, EN/AR phone captures and tablet/desktop evidence. Mahmoud performs final acceptance. |

## Comparison procedure

Start at 100% zoom with the supplied fonts loaded. Compare geometry against the tokens, reference artboards and the first screen of the archived preview. Reproduce the protected photo framing, ink, button shape and alignment. Allow browser text rasterization and viewport-height differences. Check fields and buttons within approximately 2 CSS px at matching dimensions as a QA guide. Report larger mismatches with screenshots. Use fictitious credentials only in isolated test fixtures. Redact account information in all implementation evidence.
