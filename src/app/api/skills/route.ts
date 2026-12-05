import type { NextRequest } from "next/server";
import { handleCreateSkill, handleListSkills } from "@/server/content/api-handlers";

export async function GET(): Promise<Response> {
  return handleListSkills();
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleCreateSkill(request);
}
