import type { NextRequest } from "next/server";
import {
  handleAdminGetSiteProfile,
  handleAdminUpdateSiteProfile,
} from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminGetSiteProfile(request);
}

export async function PUT(request: NextRequest): Promise<Response> {
  return handleAdminUpdateSiteProfile(request);
}
