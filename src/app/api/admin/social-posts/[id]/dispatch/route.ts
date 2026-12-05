import type { NextRequest } from "next/server";
import { handleAdminDispatchSocialPost } from "@/server/content/api-handlers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return handleAdminDispatchSocialPost(request, id);
}
