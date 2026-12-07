import { revalidatePath } from "next/cache";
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
  createSocialPostAsAdmin,
  createTestimonialAsAdmin,
  createVideoMetricAsAdmin,
  deleteEnquiryAsAdmin,
  deleteInsightAsAdmin,
  deleteNewsletterSubscriberAsAdmin,
  deleteProjectAsAdmin,
  deleteResourceAsAdmin,
  deleteSkillAsAdmin,
  deleteSocialAccountAsAdmin,
  deleteSocialPostAsAdmin,
  deleteTestimonialAsAdmin,
  deleteVideoMetricAsAdmin,
  dispatchSocialPostAsAdmin,
  draftSocialPostsAsAdmin,
  enforceAnalyticsRateLimit,
  getAnalyticsSummaryAsAdmin,
  getIntegrationSettingsAsAdmin,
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
  listSocialAccountsAsAdmin,
  listSocialPostsAsAdmin,
  listTestimonialsAsAdmin,
  listVideoMetricsAsAdmin,
  reextractCvUploadAsAdmin,
  rejectCvUploadAsAdmin,
  searchPublicContent,
  seedStarterContentAsAdmin,
  sendNewsletterBroadcastAsAdmin,
  submitPublicEnquiry,
  subscribeNewsletter,
  trackPublicAnalyticsEvent,
  transcribeAudioAsAdmin,
  unsubscribeNewsletter,
  updateEnquiryStatusAsAdmin,
  updateInsightAsAdmin,
  updateIntegrationSettingsAsAdmin,
  updateProjectAsAdmin,
  updateResourceAsAdmin,
  updateSiteProfileAsAdmin,
  updateSkillAsAdmin,
  updateSocialPostAsAdmin,
  updateTestimonialAsAdmin,
  updateVideoMetricAsAdmin,
  uploadCvAsAdmin,
  uploadPublicMediaAsAdmin,
  upsertSocialAccountAsAdmin,
  type ContentServiceDeps,
} from "./content-service";

function tryRevalidateSite(): void {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Ignore outside Next.js request lifecycle (e.g. Vitest unit runs).
  }
}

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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    const [
      projects,
      insights,
      resources,
      skills,
      testimonials,
      enquiries,
      cvUploads,
      profile,
      analytics,
      socialPosts,
      newsletterSubscribers,
      integrationStatus,
    ] = await Promise.all([
      listProjectsAsAdmin(token, deps),
      listInsightsAsAdmin(token, deps),
      listResourcesAsAdmin(token, deps),
      listSkillsAsAdmin(token, deps),
      listTestimonialsAsAdmin(token, deps),
      listEnquiriesAsAdmin(token, deps),
      listCvUploadsAsAdmin(token, deps),
      getSiteProfileAsAdmin(token, deps),
      getAnalyticsSummaryAsAdmin(token, deps),
      listSocialPostsAsAdmin(token, deps),
      listNewsletterSubscribersAsAdmin(token, deps),
      getIntegrationSettingsAsAdmin(token, deps),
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
        analytics,
        socialPosts,
        newsletterSubscribers,
        integrationStatus,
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    tryRevalidateSite();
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
    const clientIp = extractClientIp(request.headers);
    const body = await parseJsonBody(request);
    const result = await unsubscribeNewsletter(body, { ...deps, clientIp });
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

// --- Studio Rework: Media, Starter Seed, Settings, Re-extract, Socials & Analytics ---

export async function handleAdminUploadMedia(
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
      throw new HttpError(400, "MISSING_MEDIA_FILE", "Attach an image under the 'file' field");
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await uploadPublicMediaAsAdmin(
      token,
      { fileName: file.name, mimeType: file.type, bytes },
      deps,
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminSeedStarter(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const summary = await seedStarterContentAsAdmin(token, deps);
    tryRevalidateSite();
    return NextResponse.json({ summary }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminGetSettings(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const settings = await getIntegrationSettingsAsAdmin(token, deps);
    return NextResponse.json({ settings }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateSettings(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const settings = await updateIntegrationSettingsAsAdmin(token, body, deps);
    return NextResponse.json({ settings }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminReextractCv(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const item = await reextractCvUploadAsAdmin(token, id, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminListSocialAccounts(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const items = await listSocialAccountsAsAdmin(token, deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpsertSocialAccount(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await upsertSocialAccountAsAdmin(token, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteSocialAccount(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    await deleteSocialAccountAsAdmin(token, id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminListSocialPosts(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const items = await listSocialPostsAsAdmin(token, deps);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminCreateSocialPost(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createSocialPostAsAdmin(token, body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateSocialPost(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateSocialPostAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteSocialPost(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    await deleteSocialPostAsAdmin(token, id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDraftSocialPosts(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const result = await draftSocialPostsAsAdmin(token, body, deps);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDispatchSocialPost(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const item = await dispatchSocialPostAsAdmin(token, id, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleTrackAnalyticsEvent(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const clientIp = extractClientIp(request.headers);
    // Rate limit before checking session cookies so forged-cookie floods cannot hit Convex auth queries.
    enforceAnalyticsRateLimit(clientIp, deps);

    const adminToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    if (adminToken) {
      try {
        await requireAdminSession(adminToken, deps);
        return NextResponse.json({ tracked: false, ignored: "admin" }, { status: 200 });
      } catch {
        // Invalid or expired admin cookie still counts normally as public traffic.
      }
    }
    const body = await parseJsonBody(request);
    const result = await trackPublicAnalyticsEvent(body, clientIp, {
      ...deps,
      analyticsRateLimitChecked: true,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminGetAnalytics(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const [summary, videoMetrics] = await Promise.all([
      getAnalyticsSummaryAsAdmin(token, deps),
      listVideoMetricsAsAdmin(token, deps),
    ]);
    return NextResponse.json({ summary, videoMetrics }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminCreateVideoMetric(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await createVideoMetricAsAdmin(token, body, deps);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminUpdateVideoMetric(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    const body = await parseJsonBody(request);
    const item = await updateVideoMetricAsAdmin(token, id, body, deps);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminDeleteVideoMetric(
  request: NextRequest,
  id: string,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);
    await deleteVideoMetricAsAdmin(token, id, deps);
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function handleAdminTranscribeAudio(
  request: NextRequest,
  deps?: ContentServiceDeps,
): Promise<Response> {
  try {
    const token = await requireAdminToken(request, deps);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new HttpError(400, "INVALID_FORM_DATA", "Expected multipart/form-data audio upload");
    }

    const audio = formData.get("audio");
    if (!(audio instanceof File)) {
      throw new HttpError(400, "MISSING_AUDIO_FILE", "Attach an audio recording under 'audio'");
    }

    const rawLang = formData.get("language");
    const language = typeof rawLang === "string" && rawLang.trim() ? rawLang.trim() : "en";
    const bytes = new Uint8Array(await audio.arrayBuffer());

    const result = await transcribeAudioAsAdmin(
      token,
      {
        bytes,
        mimeType: audio.type || "audio/webm",
        language,
      },
      deps,
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
