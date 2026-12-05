import type { NextRequest } from "next/server";
import { handleTrackAnalyticsEvent } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleTrackAnalyticsEvent(request);
}
