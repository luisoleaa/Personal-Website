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

/* Each source fails on its own, so that one being down never stops the others
   from refreshing. These are the last good answers. */
let lastDays: boolean[] | undefined;
let lastMarks: Mark[] = [];

async function getCandles(): Promise<Room["candles"]> {
  try {
    lastDays = await getContributionDays();
  } catch (error) {
    if (process.env.GITHUB_TOKEN) console.error("[getRoom] candles:", error);
  }
  return lastDays
    ? { days: lastDays, live: true }
    : { days: sampleDays(), live: false };
}

async function getWallMarks(): Promise<Mark[]> {
  try {
    lastMarks = await getMarks();
  } catch (error) {
    console.error("[getRoom] marks:", error);
  }
  return lastMarks;
}

/* Without projects there is no page worth caching, so a failed refresh throws
   and the last good page stays up. A build has no such page and goes ahead; the
   first refresh fills the seats. */
async function getSeated(): Promise<Project[]> {
  try {
    return await getProjects();
  } catch (error) {
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.error("[getRoom] projects:", error);
    return [];
  }
}

/** Everything written on the walls. All three pages are the same room. */
export async function getRoom(): Promise<Room> {
  const [projects, candles, marks] = await Promise.all([
    getSeated(),
    getCandles(),
    getWallMarks(),
  ]);
  return { projects, candles, marks };
}
