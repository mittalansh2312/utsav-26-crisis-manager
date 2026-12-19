UTSAV ’26 — Live Festival Schedule & Crisis Engine

A deterministic constraint-optimization engine and interactive festival operations command center built for Problem 3: The Crisis Manager.
• Live App: https://utsav-26-crisis-manager.vercel.app
• Prompting Log: See PROMPTS.md

Key Capabilities

• Zero-Drift Deterministic Solver (src/lib/solver.ts): Enforces hard room capacities, single-event-per-room-slot limits, volunteer shift caps (50 volunteers across 5 slots), and strict INR budget ceilings across sequential disruptions.
• Locked Completed Events: Past/completed sessions remain frozen in their original rooms and slots while upcoming events dynamically re-optimize.
• Multi-Event Smart Room Swaps: Automatically relocates smaller upcoming events from large rooms into smaller open venues to rescue displaced high-priority events.
• Interactive Campus Stage Map & Schedule Matrix: Visualizes live occupancy rings, barricaded stages, animated Smart-Swap relocation arcs, clickable Backstage Stage Passes, and an explainable Decision Trace sidebar.
• Judge JSON Runner & REST API (POST /api/schedule): Test custom JSON payloads directly in the UI or via HTTP POST.

Local Setup

bash
npm install
npm run dev
Use code with caution.

API Usage (POST /api/schedule)

Send a JSON payload containing the festival state (events, venues, budget, total_volunteers) and sequential updates (speaker cancellations, venue closures, budget cuts) to /api/schedule to receive the verified revised schedule, financial totals, volunteer breakdown, and explainable change_log.