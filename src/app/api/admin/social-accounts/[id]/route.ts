import type { NextRequest } from "next/server";
import { handleAdminDeleteSocialAccount } from "@/server/content/api-handlers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return handleAdminDeleteSocialAccount(request, id);
}
