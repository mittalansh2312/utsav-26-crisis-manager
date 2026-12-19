Prompting & AI Engineering Log — UTSAV ’26

Project: UTSAV ’26 — Live Festival Schedule & Crisis Engine
Problem Statement: Problem 3 — The Crisis Manager
Tools Orchestrated: Google Antigravity (Gemini) + Claude
This log documents our deliberate, multi-round AI steering methodology—showing how we prevented LLM math hallucinations, solved multi-event room swap edge cases, eliminated overlay stacking bugs, and iterated toward an authentic, tactile Indian college festival experience.

Round 1: Architectural Guardrails & Original Brand Identity

Problem / Risk Identified:
Allowing an LLM to generate or recalculate festival schedules directly causes silent constraint violations (overbooking room capacities, double-booking slots, or drifting past the ₹5,00,000 budget). Additionally, generic hackathon templates often default to sterile corporate names.
Deliberate Steering Prompt:
"Build a full-stack Next.js (App Router) + TypeScript web application named 'UTSAV ’26 — Live Festival Schedule & Crisis Engine'. Do NOT use an LLM for scheduling math. Build a deterministic constraint-optimization solver (src/lib/solver.ts) enforcing hard room capacity limits, single-event-per-room-slot non-overlap, volunteer shift caps (50 total across 5 time slots), and a strict INR 5,00,000 budget ceiling across 30 events and 10 venues. Expose POST /api/schedule and pre-load the baseline schedule synchronously on the server so there are zero blank screens."
Engineering Outcome:
• Separated deterministic optimization (src/lib/solver.ts) completely from the presentation layer.
• Eliminated client-side loading spinners on first paint by solving the baseline schedule synchronously during SSR (src/app/page.tsx).

Round 2: Multi-Event Smart Room Swaps, Locked History & Zero-Drift Totals

Problem / Risk Identified:
A naive greedy rescheduler cancels a displaced 200-attendee flagship workshop when its venue closes if all 220+ seat rooms are occupied—even when an 80-attendee event currently sitting in a 220-seat room could be shifted into an empty 120-seat room. Furthermore, incremental counter updates during sequential crises can cause budget or volunteer drift.
Deliberate Steering Prompt:
"Upgrade src/lib/solver.ts to handle sequential disruptions without violating any hard constraint:
1. Lock Completed Events: Any event marked completed (or in a prior time slot) stays permanently locked in its original venue and slot with its cost deducted.
2. Multi-Event Smart Room Swaps (trySmartSwapInSlot): Before cancelling a displaced large event, inspect smaller upcoming events occupying larger rooms in the same slot; if shifting the smaller event into an open smaller room frees up a valid venue for the larger event, execute a coordinated swap so both events survive.
3. Priority-Aware Budget Pruning: When sponsor withdrawals reduce the budget (₹5,00,000 → ₹3,50,000), relocate to cheaper venues first, then cancel lowest-priority, highest-cost upcoming events until total_spend <= revised_budget.
4. Zero-Drift Audit: Compute total_spend, remaining_funds, unassigned_volunteers, and constraint_audit directly by summing the final schedule array—never estimate or hardcode deltas.
5. Explainable Change Log: Cite exact room capacities, priority tiers, and rupee savings in every change_log entry."
Empirical Verification Results (POST /api/schedule):

Test Scenario	Active Events	Cancelled	Spend / Budget Cap (INR)	Hard Violations	Verified Solver Action
Baseline State
	30 / 30	0	₹4,60,000 / ₹5,00,000	0	All 30 events scheduled cleanly
Step 1: Keynote Speaker Cancels
	29 / 30	1	₹4,25,000 / ₹5,00,000	0	Cancelled disrupted session; freed ₹35k
Step 2: Close 2 Venues
	29 / 30	1	Within Cap	0	Smart Swap rescued EVT-15 & EVT-14
Step 3: Sponsor Pulls Out (-30%)
	18 / 30	12	₹3,44,000 / ₹3,50,000	0	Pruned low-priority events under ₹3.5L

Round 2: Multi-Event Smart Room Swaps, Locked History & Zero-Drift TotalsExport to Sheets

Round 3: Spatial 2D Campus Stage Map & Backstage Stage Pass

Problem / Risk Identified:
Displaying 30 events solely as a flat grid felt like an enterprise spreadsheet rather than a live college festival control room, making it hard for human operators to visually trace room swaps across campus.
Deliberate Steering Prompt:
"Redesign the primary landing view into an interactive 2D SVG/CSS 'UTSAV ’26 Campus Grounds' stage map showing all 10 venues connected by illuminated campus walkways, district zones, stage spotlight cones, and live circular occupancy rings. When a crisis moves or Smart-Swaps an event in the active time slot, draw an animated curved SVG trajectory arc from the old stage to the destination stage with a floating 'SMART SWAP' pill, and make every stage clickable to open a 'Backstage Stage Pass' inspection drawer."
Product Outcome:
• Delivered a dual-view command deck (Campus Stage Map + Schedule Matrix + Judge JSON Runner) synced to a real-time Decision Trace sidebar and keyboard shortcuts (1, 2, 3, R).

Round 4: Multi-Tool Transition (Antigravity → Claude), Z-Index Fix & Tactile Craft

Problem / Risk Identified:
1. Upon hitting model rate limits in Google Antigravity, we packaged our src/ codebase (utsav_code.txt) and transitioned seamlessly into Claude to finish UI polish.
2. During manual QA, clicking + Custom Crisis opened a dropdown that got trapped underneath the higher z-index right-hand Live Decision Trace sidebar.
3. Harsh neon cyan/magenta accents on pitch-black backgrounds felt fatiguing and generic.
Deliberate Steering Prompt:
"1. Fix the + Custom Crisis stacking bug by rendering it via ReactDOM.createPortal(..., document.body) at z- as a centered glassmorphic modal dialog so it never hides behind sidebars or the floating Director HUD.
2. Replace harsh neon colors with an eye-comfortable, jewel-toned 'Royal Twilight' palette, custom duotone icon medallions, expressive typography (Space Grotesk + JetBrains Mono), and cursor-tracking radial 'diya edge-glow' illumination across cards and the Schedule Matrix."
Final Build & Deployment Outcome:
• Fixed all overlay stacking and hydration issues (npm run build passed with 0 TypeScript/Next.js errors).
• Deployed live to production on Vercel with full API parity (POST /api/schedule).