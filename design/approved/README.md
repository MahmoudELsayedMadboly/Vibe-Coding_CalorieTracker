# Calorie Tracker • Approved designs

Use this index when Mahmoud asks CT-Frontend to review the latest approved design. This is a design reference branch. Use the current application base for planning and implementation. Do not merge this branch into the application.

## Current handoff

| Screen | Approved version | Approved on | Requested action |
|---|---|---|---|
| Signed-out login | [CT-LOGIN-GROVE-V5](login/grove-v5/START-HERE.md) | 19 December 2026 | Return an implementation plan for approval |

[Mobile](login/grove-v5/mockups/Mobile.png) · [Small phone](login/grove-v5/mockups/Compact.png) · [Landscape](login/grove-v5/mockups/Landscape.png) · [Tablet](login/grove-v5/mockups/Tablet.png) · [Desktop](login/grove-v5/mockups/Desktop.png)

![Approved Grove V5 mobile login](login/grove-v5/mockups/Mobile.png)

## Review workflow

1. Read the [handoff](login/grove-v5/START-HERE.md) and [manifest](login/grove-v5/manifest.json). Confirm the version and screen in your response. This version supersedes earlier login proposals.
2. Inspect the reference screens, interactive preview, assets and specifications. Check the package against its [checksums](login/grove-v5/SHA256SUMS.txt) from inside the version folder. Open the HTML locally with fictitious details only.
3. Review the latest applicable AGENTS.md and existing behavior in Vibe-Coding_CalorieTracker. Use the design branch as a reference only. Preserve the current working tree, user changes and application branch.
4. Send Mahmoud a concise plan with affected files, proposed task branch, implementation risks, accessibility and responsive checks, localization, test coverage and any deviations. Wait for separate implementation approval before editing. A review request does not authorize any commit, push, pull request, merge or deployment.
5. When the same design has already been reviewed in this task, report its status without starting duplicate work. If a reference cannot be read, name the missing item and stop short of claiming the design was reviewed.

## Updating this index

CT-Designer keeps each approved screen in its own version folder under `design/approved/` on the `design/approved` branch. Add new versions alongside existing ones. Update the current handoff and keep unrelated pending designs listed. Include the approval date, manifest, original artwork, mockups, specifications, prototype and acceptance criteria. Keep implementation work on separate application branches.
