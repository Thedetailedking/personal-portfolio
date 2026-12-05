import type { NextRequest } from "next/server";
import { handleAdminCreateVideoMetric } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminCreateVideoMetric(request);
}
