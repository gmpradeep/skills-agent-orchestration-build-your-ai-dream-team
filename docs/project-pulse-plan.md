# Project Pulse implementation plan

## Goal and scope

Create a polished, lightweight static Project Pulse dashboard that lets Mona's contributors see each project's name, owner, status, recent activity, and priority at a glance. Use the brief's top-level `projects` array and make the dashboard easy to preview from the VS Code **Run Project Pulse Dashboard** configuration. The app is static: keep implementation within the four assigned targets below; do not introduce a framework, package manifest, or additional app files.

## Roles and file assignments

| Owner | Assigned target(s) | Responsibility |
| --- | --- | --- |
| Designer | `app/styles.css` | Define the dashboard's visual hierarchy, responsive layout, readable spacing and contrast, accessible status/priority treatments, and polished project-card appearance. Include `.dashboard` and `.project-card` selectors, rounded cards (`border-radius`), and subtle depth (`box-shadow`). Coordinate the class and responsive-layout contract with the Coder before styling. |
| Coder | `app/index.html` | Build semantic, accessible Project Pulse page structure; link `styles.css` and load `project-data.json`; render project cards with visible `status`, `recentActivity`, and `priority` fields. Include the `project-card` hook. Keep any required rendering logic inline so no unassigned script file is needed. |
| Coder | `app/project-data.json` | Supply valid strict JSON with a top-level `projects` array. Each representative project object includes `name`, `owner`, `status`, `recentActivity`, and `priority`, with concise contributor-friendly content. |
| Coder | `.vscode/launch.json` | Create strict JSON for the **Run Project Pulse Dashboard** configuration. Serve from `${workspaceFolder}/app` and open `index.html`, so the preview shows the dashboard rather than a directory listing. Choose a deterministic, available local serving/debug approach that supports fetching the JSON file. |

The Designer owns the stylesheet; the Coder owns the markup, data contract, and launch setup. The Designer advises on information hierarchy and visual requirements but should not edit Coder-owned files. The Orchestrator coordinates handoffs and keeps work within these assignments.

## Ordered phases and dependencies

1. **Agree on the interface contract (Orchestrator, with Designer and Coder).** Confirm the `projects` schema and required field names, the `.dashboard` and `.project-card` hooks, the markup that exposes all required values, and the static serving approach. This is a prerequisite for implementation: stylesheet selectors must match the markup, and launch must serve the directory so browser `fetch` can load JSON.
2. **Implement in parallel after the contract is agreed.**
   - The Coder creates `app/project-data.json`, then builds `app/index.html` against that schema and the agreed CSS hooks. The data shape must be settled before finalizing rendering; these two targets may be developed together by the same owner.
   - The Designer creates `app/styles.css` against the agreed hooks and page structure. This can proceed in parallel with the Coder's work once the contract is fixed; do not independently invent or rename selectors.
   - The Coder may prepare `.vscode/launch.json` in parallel once the static server choice is agreed. Its `cwd` and served directory must be `app/`, and its launch target must be `index.html`.
3. **Integrate and validate sequentially.** Review the four targets together, resolve mismatched field names/selectors or launch assumptions, then run the checks below. Any integration fix must stay in the same assigned targets.

The CSS and most of the data/markup work can run in parallel after the shared contract. Final integration cannot: it depends on all four targets being present and mutually consistent. The launch configuration depends on choosing a static serving method, and the rendered cards depend on the JSON schema. These are explicit dependencies, not separate uncoordinated implementations.

## Edge cases and implementation guidance

- The page may be opened with no project records or with a missing/unreadable/malformed JSON response. Show a clear empty or loading/error state rather than a blank dashboard or uncaught failure.
- A static page should be served over HTTP by the launch configuration; opening the HTML directly as `file://` can prevent fetching the JSON. Confirm that the selected launch/debug approach can serve `app/` without adding unassigned files.
- Keep field spelling and casing consistent: `recentActivity` is camelCase; the JSON key is `projects`. Provide sensible text fallback for absent/empty values so one incomplete record does not break all cards.
- Make status and priority understandable through text as well as color, preserve readable contrast, and allow cards and controls to reflow at narrow viewport widths without horizontal scrolling.
- Keep `app/project-data.json` and `.vscode/launch.json` strict JSON (no comments or trailing commas).

## Validation expectations

Use the repository's workflow checks as the acceptance contract; do not treat a successful file-existence check alone as proof of integration.

**Plan check (Step 2, `.github/workflows/2-step.yml`):** This plan is saved at `docs/project-pulse-plan.md` and names Project Pulse, Designer, Coder, all four assigned target paths, dependencies, parallel work decisions, and validation expectations.

**Implementation checks (Step 3, `.github/workflows/3-step.yml`):**

- Confirm these files exist: `app/index.html`, `app/styles.css`, `app/project-data.json`, and `.vscode/launch.json`.
- Confirm `app/index.html` includes the Project Pulse title, a `styles.css` reference, a `project-data.json` reference, `project-card` markup, and rendered `status`, `recentActivity`, and `priority` fields.
- Confirm `app/styles.css` includes `.dashboard`, `.project-card`, `border-radius`, and `box-shadow`.
- Confirm `app/project-data.json` has a top-level `projects` key and project entries with `name`, `owner`, `status`, `recentActivity`, and `priority`; validate it with `python3 -m json.tool app/project-data.json`.
- Validate `.vscode/launch.json` with `python3 -m json.tool .vscode/launch.json`; confirm it names the configuration **Run Project Pulse Dashboard** and targets `index.html`.
- As an integration smoke check, start the chosen launch configuration and verify the dashboard opens from the `app/` serving root and its project cards populate from the JSON. The workflow checks files, key phrases, and JSON syntax; this manual smoke check complements them rather than claiming the workflow runs the app.

Finally, run `bash scripts/validate-exercise.sh` to check repository exercise invariants, including workflow syntax and the expected Step 2/Step 3 prompts and checks. Keep implementation changes limited to the four assigned targets; this plan document is the Step 2 deliverable.
