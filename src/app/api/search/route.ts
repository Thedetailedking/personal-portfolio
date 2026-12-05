import type { NextRequest } from "next/server";
import { handleSearchPublic } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleSearchPublic(request);
}
