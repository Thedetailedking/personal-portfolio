import { describe, expect, it, vi } from "vitest";
import type { AuthProvider } from "@/lib/convex";
import { LoginRateLimiter } from "@/server/auth/rate-limiter";
import {
  ConvexContentRepository,
  InMemoryContentRepository,
} from "../content-repository";
import {
  deleteNewsletterSubscriberAsAdmin,
  listNewsletterSubscribersAsAdmin,
  searchPublicContent,
  sendNewsletterBroadcastAsAdmin,
  subscribeNewsletter,
  unsubscribeNewsletter,
} from "../content-service";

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

describe("Phase 4 search & newsletter domain services", () => {
  it("searches published projects, insights, and resources while excluding drafts and enforcing IP rate limits", async () => {
    const repository = new InMemoryContentRepository();
    const searchRateLimiter = new LoginRateLimiter({ maxFailures: 3, lockoutMs: 60_000 });

    const shortQuery = await searchPublicContent("a", "198.51.100.1", {
      repository,
      searchRateLimiter,
    });
    expect(shortQuery.results).toEqual([]);

    const evalSearch = await searchPublicContent("eval.*?", "198.51.100.1", {
      repository,
      searchRateLimiter,
    });
    expect(evalSearch.query).toBe("eval");
    expect(evalSearch.results.length).toBeGreaterThan(0);
    expect(evalSearch.results.some((r) => r.type === "insight")).toBe(true);

    // Draft projects must never surface in search results.
    const draftSearch = await searchPublicContent("internal-draft-experiment", "198.51.100.1", {
      repository,
      searchRateLimiter,
    });
    expect(draftSearch.results).toEqual([]);

    await expect(
      searchPublicContent("ai", "198.51.100.1", { repository, searchRateLimiter }),
    ).rejects.toMatchObject({ status: 429, code: "TOO_MANY_ATTEMPTS" });
  });

  it("handles idempotent newsletter subscriptions, reactivation, token unsubscribe, and admin broadcast", async () => {
    const repository = new InMemoryContentRepository();
    const authProvider = createAdminAuthStub();
    const newsletterRateLimiter = new LoginRateLimiter({ maxFailures: 10, lockoutMs: 60_000 });
    const welcomeSpy = vi.fn(async () => ({ sent: true, id: "welcome_1" }));

    const first = await subscribeNewsletter(
      { email: "Reader@Example.com" },
      "198.51.100.2",
      { repository, newsletterRateLimiter, sendWelcomeEmail: welcomeSpy },
    );
    expect(first).toEqual({ subscribed: true, status: "active" });
    expect(welcomeSpy).toHaveBeenCalledOnce();

    // Duplicate active subscription succeeds idempotently without duplicate welcome emails.
    const duplicate = await subscribeNewsletter(
      { email: "reader@example.com" },
      "198.51.100.2",
      { repository, newsletterRateLimiter, sendWelcomeEmail: welcomeSpy },
    );
    expect(duplicate).toEqual({ subscribed: true, status: "active" });
    expect(welcomeSpy).toHaveBeenCalledOnce();

    const adminList = await listNewsletterSubscribersAsAdmin("valid-admin-token", {
      repository,
      authProvider,
    });
    expect(adminList).toHaveLength(1);
    expect("unsubscribeToken" in (adminList[0] as unknown as Record<string, unknown>)).toBe(false);

    const broadcastSpy = vi.fn(async (recipients) => ({
      totalRecipients: recipients.length,
      sentCount: recipients.length,
      failedCount: 0,
    }));
    const broadcastResult = await sendNewsletterBroadcastAsAdmin(
      "valid-admin-token",
      {
        subject: "New AI Evaluation Article",
        body: "Read the latest practical walkthrough on building reliable AI eval pipelines.",
      },
      { repository, authProvider, sendBroadcastEmail: broadcastSpy },
    );
    expect(broadcastResult).toEqual({ totalRecipients: 1, sentCount: 1, failedCount: 0 });

    const stored = await repository.getNewsletterSubscriberByEmail("reader@example.com");
    expect(stored?.unsubscribeToken).toBeTruthy();

    await unsubscribeNewsletter({ token: stored!.unsubscribeToken }, { repository });
    const afterUnsub = await repository.getNewsletterSubscriberByEmail("reader@example.com");
    expect(afterUnsub?.status).toBe("unsubscribed");

    await expect(
      unsubscribeNewsletter({ token: "missing_token_12345" }, { repository }),
    ).rejects.toMatchObject({ status: 404 });

    // Re-subscribing an unsubscribed email reactivates cleanly.
    await subscribeNewsletter(
      { email: "reader@example.com" },
      "198.51.100.2",
      { repository, newsletterRateLimiter, sendWelcomeEmail: welcomeSpy },
    );
    expect(welcomeSpy).toHaveBeenCalledTimes(2);

    await deleteNewsletterSubscriberAsAdmin("valid-admin-token", adminList[0]!.id, {
      repository,
      authProvider,
    });
    expect(
      await listNewsletterSubscribersAsAdmin("valid-admin-token", { repository, authProvider }),
    ).toEqual([]);
  });

  it("wires ConvexContentRepository search & newsletter methods cleanly with serverSecret", async () => {
    const subscribers: Record<string, unknown>[] = [];
    const repo = new ConvexContentRepository({
      getServerSecret: () => "secret-xyz",
      createClient: () => ({
        async query(_ref, args) {
          if ("query" in args) {
            return {
              projects: [
                {
                  _id: "p_1",
                  externalId: "proj-1",
                  slug: "eval-engine",
                  title: "Eval Engine",
                  summary: "Reliable evals.",
                  category: "AI Engineering",
                  problem: "Problem statement.",
                  approach: "Approach statement.",
                  technologies: ["TypeScript"],
                  implementation: "Implementation.",
                  results: "Results.",
                  screenshots: [],
                  featured: true,
                  status: "published",
                },
              ],
              insights: [],
              resources: [],
            };
          }
          if ("email" in args) {
            return subscribers.find((s) => s.email === args.email) ?? null;
          }
          if ("token" in args) {
            return subscribers.find((s) => s.unsubscribeToken === args.token) ?? null;
          }
          return subscribers;
        },
        async mutation(_ref, args) {
          if ("unsubscribeToken" in args) {
            const { serverSecret: _, ...doc } = args;
            void _;
            const row = { _id: "sub_doc_1", _creationTime: 100, ...doc };
            subscribers.splice(0, subscribers.length, row);
            return row;
          }
          return { deleted: true };
        },
      }),
    });

    const searched = await repo.searchPublishedContent("eval", new Date().toISOString());
    expect(searched.projects[0]?.id).toBe("proj-1");

    const upserted = await repo.upsertNewsletterSubscriber({
      id: "sub-1",
      email: "a@example.com",
      status: "active",
      unsubscribeToken: "tok_123456789012",
      subscribedAt: "2026-12-05T10:00:00.000Z",
    });
    expect(upserted.email).toBe("a@example.com");
    expect((await repo.getNewsletterSubscriberByToken("tok_123456789012"))?.id).toBe("sub-1");
    expect(await repo.listNewsletterSubscribers()).toHaveLength(1);
    expect(await repo.deleteNewsletterSubscriber("sub-1")).toBe(true);
  });
});
