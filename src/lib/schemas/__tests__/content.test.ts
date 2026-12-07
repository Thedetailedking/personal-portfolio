import { describe, expect, it } from "vitest";
import {
  enquirySubmissionSchema,
  insightInputSchema,
  isSafeMediaUrl,
  projectInputSchema,
  resourceInputSchema,
  skillInputSchema,
  testimonialInputSchema,
} from "../content";

describe("content Zod schemas", () => {
  it("validates a complete project and rejects unsafe javascript: live URLs", () => {
    const valid = projectInputSchema.safeParse({
      slug: "ai-support-copilot",
      title: "AI Support Copilot",
      summary: "Automated support triage system reducing first-response times by 64%.",
      category: "AI Engineering",
      problem: "Support agents spent hours answering repetitive onboarding questions.",
      approach: "Built a grounded retrieval pipeline with strict citation checks.",
      technologies: ["Next.js", "TypeScript", "OpenAI"],
      implementation: "Deployed an ingestion worker and real-time response assistant.",
      results: "Cut median response time from 45 minutes to under 3 minutes.",
      liveUrl: "https://example.com/copilot",
      status: "published",
    });
    expect(valid.success).toBe(true);

    const unsafeUrl = projectInputSchema.safeParse({
      slug: "xss-project",
      title: "Unsafe Project",
      summary: "Summary with enough length to pass validation checks.",
      category: "AI Engineering",
      problem: "Problem statement with enough length.",
      approach: "Approach statement with enough length.",
      technologies: ["Next.js"],
      implementation: "Implementation details with enough length.",
      results: "Results summary with enough length.",
      liveUrl: "javascript:alert(1)",
    });
    expect(unsafeUrl.success).toBe(false);
  });

  it("enforces video externalUrl and article body rules on insights", () => {
    const missingVideoUrl = insightInputSchema.safeParse({
      slug: "rag-walkthrough",
      type: "video",
      title: "Building Production RAG",
      summary: "Practical walkthrough of retrieval evaluation metrics.",
    });
    expect(missingVideoUrl.success).toBe(false);

    const validVideo = insightInputSchema.safeParse({
      slug: "rag-walkthrough",
      type: "video",
      title: "Building Production RAG",
      summary: "Practical walkthrough of retrieval evaluation metrics.",
      externalUrl: "https://youtube.com/watch?v=abc123",
      platform: "YouTube",
    });
    expect(validVideo.success).toBe(true);

    const missingArticleBody = insightInputSchema.safeParse({
      slug: "short-note",
      type: "article",
      title: "Evaluating AI Agents",
      summary: "Why deterministic CLI tests beat manual spot-checks.",
    });
    expect(missingArticleBody.success).toBe(false);
  });

  it("validates resources, skills, and testimonials cleanly", () => {
    expect(
      resourceInputSchema.safeParse({
        title: "AI Prompt Eval Starter",
        description: "Open-source TypeScript evaluation harness for structured LLM outputs.",
        category: "AI Engineering",
        type: "repository",
        accessUrl: "https://github.com/example/eval-starter",
        status: "published",
      }).success,
    ).toBe(true);

    expect(
      skillInputSchema.safeParse({
        name: "LLM Evaluation",
        category: "ai_engineering",
        sortOrder: 1,
      }).success,
    ).toBe(true);

    expect(
      testimonialInputSchema.safeParse({
        authorName: "Chidi Okafor",
        role: "Engineering Manager",
        organization: "Kora Labs",
        quote: "Augustine delivered a dependable AI workflow that our operations team uses daily.",
        status: "published",
      }).success,
    ).toBe(true);
  });

  it("blocks header-injection line breaks in enquiry names and emails", () => {
    const injected = enquirySubmissionSchema.safeParse({
      type: "mentorship",
      fullName: "Ada\r\nBcc: attacker@evil.com",
      email: "ada@example.com",
      message: "I would love to join your weekly mentorship sessions.",
    });
    expect(injected.success).toBe(false);

    const valid = enquirySubmissionSchema.safeParse({
      type: "organization",
      fullName: "Ngozi Adeyemi",
      email: "  NGOZI@company.com ",
      organizationName: "FinStack Africa",
      roleOrGoal: "AI workflow automation for customer ops",
      message: "We want to discuss automating our internal document review process.",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("ngozi@company.com");
    }
  });

  it("rejects javascript:, data:, and protocol-relative // media URLs while allowing safe /paths and http(s) URLs", () => {
    expect(isSafeMediaUrl("/images/augustine-ezekiel.jpg")).toBe(true);
    expect(isSafeMediaUrl("https://cdn.example.com/cover.png")).toBe(true);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeMediaUrl("//evil.example/payload.png")).toBe(false);
    expect(isSafeMediaUrl("/\\evil.example/payload.png")).toBe(false);

    expect(
      resourceInputSchema.safeParse({
        title: "Eval Starter",
        description: "Open-source evaluation starter template with automated scoring.",
        category: "Starter Kit",
        type: "repository",
        accessUrl: "https://github.com/example/repo",
        previewImage: "javascript:alert(1)",
      }).success,
    ).toBe(false);

    expect(
      testimonialInputSchema.safeParse({
        authorName: "Chidi Okafor",
        role: "CTO",
        organization: "Kora Labs",
        quote: "Delivered high-impact automation for our operations workflow.",
        avatarUrl: "//evil.com/avatar.png",
      }).success,
    ).toBe(false);
  });
});
