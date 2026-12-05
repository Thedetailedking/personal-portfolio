import type { NextRequest } from "next/server";
import { handleListEnquiries, handleSubmitEnquiry } from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleListEnquiries(request);
}

export async function POST(request: NextRequest): Promise<Response> {
  return handleSubmitEnquiry(request);
}
