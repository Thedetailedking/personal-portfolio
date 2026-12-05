import { NextRequest, NextResponse } from "next/server";
import { HttpError, toErrorResponse } from "@/lib/http-error";
import { ADMIN_SESSION_COOKIE, extractClientIp } from "@/server/auth/cookies";
import {
  createInsightAsAdmin,
  createProjectAsAdmin,
  createResourceAsAdmin,
  createSkillAsAdmin,
  createTestimonialAsAdmin,
  listEnquiriesAsAdmin,
  listPublicInsights,
  listPublicProjects,
  listPublicResources,
  listPublicSkills,
  listPublicTestimonials,
  submitPublicEnquiry,
  type ContentServiceDeps,
} from "./content-service";

async function parseJsonBody(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, "INVALID_JSON", "Request body must be valid JSON");
  }
}

function getAdminCookie(request: NextRequest): string | undefined {
  return request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
}

export async function handleListProjects(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const category = request.nextUrl.searchParams.get("category") ?? undefined;
    const featuredOnly = request.nextUrl.searchParams.get("featured") === "true";
    const items = await listPublicProjects({ category, featuredOnly }, deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleCreateProject(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const item = await createProjectAsAdmin(getAdminCookie(request), body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleListInsights(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const rawType = request.nextUrl.searchParams.get("type");
    const type =
      rawType === "article" || rawType === "short_post" || rawType === "video" ? rawType : "all";
    const items = await listPublicInsights({ type }, deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleCreateInsight(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const item = await createInsightAsAdmin(getAdminCookie(request), body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleListResources(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const rawType = request.nextUrl.searchParams.get("type");
    const type =
      rawType === "video" || rawType === "repository" || rawType === "download" || rawType === "tool"
        ? rawType
        : "all";
    const items = await listPublicResources({ type }, deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleCreateResource(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const item = await createResourceAsAdmin(getAdminCookie(request), body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleListSkills(deps?: ContentServiceDeps): Promise<Response> {
  try {
    const items = await listPublicSkills(deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleCreateSkill(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const item = await createSkillAsAdmin(getAdminCookie(request), body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleListTestimonials(deps?: ContentServiceDeps): Promise<Response> {
  try {
    const items = await listPublicTestimonials(deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleCreateTestimonial(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const item = await createTestimonialAsAdmin(getAdminCookie(request), body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleListEnquiries(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const items = await listEnquiriesAsAdmin(getAdminCookie(request), deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleSubmitEnquiry(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const clientIp = extractClientIp(request.headers);
    const item = await submitPublicEnquiry(body, clientIp, deps);
    return NextResponse.json(
      {
        received: true,
        enquiryId: item.id,
      },
      { status: 201 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
