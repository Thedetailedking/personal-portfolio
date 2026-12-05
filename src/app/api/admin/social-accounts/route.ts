import type { NextRequest } from "next/server";
import {
  handleAdminListSocialAccounts,
  handleAdminUpsertSocialAccount,
} from "@/server/content/api-handlers";

export async function GET(request: NextRequest): Promise<Response> {
  return handleAdminListSocialAccounts(request);
}

export async function PUT(request: NextRequest): Promise<Response> {
  return handleAdminUpsertSocialAccount(request);
}
