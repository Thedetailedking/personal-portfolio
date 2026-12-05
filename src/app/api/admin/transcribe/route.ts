import type { NextRequest } from "next/server";
import { handleAdminTranscribeAudio } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminTranscribeAudio(request);
}
