import type { NextRequest } from "next/server";
import { handleCreateResource, handleListResources } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleListResources(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleCreateResource(request);
}
