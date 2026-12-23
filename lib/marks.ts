import supabase from "@/lib/supabase-client";

export type Mark = { id: number; name: string; message: string };

/** Approved visitor marks, newest first. Throws, like getProjects. */
export async function getMarks(): Promise<Mark[]> {
  const { data, error } = await supabase
    .from("marks")
    .select("id, name, message")
    .eq("approved", true)
    .order("id", { ascending: false })
    .limit(400);

  if (error) {
    throw new Error(`[getMarks] Supabase error: ${error.message}`);
  }
  return data ?? [];
}
