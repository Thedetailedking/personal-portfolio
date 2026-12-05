import type { NextRequest } from "next/server";
import { handleCreateTestimonial, handleListTestimonials } from "@/server/content/api-handlers";

export async function GET(): Promise<Response> {
  return handleListTestimonials();
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleCreateTestimonial(request);
}
