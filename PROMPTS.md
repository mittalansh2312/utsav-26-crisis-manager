Prompting & AI Engineering Log — UTSAV ’26

Project: UTSAV ’26 — Live Festival Schedule & Crisis Engine
Problem Track: Problem 3 — The Crisis Manager
AI Tools Orchestrated: Google Antigravity (Gemini) + Claude
Live Deployment: https://utsav-26-crisis-manager.vercel.app
Source Repository: https://github.com/mittalansh2312/utsav-26-crisis-manager

Philosophy: Deliberate Steering Over Blind Generation

Rather than asking an AI to "build a festival scheduler" in one vague prompt, we treated AI as an engineering pair-programmer governed by strict architectural guardrails:
1. Never trust LLMs with hard constraint math: LLMs routinely hallucinate room capacities, double-book slots, or drift past budget ceilings. All optimization runs inside a deterministic TypeScript solver (src/lib/solver.ts).
2. Test against realistic edge cases: We iteratively stressed the solver with sequential disruptions—completed events that cannot move, two simultaneous venue closures requiring a multi-event room swap, and a sudden 30% sponsor budget withdrawal.
3. Eliminate generic "AI UI" clichés: Whenever generated interfaces looked like sterile spreadsheets, suffered from z-index overlap, or relied on fatiguing neon-on-black palettes, we intervened with concrete spatial, typographic, and interaction specs.

Round 1: Deterministic Engine Architecture & Original Festival Branding

Context & Risk:
A naive LLM-backed scheduler fails automated constraint audits. We also wanted an original, culturally authentic Indian college festival brand (UTSAV ’26) with zero blank-screen latency on first load.
Exact Steering Prompt:
"Build a full-stack Next.js (App Router) + TypeScript web application called 'UTSAV ’26 — Live Festival Schedule & Crisis Engine'. Do NOT use an LLM for scheduling math. Build a deterministic constraint-optimization solver (src/lib/solver.ts) enforcing hard room capacity limits, single-event-per-room-slot non-overlap, volunteer shift caps (50 total across 5 time slots), and a strict INR 5,00,000 budget ceiling across 30 events and 10 venues. Expose POST /api/schedule and pre-load the baseline schedule synchronously on the server so there are zero blank screens."
What Changed & Why:
• Established src/lib/solver.ts, src/lib/types.ts, src/lib/festivalData.ts, and src/app/api/schedule/route.ts.
• Pre-computed the 30-event baseline schedule synchronously inside src/app/page.tsx so judges never see a blank screen or loading spinner.

Round 2: Multi-Event Smart Room Swaps, Locked History & Zero-Drift Totals

Context & Risk:
Simple greedy reschedulers fail when a 200-attendee flagship workshop loses its room while all 220+ seat venues are occupied—even if an 80-attendee event currently sitting in a 220-seat room could be shifted into an empty 120-seat room. Furthermore, incremental counter updates during sequential crises risk financial or volunteer count drift.
Exact Steering Prompt:
"Upgrade src/lib/solver.ts to handle sequential disruptions without violating any hard constraint:
1. Lock Completed Events: Any event marked completed (or occurring in a time slot prior to the disruption timestamp) MUST stay strictly locked in its original venue and slot, and its cost stays permanently deducted from the budget.
2. Multi-Event Smart Room Swaps (trySmartSwapInSlot): If a high-priority large event (e.g., 200 attendees) loses its room, check if moving an already-scheduled smaller event (e.g., 80 attendees) from a 220-seat room into an open 120-seat room frees up the 220-seat room for the larger event. Perform that swap automatically so both events survive.
3. Priority-Aware Budget Pruning: When a sponsor withdraws and total budget drops (INR 5,00,000 -> INR 3,50,000), relocate to cheaper venues first, then drop lowest-priority, highest-cost upcoming events until total_spend <= revised_budget.
4. Zero-Drift Consistency: Compute total_spend, remaining_funds, and unassigned_volunteers directly by summing the final schedule array—never hardcode or estimate totals.
5. Explainable Change Log: Every entry in change_log must include event_id, event_name, action, from, to, and a crystal-clear reason citing exact capacities, priorities, or rupee savings."
Verified Solver Audit (POST /api/schedule):

Sequential Test Scenario	Events Running	Cancelled	Spend / Budget Cap (INR)	Hard Violations	Verified Solver Behavior
Baseline State
	30 / 30	0	₹4,60,000 / ₹5,00,000	0	Synchronous server render
Step 1: Keynote Speaker Cancels
	29 / 30	1	₹4,25,000 / ₹5,00,000	0	Disrupted session cancelled; freed ₹35k
Step 2: Close 2 Venues
	29 / 30	1	Within Cap	0	Smart Swap rescued EVT-15 & EVT-14
Step 3: Sponsor Pulls Out (-30%)
	18 / 30	12	₹3,44,000 / ₹3,50,000	0	Priority pruning under ₹3.5L cap

