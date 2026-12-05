import { deflateSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@/lib/http-error";
import {
  extractCvDataFromBuffer,
  extractCvIntelligence,
  validateCvUploadInput,
} from "../cv-extractor";

function buildFlateCompressedPdf(textLine: string): Buffer {
  const streamContent = `BT\n/F1 12 Tf\n72 720 Td\n(${textLine}) Tj\nET\n`;
  const compressed = deflateSync(Buffer.from(streamContent, "utf8"));

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Filter /FlateDecode /Length ${compressed.length} >>\nstream\n`,
  ];

  const header = "%PDF-1.4\n";
  const prefix = Buffer.from(header + objects.join(""), "ascii");
  const afterStream = Buffer.from(
    "\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "ascii",
  );
  const body = Buffer.concat([prefix, compressed, afterStream]);

  const obj1Offset = header.length;
  const obj2Offset = obj1Offset + objects[0]!.length;
  const obj3Offset = obj2Offset + objects[1]!.length;
  const obj4Offset = obj3Offset + objects[2]!.length;
  const obj5Offset = prefix.length + compressed.length + "\nendstream\nendobj\n".length;

  const xrefOffset = body.length;
  const pad = (n: number) => String(n).padStart(10, "0");
  const trailer = `xref
0 6
0000000000 65535 f 
${pad(obj1Offset)} 00000 n 
${pad(obj2Offset)} 00000 n 
${pad(obj3Offset)} 00000 n 
${pad(obj4Offset)} 00000 n 
${pad(obj5Offset)} 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
${xrefOffset}
%%EOF`;

  return Buffer.concat([body, Buffer.from(trailer, "ascii")]);
}

describe("Private CV validation, compressed PDF parsing & Groq enrichment", () => {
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
    expect(extracted.experienceHighlights).toHaveLength(2);
    expect(extracted.educationHighlights).toEqual(["B.Sc. Computer Science, University of Lagos"]);
    expect(extracted.projectDrafts[0]?.slug).toBe("support-triage-engine");
  });

  it("extracts real text from FlateDecode compressed PDFs via unpdf and enriches with Groq AI", async () => {
    const compressedPdf = buildFlateCompressedPdf(
      "Augustine Ezekiel AI Engineer Built TypeScript Next.js RAG LangGraph workflows",
    );

    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  skills: [{ name: "RAG & LangGraph", category: "ai_engineering" }],
                  experienceHighlights: ["Built TypeScript and RAG workflows."],
                  educationHighlights: [],
                  projectDrafts: [],
                }),
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const result = await extractCvIntelligence({
      bytes: compressedPdf,
      mimeType: "application/pdf",
      fileName: "compressed-cv.pdf",
      groqOpts: {
        apiKey: "gsk_test_123456",
        fetchImpl: fetchMock as unknown as typeof fetch,
      },
    });

    expect(result.rawText).toContain("Augustine Ezekiel");
    expect(result.extractedData.extractorEngine).toBe("groq");
    expect(result.extractedData.skills[0]?.name).toBe("RAG & LangGraph");
  });

  it("warns gracefully when a PDF contains scanned streams without text", () => {
    const minimalPdf = Buffer.from("%PDF-1.4\n1 0 obj\n<< /Length 4 >>\nstream\n1234\nendstream\n%%EOF", "ascii");
    const extracted = extractCvDataFromBuffer(minimalPdf, "application/pdf", "scanned.pdf");
    expect(extracted.warnings.length).toBe(1);
    expect(extracted.warnings[0]).toContain("Review or add items");
  });
});
