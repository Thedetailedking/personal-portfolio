import type { NextRequest } from "next/server";
import { handleAdminListNewsletter } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminListNewsletter(request);
}
