import { NextRequest, NextResponse } from "next/server";
import { HttpError, toErrorResponse } from "@/lib/http-error";
import { requireAdminSession } from "@/server/auth/auth-service";
import { ADMIN_SESSION_COOKIE, extractClientIp } from "@/server/auth/cookies";
import {
  approveCvUploadAsAdmin,
  createInsightAsAdmin,
  createProjectAsAdmin,
  createResourceAsAdmin,
  createSkillAsAdmin,
  createTestimonialAsAdmin,
  deleteEnquiryAsAdmin,
  deleteInsightAsAdmin,
  deleteNewsletterSubscriberAsAdmin,
  deleteProjectAsAdmin,
  deleteResourceAsAdmin,
  deleteSkillAsAdmin,
  deleteTestimonialAsAdmin,
  getSiteProfileAsAdmin,
  listCvUploadsAsAdmin,
  listEnquiriesAsAdmin,
  listInsightsAsAdmin,
  listNewsletterSubscribersAsAdmin,
  listProjectsAsAdmin,
  listPublicInsights,
  listPublicProjects,
  listPublicResources,
  listPublicSkills,
  listPublicTestimonials,
  listResourcesAsAdmin,
  listSkillsAsAdmin,
  listTestimonialsAsAdmin,
  rejectCvUploadAsAdmin,
  searchPublicContent,
  sendNewsletterBroadcastAsAdmin,
  submitPublicEnquiry,
  subscribeNewsletter,
  unsubscribeNewsletter,
  updateEnquiryStatusAsAdmin,
  updateInsightAsAdmin,
  updateProjectAsAdmin,
  updateResourceAsAdmin,
  updateSiteProfileAsAdmin,
  updateSkillAsAdmin,
  updateTestimonialAsAdmin,
  uploadCvAsAdmin,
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

async function requireAdminToken(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<string | undefined> {
  const token = getAdminCookie(request);
  // Enforce authentication before parsing JSON or buffering multipart uploads.
  await requireAdminSession(token, deps);
  return token;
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
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createProjectAsAdmin(token, body, deps);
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
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createInsightAsAdmin(token, body, deps);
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
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createResourceAsAdmin(token, body, deps);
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
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createSkillAsAdmin(token, body, deps);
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
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createTestimonialAsAdmin(token, body, deps);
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

// --- Admin-only Collection & Mutation Handlers ---

export async function handleAdminListOverview(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = getAdminCookie(request);
    const [projects, insights, resources, skills, testimonials, enquiries, cvUploads, profile] =
      await Promise.all([
        listProjectsAsAdmin(token, deps),
        listInsightsAsAdmin(token, deps),
        listResourcesAsAdmin(token, deps),
        listSkillsAsAdmin(token, deps),
        listTestimonialsAsAdmin(token, deps),
        listEnquiriesAsAdmin(token, deps),
        listCvUploadsAsAdmin(token, deps),
        getSiteProfileAsAdmin(token, deps),
      ]);
    return NextResponse.json(
      {
        projects,
        insights,
        resources,
        skills,
        testimonials,
        enquiries,
        cvUploads,
        profile,
      },
      { status: 200 },
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateProject(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateProjectAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteProject(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await deleteProjectAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateInsight(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateInsightAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteInsight(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await deleteInsightAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateResource(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateResourceAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteResource(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await deleteResourceAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateSkill(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateSkillAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteSkill(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await deleteSkillAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateTestimonial(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateTestimonialAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteTestimonial(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await deleteTestimonialAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateEnquiry(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateEnquiryStatusAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteEnquiry(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await deleteEnquiryAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminGetSiteProfile(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const profile = await getSiteProfileAsAdmin(getAdminCookie(request), deps);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateSiteProfile(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const profile = await updateSiteProfileAsAdmin(token, body, deps);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminListCvUploads(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const items = await listCvUploadsAsAdmin(getAdminCookie(request), deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUploadCv(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new HttpError(400, "INVALID_FORM_DATA", "Expected multipart/form-data upload");
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new HttpError(400, "MISSING_CV_FILE", "Attach a CV file under the 'file' field");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const item = await uploadCvAsAdmin(
      token,
      {
        fileName: file.name,
        mimeType: file.type,
        bytes,
      },
      deps,
    );
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminApproveCv(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const result = await approveCvUploadAsAdmin(token, id, body, deps);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteCv(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    await rejectCvUploadAsAdmin(getAdminCookie(request), id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

// --- Phase 4: Search & Newsletter Handlers ---

export async function handleSearchPublic(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const query = request.nextUrl.searchParams.get("q") ?? "";
    const clientIp = extractClientIp(request.headers);
    const result = await searchPublicContent(query, clientIp, deps);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleNewsletterSubscribe(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const clientIp = extractClientIp(request.headers);
    const result = await subscribeNewsletter(body, clientIp, deps);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleNewsletterUnsubscribe(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const body = await parseJsonBody(request);
    const result = await unsubscribeNewsletter(body, deps);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminListNewsletter(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const items = await listNewsletterSubscribersAsAdmin(token, deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteNewsletterSubscriber(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    await deleteNewsletterSubscriberAsAdmin(token, id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminSendNewsletter(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const result = await sendNewsletterBroadcastAsAdmin(token, body, deps);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
