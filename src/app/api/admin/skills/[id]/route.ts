import type { NextRequest } from "next/server";
import { handleAdminDeleteSkill, handleAdminUpdateSkill } from "@/server/content/api-handlers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return handleAdminUpdateSkill(request, id);
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return handleAdminDeleteSkill(request, id);
}
