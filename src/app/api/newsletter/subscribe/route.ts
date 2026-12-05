import type { NextRequest } from "next/server";
import { handleNewsletterSubscribe } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleNewsletterSubscribe(request);
}
