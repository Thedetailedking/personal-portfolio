import type { NextRequest } from "next/server";
import { handleAdminListOverview } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminListOverview(request);
}
