import type { NextRequest } from "next/server";
import {
  handleAdminDeleteTestimonial,
  handleAdminUpdateTestimonial,
} from "@/server/content/api-handlers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return handleAdminUpdateTestimonial(request, id);
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<Response> {
  const { id } = await context.params;
  return handleAdminDeleteTestimonial(request, id);
}
