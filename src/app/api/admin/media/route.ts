import type { NextRequest } from "next/server";
import { handleAdminUploadMedia } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminUploadMedia(request);
}
