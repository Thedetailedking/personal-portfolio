import { describe, expect, it, vi } from "vitest";
import {
  formatNewsletterBroadcastEmail,
  formatNewsletterWelcomeEmail,
  sendNewsletterBroadcast,
  sendNewsletterWelcomeEmail,
} from "../email";
import { getSiteUrl } from "../env";
import {
  newsletterBroadcastSchema,
  newsletterSubscribeSchema,
  newsletterUnsubscribeSchema,
  sanitizeSearchQuery,
} from "../schemas/phase4";

describe("Phase 4 env, search sanitization, newsletter schemas & email templates", () => {
  it("resolves canonical site URL cleanly from NEXT_PUBLIC_SITE_URL, VERCEL_URL, or fallback", () => {
    expect(getSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://augustine.dev/" })).toBe(
      "https://augustine.dev",
    );
    expect(getSiteUrl({ VERCEL_URL: "my-preview.vercel.app" })).toBe(
      "https://my-preview.vercel.app",
    );
    expect(getSiteUrl({})).toBe("https://augustine-ezekiel.vercel.app");
  });

  it("sanitizes special/control characters from search queries without dropping search words", () => {
    expect(sanitizeSearchQuery("  RAG.*+?^${}()|[]\\  evals \n\t ")).toBe("RAG evals");
    expect(sanitizeSearchQuery("<script>alert(1)</script>")).toBe("script alert 1 /script");
  });

  it("validates newsletter subscribe, unsubscribe token, and broadcast schemas", () => {
    expect(newsletterSubscribeSchema.safeParse({ email: "  User@Example.COM " }).success).toBe(true);
    expect(newsletterSubscribeSchema.safeParse({ email: "bad\r\n@example.com" }).success).toBe(false);
    expect(newsletterUnsubscribeSchema.safeParse({ token: "short" }).success).toBe(false);
    expect(newsletterUnsubscribeSchema.safeParse({ token: "valid_token_12345" }).success).toBe(true);
    expect(
      newsletterBroadcastSchema.safeParse({
        subject: "Monthly AI Engineering Digest",
        body: "Here are the latest evaluation lessons and case studies from this month.",
      }).success,
    ).toBe(true);
  });

  it("escapes HTML and sends welcome & broadcast emails cleanly via Resend adapter", async () => {
    const welcome = formatNewsletterWelcomeEmail("https://example.com/newsletter/unsubscribe?token=abc");
    expect(welcome.html).toContain("https://example.com/newsletter/unsubscribe?token=abc");

    const broadcast = formatNewsletterBroadcastEmail(
      {
        subject: "Update\r\nBcc: bad@evil.test",
        previewText: "Preview <script>x</script>",
        body: "First paragraph with <b>tags</b>.\n\nSecond paragraph.",
      },
      "https://example.com/newsletter/unsubscribe?token=abc",
    );
    expect(broadcast.subject).not.toContain("\r");
    expect(broadcast.html).toContain("&lt;b&gt;tags&lt;/b&gt;");
    expect(broadcast.html).not.toContain("<script>");

    const sentPayloads: unknown[] = [];
    const sendSpy = vi.fn(async (payload: unknown) => {
      sentPayloads.push(payload);
      return { data: { id: "msg_1" }, error: null };
    });

    const welcomeRes = await sendNewsletterWelcomeEmail(
      "reader@example.com",
      "https://example.com/newsletter/unsubscribe?token=abc",
      {
        getEnv: () => ({
          apiKey: "re_test",
          fromEmail: "Augustine <onboarding@resend.dev>",
          adminEmail: "admin@example.com",
        }),
        createClient: () => ({ emails: { send: sendSpy } }),
      },
    );
    expect(welcomeRes.sent).toBe(true);

    const broadcastRes = await sendNewsletterBroadcast(
      [
        { email: "a@example.com", unsubscribeUrl: "https://example.com/u/1" },
        { email: "b@example.com", unsubscribeUrl: "https://example.com/u/2" },
      ],
      {
        subject: "New Case Study Published",
        body: "Read the new case study on automated triage pipelines now.",
      },
      {
        getEnv: () => ({
          apiKey: "re_test",
          fromEmail: "Augustine <onboarding@resend.dev>",
          adminEmail: "admin@example.com",
        }),
        createClient: () => ({ emails: { send: sendSpy } }),
      },
    );
    expect(broadcastRes).toEqual({ totalRecipients: 2, sentCount: 2, failedCount: 0 });
    expect(sentPayloads).toHaveLength(3);

    const unconfiguredBroadcast = await sendNewsletterBroadcast(
      [{ email: "a@example.com", unsubscribeUrl: "https://example.com/u/1" }],
      {
        subject: "New Case Study Published",
        body: "Read the new case study on automated triage pipelines now.",
      },
      { getEnv: () => null },
    );
    expect(unconfiguredBroadcast).toEqual({
      totalRecipients: 1,
      sentCount: 0,
      failedCount: 0,
      skippedReason: "RESEND_NOT_CONFIGURED",
    });
  });
});
