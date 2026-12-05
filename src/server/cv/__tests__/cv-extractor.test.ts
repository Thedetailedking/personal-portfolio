import { describe, expect, it } from "vitest";
import { HttpError } from "@/lib/http-error";
import { extractCvDataFromBuffer, validateCvUploadInput } from "../cv-extractor";

describe("Private CV validation & deterministic extraction", () => {
  it("rejects unsupported extensions, spoofed PDFs, and empty files", () => {
    expect(() =>
      validateCvUploadInput({
        fileName: "payload.exe",
        mimeType: "application/octet-stream",
        bytes: Buffer.from("MZ"),
      }),
    ).toThrowError(HttpError);

    expect(() =>
      validateCvUploadInput({
        fileName: "fake.pdf",
        mimeType: "application/pdf",
        bytes: Buffer.from("not-a-pdf"),
      }),
    ).toThrowError("missing a valid %PDF-");

    expect(() =>
      validateCvUploadInput({
        fileName: "empty.txt",
        mimeType: "text/plain",
        bytes: new Uint8Array(0),
      }),
    ).toThrowError("empty");
  });

  it("extracts skills, experience, education, and project drafts from markdown/text CVs", () => {
    const cvText = `
Augustine Ezekiel — AI Engineer & Product Developer

Skills
TypeScript, Next.js, Convex, Python, FastAPI, RAG, LangGraph, n8n, AI Evaluations

Experience
- Built production RAG support triage pipelines reducing response latency by 62%.
- Engineered automated n8n + webhook billing workflows for B2B clients.

Projects
- Support Triage Engine: Automated incoming customer ticket classification using LLM guardrails and evaluation suites.

Education
- B.Sc. Computer Science, University of Lagos
`;

    const bytes = Buffer.from(cvText, "utf8");
    const validated = validateCvUploadInput({
      fileName: "augustine-cv.md",
      mimeType: "text/markdown",
      bytes,
    });
    expect(validated.normalizedMimeType).toBe("text/markdown");

    const extracted = extractCvDataFromBuffer(bytes, validated.normalizedMimeType, "augustine-cv.md");
    expect(extracted.skills.length).toBeGreaterThanOrEqual(4);
    expect(extracted.skills.some((s) => s.category === "ai_engineering")).toBe(true);
    expect(extracted.experienceHighlights).toHaveLength(2);
    expect(extracted.educationHighlights).toEqual(["B.Sc. Computer Science, University of Lagos"]);
    expect(extracted.projectDrafts[0]?.slug).toBe("support-triage-engine");
    expect(extracted.warnings).toEqual([]);
  });

  it("warns gracefully when a PDF contains compressed or scanned streams without literal text", () => {
    const minimalPdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Length 4 >>\nstream\n1234\nendstream\n%%EOF", "ascii");
    const validated = validateCvUploadInput({
      fileName: "scanned.pdf",
      mimeType: "application/pdf",
      bytes: minimalPdf,
    });
    expect(validated.normalizedMimeType).toBe("application/pdf");

    const extracted = extractCvDataFromBuffer(minimalPdf, "application/pdf", "scanned.pdf");
    expect(extracted.warnings.length).toBe(1);
    expect(extracted.warnings[0]).toContain("Review and enter");
  });
});
