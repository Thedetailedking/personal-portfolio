import type { NextRequest } from "next/server";
import { handleLogoutRequest } from "@/server/auth/http-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleLogoutRequest(request);
}
