import { NextResponse } from "next/server";
import { getProjects } from "@/lib/projects";

export async function GET() {
  try {
    return NextResponse.json({ projects: await getProjects() });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Projects are unavailable right now." },
      { status: 503 },
    );
  }
}
