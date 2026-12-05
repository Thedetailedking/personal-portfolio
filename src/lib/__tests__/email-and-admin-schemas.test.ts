import { describe, expect, it, vi } from "vitest";
import { escapeHtml, formatEnquiryEmail, sendEnquiryNotification, stripHeaderBreaks } from "../email";
import { getResendEnv } from "../env";
import {
  cvApproveInputSchema,
  enquiryStatusUpdateSchema,
  insightUpdateSchema,
  projectUpdateSchema,
  siteProfileInputSchema,
  skillUpdateSchema,
} from "../schemas/admin";
import type { Enquiry } from "../schemas/content";

const sampleEnquiry: Enquiry = {
  id: "enq-1",
  type: "mentorship",
  fullName: "Adaeze Okafor",
  email: "adaeze@example.com",
  roleOrGoal: "Transition into applied AI engineering",
  message: "Hi Augustine, I would love to join the ₦100,000 personal mentorship.",
  status: "new",
  createdAt: "2026-12-05T10:00:00.000Z",
};

describe("Resend env & email notification adapter", () => {
  it("returns null from getResendEnv when optional Resend keys are missing", () => {
    expect(getResendEnv({})).toBeNull();
    expect(getResendEnv({ RESEND_API_KEY: "re_test_123" })).toBeNull();
    expect(
      getResendEnv({
        RESEND_API_KEY: "re_test_123",
        ADMIN_NOTIFICATION_EMAIL: "admin@example.com",
      }),
    ).toEqual({
      apiKey: "re_test_123",
      fromEmail: "Augustine Portfolio <onboarding@resend.dev>",
      adminEmail: "admin@example.com",
    });
  });

  it("strips header line breaks and escapes HTML in enquiry notifications", () => {
    expect(stripHeaderBreaks("Ada\r\nBcc: evil@attacker.test")).toBe("Ada Bcc: evil@attacker.test");
    expect(escapeHtml(`<script>alert("xss")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;",
    );

    const formatted = formatEnquiryEmail({
      ...sampleEnquiry,
      fullName: "Bob\r\nBcc: x@y.com",
      message: `<img src=x onerror="alert(1)">`,
    });
    expect(formatted.subject).not.toContain("\r");
    expect(formatted.subject).not.toContain("\n");
    expect(formatted.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(formatted.html).not.toContain("<img");
  });

  it("degrades gracefully when unconfigured or Resend fails, and sends when configured", async () => {
    const warnings: string[] = [];

    const unconfigured = await sendEnquiryNotification(sampleEnquiry, {
      getEnv: () => null,
      onWarning: (msg) => warnings.push(msg),
    });
    expect(unconfigured).toEqual({ sent: false, reason: "RESEND_NOT_CONFIGURED" });

    const errorResult = await sendEnquiryNotification(sampleEnquiry, {
      getEnv: () => ({
        apiKey: "re_test",
        fromEmail: "noreply@example.com",
        adminEmail: "augustine@example.com",
      }),
      createClient: () => ({
        emails: {
          send: async () => ({ data: null, error: { message: "Rate limited" } }),
        },
      }),
      onWarning: (msg) => warnings.push(msg),
    });
    expect(errorResult).toEqual({ sent: false, reason: "Rate limited" });
    expect(warnings.at(-1)).toContain("Rate limited");

    const throwResult = await sendEnquiryNotification(sampleEnquiry, {
      getEnv: () => ({
        apiKey: "re_test",
        fromEmail: "noreply@example.com",
        adminEmail: "augustine@example.com",
      }),
      createClient: () => ({
        emails: {
          send: async () => {
            throw new Error("Socket hangup");
          },
        },
      }),
      onWarning: (msg) => warnings.push(msg),
    });
    expect(throwResult).toEqual({ sent: false, reason: "Socket hangup" });

    const sendSpy = vi.fn(async () => ({ data: { id: "email_123" }, error: null }));
    const okResult = await sendEnquiryNotification(sampleEnquiry, {
      getEnv: () => ({
        apiKey: "re_test",
        fromEmail: "Portfolio <noreply@example.com>",
        adminEmail: "augustine@example.com",
      }),
      createClient: () => ({ emails: { send: sendSpy } }),
      onWarning: (msg) => warnings.push(msg),
    });
    expect(okResult).toEqual({ sent: true, id: "email_123" });
    expect(sendSpy).toHaveBeenCalledOnce();
  });
});

describe("Admin update, siteProfile & CV approval Zod schemas", () => {
  it("rejects empty partial updates and validates status transitions", () => {
    expect(skillUpdateSchema.safeParse({}).success).toBe(false);
    expect(projectUpdateSchema.safeParse({}).success).toBe(false);
    const partialTitleOnly = projectUpdateSchema.safeParse({ title: "Updated Case Study" });
    expect(partialTitleOnly.success).toBe(true);
    if (partialTitleOnly.success) {
      expect(partialTitleOnly.data).toEqual({ title: "Updated Case Study" });
    }
    expect(projectUpdateSchema.safeParse({ status: "published", featured: true }).success).toBe(true);
    expect(insightUpdateSchema.safeParse({ type: "video" }).success).toBe(false);
    expect(
      insightUpdateSchema.safeParse({
        type: "video",
        externalUrl: "https://youtube.com/watch?v=abc",
      }).success,
    ).toBe(true);
    expect(enquiryStatusUpdateSchema.safeParse({ status: "contacted" }).success).toBe(true);
  });

  it("validates siteProfile and CV approval payloads", () => {
    expect(
      siteProfileInputSchema.safeParse({
        name: "Augustine Ezekiel",
        role: "AI Engineer & Product Developer",
        tagline: "Building practical AI systems and dependable software.",
        availabilityLabel: "Open for advisory & mentorship",
        location: "Nigeria · Working globally",
        mentorshipFeeNgn: "₦100,000",
        aboutStory: ["I build practical AI products that solve real business problems."],
        highlights: [{ label: "Focus", value: "Applied AI Systems" }],
        socialLinks: [{ label: "GitHub", href: "https://github.com/Thedetailedking" }],
      }).success,
    ).toBe(true);

    expect(
      cvApproveInputSchema.safeParse({
        skills: [{ name: "LangGraph", category: "ai_engineering" }],
        projectDrafts: [
          {
            slug: "support-triage-agent",
            title: "Support Triage Agent",
            summary: "Automated support routing with strict evaluation harnesses.",
            category: "AI Automation",
            technologies: ["TypeScript", "Next.js"],
          },
        ],
      }).success,
    ).toBe(true);
  });
});
