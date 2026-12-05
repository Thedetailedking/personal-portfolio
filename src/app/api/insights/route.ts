import type { NextRequest } from "next/server";
import { handleCreateInsight, handleListInsights } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleListInsights(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleCreateInsight(request);
}
