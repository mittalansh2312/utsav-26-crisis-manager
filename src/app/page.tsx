import { getBaselineSolverInput } from "@/lib/festivalData";
import { solveFestivalSchedule } from "@/lib/solver";
import { WarRoomClient } from "@/components/WarRoomClient";

export default function HomePage() {
  // Solve synchronously on the server so the first paint has zero blank screens or loading delay.
  const initialOutput = solveFestivalSchedule(getBaselineSolverInput());

  return <WarRoomClient initialOutput={initialOutput} />;
}