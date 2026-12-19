# UTSAV ’26 — Live Festival Schedule & Crisis Engine

A deterministic constraint-optimization engine and interactive festival operations dashboard built for **Problem 3: The Crisis Manager**.

## Key Features
- **Zero-Drift Deterministic Solver (`src/lib/solver.ts`):** Enforces hard room capacities, single-event-per-room-slot limits, volunteer shift caps, and strict INR budget ceilings across sequential disruptions.
- **Locked Completed Events:** Past/completed sessions remain frozen while upcoming events dynamically re-optimize.
- **Multi-Event Smart Room Swaps:** Automatically relocates smaller events into smaller open venues to rescue displaced high-priority large events.
- **Interactive Campus Stage Map & Schedule Matrix:** Visualizes live occupancy rings, barricaded stages, animated Smart-Swap relocation arcs, and a transparent Decision Trace log.
- **Judge JSON Runner & REST API (`POST /api/schedule`):** Test custom JSON payloads directly in the UI or via HTTP POST.

## Local Setup
```bash
npm install
npm run dev
```