Round 2: Multi-Event Smart Room Swaps, Locked History & Zero-Drift TotalsExport to Sheets

Round 3: Rejecting Generic Spreadsheet UI for an Architectural 2D Campus Stage Map

Context & Risk:
Our initial grid interface functioned mathematically but looked like an enterprise admin table rather than an intuitive festival operations center. Operators needed a spatial way to trace relocations across venues and time slots.
Exact Steering Prompt:
"Keep src/lib/solver.ts, src/lib/types.ts, src/lib/festivalData.ts, and src/app/api/schedule/route.ts completely intact. Redesign the primary landing view into an interactive 2D SVG/CSS 'UTSAV ’26 Campus Grounds' map showing all 10 venues connected by illuminated campus walkways, district zones, stage spotlight cones, and live circular occupancy rings. When a crisis moves or Smart-Swaps an event in the active slot, draw an animated curved SVG trajectory arc from the old stage to the destination stage with a floating 'SMART SWAP' pill, and make every stage clickable to open a 'Backstage Stage Pass' drawer."
What Changed & Why:
• Created CampusStageMap.tsx alongside ScheduleGrid.tsx and JudgeJsonRunner.tsx, synced to a live DecisionTraceSidebar.tsx and bottom Director HUD with [1], [2], [3], [R] keyboard shortcuts.

Round 4: Runtime Error Recovery & Offline-Safe Build Hardening

Context & Risk:
During rapid component refactoring, Next.js threw a 500 Internal Server Error due to missing "use client" boundaries and stale .next build artifacts, alongside an external Google Fonts network fetch warning.
Exact Steering Prompt:
"Audit src/app/page.tsx and all files in src/components/ for missing "use client" directives and mismatched prop types. Make font loading offline-safe so production builds never stall on network fetches, and verify npm run build compiles with 0 TypeScript or Next.js errors."
What Changed & Why:
• Fixed client component boundaries, hardened npm run build to compile cleanly (0 errors), and verified 200 OK server responses across / and /api/schedule.

Round 5: Multi-Tool Continuity (Antigravity → Claude) & Editorial Typography

Context & Risk:
Upon hitting model usage limits in Google Antigravity, we serialized our src/ codebase (utsav_code.txt) and transitioned into Claude without losing any solver logic, focusing next on typographic hierarchy and self-documenting rule clarity.
Exact Steering Prompt:
"Keep solver.ts, types.ts, festivalData.ts, and route.ts 100% untouched. Upgrade layout.tsx, page.tsx, and WarRoomClient.tsx with expressive typography (Space Grotesk for display headers + JetBrains Mono with tabular-nums for live rupee counters and seat gauges), add a compact '4 Hard Rules Enforced' guarantee bar, add a 'Download Revised Plan (.json)' export button, and enforce pb-32 bottom padding so the floating Director HUD never overlaps bottom drawers."
What Changed & Why:
• Eliminated numeric jitter during live crisis transitions using tabular-nums monospace counters.
• Added one-click JSON schedule export and an explicit rule-audit header for judge clarity.

Round 6: Fixing the + Custom Crisis Z-Index Trap via React Portals

Context & Risk:
Manual QA revealed a critical usability bug: clicking + Custom Crisis opened a popover whose form controls were trapped underneath the elevated right-hand Live Decision Trace and Volunteer Shift Audit sidebar cards, making custom disruptions unclickable.
Exact Steering Prompt:
"Fix the + Custom Crisis stacking bug by rendering the Custom Crisis panel via ReactDOM.createPortal(..., document.body) at z-[9999] as a sleek centered glassmorphic modal dialog (with backdrop blur and Esc-to-close) so it ALWAYS floats cleanly above every sidebar, matrix, and bottom HUD."
What Changed & Why:
• Refactored CustomCrisisPopover.tsx to render via createPortal at z-[9999], completely resolving the stacking-context collision.

Round 7: Tactile "Royal Twilight" Palette, Duotone Icons & Cursor Diya Edge-Glow

Context & Risk:
Harsh neon cyan/magenta accents on pitch-black backgrounds felt visually fatiguing and generic—especially inside the Schedule Matrix tab. We steered Claude to craft an eye-comfortable, festive aesthetic with tactile micro-interactions.
Exact Steering Prompt:
"Eliminate lifeless pitch-black voids across the entire app (including behind the Schedule Matrix). Design an atmospheric, jewel-toned 'Royal Twilight Utsav' palette (#140D22 twilight plum-indigo with warm Marigold #FFB703, Rose-Magenta #F72585, and Peacock Teal #00BBF9 accents). Upgrade flat icons into colorful duotone icon medallions, and add cursor-tracking radial 'diya edge-glow' illumination (onMouseMove) across stage cards, KPI cards, and Schedule Matrix cells."
