import type { NextRequest } from "next/server";
import { handleAdminSendNewsletter } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminSendNewsletter(request);
}
