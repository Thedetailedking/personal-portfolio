import type { NextRequest } from "next/server";
import { handleAdminGetAnalytics } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminGetAnalytics(request);
}
