import type { Project } from "@/components/portfolio/types";
import { sampleDays } from "@/lib/ascii";
import { getContributionDays } from "@/lib/contributions";
import { getMarks, type Mark } from "@/lib/marks";
import { getProjects } from "@/lib/projects";

export type Room = {
  projects: Project[];
  candles: { days: boolean[]; live: boolean };
  marks: Mark[];
};

async function getCandles(): Promise<Room["candles"]> {
  try {
    return { days: await getContributionDays(), live: true };
  } catch (error) {
    // A failed refresh keeps the last good page. Without a token, or while
    // building, there is no such page to keep.
    if (
      process.env.GITHUB_TOKEN &&
      process.env.NODE_ENV === "production" &&
      process.env.NEXT_PHASE !== "phase-production-build"
    ) {
      throw error;
    }
    return { days: sampleDays(), live: false };
  }
}

/** Everything written on the walls. All three pages are the same room. */
export async function getRoom(): Promise<Room> {
  const [projects, candles, marks] = await Promise.all([
    getProjects(),
    getCandles(),
    getMarks(),
  ]);
  return { projects, candles, marks };
}
