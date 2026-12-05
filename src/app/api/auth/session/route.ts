import type { NextRequest } from "next/server";
import { handleSessionRequest } from "@/server/auth/http-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleSessionRequest(request);
}
