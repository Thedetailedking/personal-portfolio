import type { NextRequest } from "next/server";
import { handleAdminGetSettings, handleAdminUpdateSettings } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminGetSettings(request);
}

export async function PUT(request: NextRequest): Promise<Response> {
  return handleAdminUpdateSettings(request);
}
