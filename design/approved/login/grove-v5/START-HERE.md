# CT-Frontend • Grove V5 login

**Approved by Mahmoud on 19 December 2026 for the mobile-first Calorie Tracker PWA.**
Design ID CT-LOGIN-GROVE-V5. This replaces all previous login proposals, including V3 and V4. Only the signed-out login presentation is approved.

## Your first response

Confirm this ID and the repository MahmoudELsayedMadboly/Vibe-Coding_CalorieTracker. Review the current AGENTS.md, relevant nested instructions, working tree, branch, authentication flow, styles and translations. Reply with the proposed implementation plan, affected files, dedicated branch, risks, questions and tests. Wait for Mahmoud to approve the plan before editing anything. The design approval alone does not authorize development, external actions or deployment.

## Review in order

1. Inspect [Mobile](mockups/Mobile.png) and [Compact](mockups/Compact.png). The photograph extends behind the entire form. Keep the food, bottle and tape in view together. Only the individual fields have glass backgrounds.
2. Check [Landscape](mockups/Landscape.png), [Tablet](mockups/Tablet.png) and [Desktop](mockups/Desktop.png). Each shows one continuous image filling the screen.
3. Open the [interactive reference](reference/Grove-V5-Preview.html) offline with its test values only. Use the initial Grove login. Ignore the demo helper, example credentials, other screens, themes and simulated authentication in production.
4. Read [design](spec/Design.md), [tokens](spec/grove.tokens.json), [integration](spec/Integration.md), [copy](spec/Copy.json) and [acceptance](spec/Acceptance.md). Use the bundled original images, icons, mark and typefaces. Preserve font licenses.
5. Compare the resulting implementation against the PNGs at matching viewport dimensions. Report deviations, device and browser coverage, build results and any untested cases. Use redacted or synthetic data for all evidence.

Scope excludes a new sign-up design, role screens, app shell changes, backend, database, dependency upgrades, commits, pushes, pull requests and deployments. If an approved detail conflicts with usability or existing behavior, explain it in the plan. Do not silently substitute a different layout.

## Repeatable intake

On a future request to review an approved design, use the exact package Mahmoud supplies or identifies. Confirm the design ID and scope in manifest.json. Skip previously reviewed IDs unless asked to revisit them. When multiple new packages are available, report their IDs and confirm scope before combining work. Keep design files outside the production bundle. Only act on explicit approval from Mahmoud.
