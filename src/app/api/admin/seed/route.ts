import type { NextRequest } from "next/server";
import { handleAdminSeedStarter } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminSeedStarter(request);
}
