import supabase from "@/lib/supabase-client";
import type { Project } from "@/components/portfolio/types";

export async function getProjects(): Promise<Project[]> {
  const { data, error } = await supabase
    .from("Projects")
    .select("id, name, date, description, image, link, skills, category, emblem")
    .order("id", { ascending: true });

  if (error) {
    // Thrown, so that a failed refresh keeps the last good page in the cache.
    throw new Error(`[getProjects] Supabase error: ${error.message}`);
  }

  return data ?? [];
}
