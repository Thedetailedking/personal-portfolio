import type { NextRequest } from "next/server";
import { handleCreateProject, handleListProjects } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleListProjects(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleCreateProject(request);
}
