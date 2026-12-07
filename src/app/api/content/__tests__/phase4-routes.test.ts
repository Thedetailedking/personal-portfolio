import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { ADMIN_SESSION_COOKIE } from "@/server/auth/cookies";
import {
  handleAdminDeleteNewsletterSubscriber,
  handleAdminListNewsletter,
  handleAdminSendNewsletter,
  handleNewsletterSubscribe,
  handleNewsletterUnsubscribe,
  handleSearchPublic,
} from "@/server/content/api-handlers";
import { InMemoryContentRepository } from "@/server/content/content-repository";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import nextConfig from "../../../../../next.config";
import { GET as searchGet } from "@/app/api/search/route";
import { POST as subscribePost } from "@/app/api/newsletter/subscribe/route";
import { POST as unsubscribePost } from "@/app/api/newsletter/unsubscribe/route";
import { GET as adminNewsletterGet } from "@/app/api/admin/newsletter/route";
import { DELETE as adminNewsletterDelete } from "@/app/api/admin/newsletter/[id]/route";
import { POST as adminNewsletterSendPost } from "@/app/api/admin/newsletter/send/route";
import robots from "@/app/robots";
import sitemap, { buildSitemapEntries } from "@/app/sitemap";
import { SEED_INSIGHTS, SEED_PROJECTS } from "@/server/content/seed-data";

function createAdminAuthStub(): AuthProvider {
  return {
    async signInWithPassword() {
      return null;
    },
    async getSessionUser(token: string) {
      return token === "valid-admin-token"
        ? { id: "admin-1", email: "augustine@example.com" }
        : null;
    },
    async signOut() {},
  };
}

describe("Phase 4 search, newsletter, sitemap & robots routes", () => {
  it("enforces strict 401 on unauthenticated /api/admin/newsletter/** routes", async () => {
    const context = { params: Promise.resolve({ id: "sub-1" }) };
    const responses = await Promise.all([
      adminNewsletterGet(new NextRequest("http://localhost:3000/api/admin/newsletter")),
      adminNewsletterDelete(
        new NextRequest("http://localhost:3000/api/admin/newsletter/sub-1", { method: "DELETE" }),
        context,
      ),
      adminNewsletterSendPost(
        new NextRequest("http://localhost:3000/api/admin/newsletter/send", { method: "POST" }),
      ),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }

    const searchRes = await searchGet(new NextRequest("http://localhost:3000/api/search?q=a"));
    expect(searchRes.status).toBe(200);

    const subBadRes = await subscribePost(
      new NextRequest("http://localhost:3000/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "not-an-email" }),
      }),
    );
    expect(subBadRes.status).toBe(400);

    const unsubBadRes = await unsubscribePost(
      new NextRequest("http://localhost:3000/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "short" }),
      }),
    );
    expect(unsubBadRes.status).toBe(400);
  });

  it("handles public search, subscribe, unsubscribe, and admin newsletter flows", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const deps = {
      repository,
      authProvider,
      sendWelcomeEmail: async () => ({ sent: true, id: "welcome" }),
      sendBroadcastEmail: async (recipients: Array<{ email: string; unsubscribeUrl: string }>) => ({
        totalRecipients: recipients.length,
        sentCount: recipients.length,
        failedCount: 0,
      }),
    };

    const searchRes = await handleSearchPublic(
      new NextRequest("http://localhost:3000/api/search?q=eval"),
      deps,
    );
    expect(searchRes.status).toBe(200);
    const searchData = (await searchRes.json()) as { results: Array<{ href: string }> };
    expect(searchData.results.length).toBeGreaterThan(0);

    const subRes = await handleNewsletterSubscribe(
      new NextRequest("http://localhost:3000/api/newsletter/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "subscriber@example.com" }),
      }),
      deps,
    );
    expect(subRes.status).toBe(201);

    const adminListRes = await handleAdminListNewsletter(
      new NextRequest("http://localhost:3000/api/admin/newsletter", {
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token` },
      }),
      deps,
    );
    expect(adminListRes.status).toBe(200);
    const { items } = (await adminListRes.json()) as { items: Array<{ id: string }> };
    expect(items).toHaveLength(1);

    const sendRes = await handleAdminSendNewsletter(
      new NextRequest("http://localhost:3000/api/admin/newsletter/send", {
        method: "POST",
        headers: {
          cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          subject: "Weekly AI Note",
          body: "Here is a practical walkthrough on building reliable LLM evaluation suites.",
        }),
      }),
      deps,
    );
    expect(sendRes.status).toBe(200);
    expect((await sendRes.json()) as { sentCount: number }).toMatchObject({ sentCount: 1 });

    const stored = await repository.getNewsletterSubscriberByEmail("subscriber@example.com");
    const unsubRes = await handleNewsletterUnsubscribe(
      new NextRequest("http://localhost:3000/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: stored!.unsubscribeToken }),
      }),
      deps,
    );
    expect(unsubRes.status).toBe(200);

    const delRes = await handleAdminDeleteNewsletterSubscriber(
      new NextRequest(`http://localhost:3000/api/admin/newsletter/${items[0]!.id}`, {
        method: "DELETE",
        headers: { cookie: `${ADMIN_SESSION_COOKIE}=valid-admin-token` },
      }),
      items[0]!.id,
      deps,
    );
    expect(delRes.status).toBe(200);
  });

  it("builds sitemap.xml excluding drafts/admin routes and generates robots.txt", async () => {
    const entries = buildSitemapEntries(
      "https://augustine.dev",
      SEED_PROJECTS,
      SEED_INSIGHTS,
    );
    const urls = entries.map((item) => item.url);
    expect(urls).toContain("https://augustine.dev/");
    expect(urls).toContain("https://augustine.dev/work/ai-operations-triage-engine");
    expect(urls.some((u) => u.includes("internal-draft-experiment"))).toBe(false);
    expect(urls.some((u) => u.includes("/dashboard"))).toBe(false);
    expect(urls.some((u) => u.includes("/admin"))).toBe(false);

    const liveEntries = await sitemap();
    expect(liveEntries.length).toBeGreaterThanOrEqual(8);

    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toContain("/sitemap.xml");
  });

  it("rate-limits /api/newsletter/unsubscribe floods and configures HTTP security headers", async () => {
    const repository = new InMemoryContentRepository();
    const unsubscribeRateLimiter = new LoginRateLimiter({ maxFailures: 2, lockoutMs: 60_000 });
    const req = () =>
      new NextRequest("http://localhost:3000/api/newsletter/unsubscribe", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.77" },
        body: JSON.stringify({ token: "missing_token_12345" }),
      });

    expect((await handleNewsletterUnsubscribe(req(), { repository, unsubscribeRateLimiter })).status).toBe(404);
    expect((await handleNewsletterUnsubscribe(req(), { repository, unsubscribeRateLimiter })).status).toBe(404);
    const throttled = await handleNewsletterUnsubscribe(req(), { repository, unsubscribeRateLimiter });
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("Retry-After")).toBe("60");

    const headerRules = await nextConfig.headers?.();
    const allHeaders = headerRules?.flatMap((rule) => rule.headers) ?? [];
    expect(allHeaders).toEqual(
      expect.arrayContaining([
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
      ]),
    );
  });
});
