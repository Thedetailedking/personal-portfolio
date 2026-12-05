import type { NextRequest } from "next/server";
import { handleAdminDraftSocialPosts } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminDraftSocialPosts(request);
}
