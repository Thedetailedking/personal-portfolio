import type { NextRequest } from "next/server";
import {
  handleAdminCreateSocialPost,
  handleAdminListSocialPosts,
} from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminListSocialPosts(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminCreateSocialPost(request);
}
