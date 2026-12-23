"use server";

import supabase from "@/lib/supabase-client";
import type { Mark } from "@/lib/marks";

export type LeaveMarkState =
  | { status: "idle" }
  | { status: "error"; message: string; typed: { name: string; message: string } }
  | { status: "success"; mark: Mark };

export async function leaveMark(
  _previous: LeaveMarkState,
  formData: FormData,
): Promise<LeaveMarkState> {
  const clean = (key: string) =>
    String(formData.get(key) ?? "")
      .replace(/\s+/g, " ")
      .trim();
  const name = clean("name");
  const message = clean("message");
  const mark = { id: -Date.now(), name, message };
  const refuse = (reason: string): LeaveMarkState => ({
    status: "error",
    message: reason,
    typed: { name, message },
  });

  // Hidden from people, so only a bot fills it in. Let it think it worked.
  if (clean("website")) return { status: "success", mark };

  if (!name || !message) {
    return refuse("Please fill in both fields.");
  }
  if (name.length > 24 || message.length > 80) {
    return refuse("That's too long to carve.");
  }
  if (/https?:|www\./i.test(name + message)) {
    return refuse("Links can't be carved here.");
  }

  const { error } = await supabase.from("marks").insert({ name, message });
  if (error) {
    // The database takes no more once 200 marks are waiting for approval.
    if (error.message.includes("marks_full")) {
      return refuse("The wall is full for now. Please try again another day.");
    }
    console.error("[leaveMark] Supabase error:", error);
    return refuse("Something went wrong. Please try again.");
  }
  return { status: "success", mark };
}
