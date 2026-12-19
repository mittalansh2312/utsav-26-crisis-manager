# Prompting & AI Engineering Log — UTSAV ’26

This log documents our deliberate, iterative AI steering process across **Google Antigravity** and **Claude** to build **UTSAV ’26 — Live Festival Schedule & Crisis Engine** (Problem 3: The Crisis Manager).

---

## Round 1: Rejecting Naive LLM Math & Establishing Original Branding
**Goal:** Prevent hallucinated room capacities or budget drift by forcing a deterministic optimization engine, while giving the festival an authentic, original Indian college fest identity (*UTSAV ’26*).

**Steering Prompt:**
> *"Build a full-stack Next.js + TypeScript web application called 'UTSAV ’26 — Live Festival Schedule & Crisis Engine'. Do NOT use an LLM for scheduling math. Build a deterministic constraint-optimization solver (`src/lib/solver.ts`) enforcing hard capacity, room non-overlap, volunteer shift, and INR 5,00,000 budget constraints across 30 events and 10 venues. Expose `POST /api/schedule` and pre-load the baseline schedule synchronously so there are zero blank screens."*

**Outcome:** Generated the core Next.js App Router scaffold, baseline dataset, and `/api/schedule` API route.

---

## Round 2: Multi-Event Smart Room Swaps & Zero-Drift Financial Audit
**Goal:** Catch and solve the greedy-allocation trap where a 200-attendee workshop gets cancelled even though an 80-attendee event occupying a 220-seat room could be shifted into an open 120-seat room.

**Steering Prompt:**
> *"Upgrade `src/lib/solver.ts` to handle sequential disruptions: (1) Lock all `completed` events so they never move or cancel; (2) Implement `trySmartSwapInSlot` so smaller upcoming events in large venues shift into smaller open rooms to rescue high-priority large events; (3) Prune lowest-priority, highest-cost upcoming events when sponsor withdrawals cut the budget; (4) Compute `total_spend`, `remaining_funds`, and `unassigned_volunteers` directly from the final schedule array so totals can never drift."*

**Verification:** Automated API probes confirmed `EVT-15` and `EVT-14` were rescued via Smart Swaps during dual venue closures, and a 30% budget cut (₹5.0L → ₹3.5L) held spend at ₹3,44,000 with 0 constraint violations.

---

## Round 3: Architectural 2D Campus Stage Map & Backstage Inspector
**Goal:** Replace generic admin tables with an interactive spatial campus blueprint where judges can visually trace relocations across stages and time slots.

**Steering Prompt:**
> *"Redesign the primary landing view into an interactive 2D SVG/CSS 'UTSAV ’26 Campus Grounds' map showing all 10 venues connected by campus pathways, stage spotlight cones, live circular occupancy gauges, animated curved relocation arcs with 'SMART SWAP' badges, and clickable 'Backstage Stage Pass' drawers."*

---

## Round 4: Multi-Tool Transition (Antigravity → Claude) & Tactile "Royal Twilight" Craft
**Goal:** After hitting model rate limits on Antigravity, we exported our codebase snapshot to Claude to fix a z-index stacking issue on the `+ Custom Crisis` popover and replace generic neon-on-black styling with an eye-comfortable, jewel-toned "Royal Twilight" palette.

**Steering Prompt:**
> *"Render `+ Custom Crisis` via `ReactDOM.createPortal(..., document.body)` at `z-[9999]` so it never hides behind the right sidebar. Replace harsh neon colors with a warm jewel-toned Royal Twilight palette, duotone icon medallions, and cursor-tracking radial 'diya edge-glow' illumination across cards and the Schedule Matrix."*

**Outcome:** Resolved all overlay stacking issues, eliminated console warnings, and verified `npm run build` with 0 errors.
