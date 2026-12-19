import { NextRequest, NextResponse } from "next/server";
import { getBaselineSolverInput } from "@/lib/festivalData";
import { solveFestivalSchedule } from "@/lib/solver";
import { SolverInput } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const baseline = getBaselineSolverInput();

    const input: SolverInput = {
      budget: typeof body.budget === "number" ? body.budget : baseline.budget,
      total_volunteers:
        typeof body.total_volunteers === "number"
          ? body.total_volunteers
          : baseline.total_volunteers,
      slots: Array.isArray(body.slots) ? body.slots : baseline.slots,
      venues: Array.isArray(body.venues) ? body.venues : baseline.venues,
      events: Array.isArray(body.events) ? body.events : baseline.events,
      disruptions: {
        ...baseline.disruptions,
        ...(body.disruptions ?? {}),
      },
      previous_schedule: Array.isArray(body.previous_schedule)
        ? body.previous_schedule
        : undefined,
    };

    const result = solveFestivalSchedule(input);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid JSON payload";
    return NextResponse.json(
      { error: "Failed to solve festival schedule", details: message },
      { status: 400 }
    );
  }
}

export async function GET() {
  const result = solveFestivalSchedule(getBaselineSolverInput());
  return NextResponse.json(result, { status: 200 });
}
