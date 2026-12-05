import type { NextRequest } from "next/server";
import { handleNewsletterUnsubscribe } from "@/server/content/api-handlers";

export async function POST(request: NextRequest): Promise<Response> {
  return handleNewsletterUnsubscribe(request);
}
