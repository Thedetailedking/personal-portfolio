import type { NextRequest } from "next/server";
import { handleLoginRequest } from "@/server/auth/http-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleLoginRequest(request);
}
