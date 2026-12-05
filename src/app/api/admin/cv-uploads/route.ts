import type { NextRequest } from "next/server";
import { handleAdminListCvUploads, handleAdminUploadCv } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminListCvUploads(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleAdminUploadCv(request);
}
