import { extractText } from "unpdf";
import { extractCvWithGroq, type GroqClientOptions } from "@/lib/ai-cv";
import { HttpError } from "@/lib/http-error";
import { cvExtractionDraftSchema, type CvExtractionDraft } from "@/lib/schemas/admin";
import type { Skill } from "@/lib/schemas/content";

export const MAX_CV_FILE_BYTES = 5 * 1024 * 1024;

const ALLOWED_CV_EXTENSIONS = new Set([".pdf", ".txt", ".md"]);
const ALLOWED_CV_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/x-markdown",
]);

interface KnownSkillRule {
  label: string;
  pattern: RegExp;
  category: Skill["category"];
}

const KNOWN_SKILL_RULES: KnownSkillRule[] = [
  { label: "LLM Systems & Prompt Engineering", pattern: /\b(llm|prompt engineering|gpt|claude|gemini|openai|anthropic|groq)\b/i, category: "ai_engineering" },
  { label: "RAG & Vector Search", pattern: /\b(rag|retrieval|embeddings|vector|pinecone|qdrant|weaviate)\b/i, category: "ai_engineering" },
  { label: "AI Evaluation & Guardrails", pattern: /\b(eval|evals|evaluation|guardrails|benchmark)\b/i, category: "ai_engineering" },
  { label: "LangGraph & Agent Workflows", pattern: /\b(langgraph|langchain|ai agents?|multi-agent)\b/i, category: "ai_automation" },
  { label: "Python & FastAPI", pattern: /\b(python|fastapi|pytorch)\b/i, category: "ai_engineering" },
  { label: "TypeScript & Next.js", pattern: /\b(typescript|next\.?js|react|node\.?js)\b/i, category: "product_development" },
  { label: "Convex & Serverless Databases", pattern: /\b(convex|postgres|postgresql|sql|supabase)\b/i, category: "product_development" },
  { label: "Workflow Automation (n8n / Make / Webhooks)", pattern: /\b(n8n|make\.com|zapier|webhooks?|workflow automation)\b/i, category: "workflow_automation" },
  { label: "Business Process & CRM Automation", pattern: /\b(crm|triage|onboarding automation|operations automation)\b/i, category: "ai_automation" },
  { label: "Tailwind CSS & UI Systems", pattern: /\b(tailwind|shadcn|design system)\b/i, category: "product_development" },
];

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : "";
}

export function validateCvUploadInput(input: {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
}): { normalizedMimeType: string; extension: string } {
  const fileName = input.fileName.trim();
  const extension = getExtension(fileName);
  const mimeType = input.mimeType.trim().toLowerCase();

  if (!fileName || !ALLOWED_CV_EXTENSIONS.has(extension)) {
    throw new HttpError(
      400,
      "INVALID_CV_FILE_TYPE",
      "CV upload must be a .pdf, .txt, or .md file",
    );
  }

  if (
    mimeType &&
    mimeType !== "application/octet-stream" &&
    !ALLOWED_CV_MIMES.has(mimeType)
  ) {
    throw new HttpError(
      400,
      "INVALID_CV_MIME",
      "Unsupported CV file MIME type. Allowed: PDF, plain text, or Markdown.",
    );
  }

  if (input.bytes.byteLength === 0) {
    throw new HttpError(400, "EMPTY_CV_FILE", "Uploaded CV file is empty");
  }

  if (input.bytes.byteLength > MAX_CV_FILE_BYTES) {
    throw new HttpError(
      400,
      "CV_FILE_TOO_LARGE",
      "CV file exceeds the 5 MB maximum upload size",
    );
  }

  if (extension === ".pdf" || mimeType === "application/pdf") {
    const header = Buffer.from(input.bytes.subarray(0, 5)).toString("ascii");
    if (header !== "%PDF-") {
      throw new HttpError(
        400,
        "INVALID_PDF_SIGNATURE",
        "Uploaded .pdf file is missing a valid %PDF- file signature",
      );
    }
    return { normalizedMimeType: "application/pdf", extension };
  }

  return {
    normalizedMimeType: extension === ".md" ? "text/markdown" : "text/plain",
    extension,
  };
}

function decodePdfLiteralStrings(rawPdf: string): string {
  const fragments: string[] = [];
  const regex = /\(([^()\\]{2,200}(?:\\.[^()\\]{0,200})*)\)\s*(?:Tj|')/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawPdf)) !== null) {
    const cleaned = match[1]
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, " ")
      .replace(/\\t/g, " ")
      .replace(/\\([()\\])/g, "$1")
      .trim();
    if (cleaned && /[a-zA-Z0-9]/.test(cleaned)) {
      fragments.push(cleaned);
    }
  }
  return fragments.join("\n");
}

function toSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base.length >= 2 ? base : "cv-project-draft";
}

export async function extractRawTextFromCvBuffer(
  bytes: Uint8Array,
  mimeType: string,
  fileName: string,
): Promise<string> {
  if (mimeType === "application/pdf" || getExtension(fileName) === ".pdf") {
    try {
      const parsed = await extractText(new Uint8Array(bytes), { mergePages: true });
      const merged = typeof parsed.text === "string" ? parsed.text.trim() : "";
      if (merged.length >= 20) {
        return merged;
      }
    } catch {
      // Fallback to raw literal extraction for minimal/unusual PDF structures.
    }
    const latin = Buffer.from(bytes).toString("latin1");
    return decodePdfLiteralStrings(latin).trim();
  }

  return Buffer.from(bytes).toString("utf8").trim();
}

export function extractCvDataFromText(text: string, extraWarnings: string[] = []): CvExtractionDraft {
  const warnings = [...extraWarnings];
  if (text.trim().length < 30 && warnings.length === 0) {
    warnings.push(
      "Could not extract enough text from this file (it may be an image-only scan). Review or add items manually before approving.",
    );
  }

  const normalizedLines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•\s]+/, "").trim())
    .filter((line) => line.length >= 3);

  const skills: CvExtractionDraft["skills"] = [];
  const seenSkillNames = new Set<string>();
  for (const rule of KNOWN_SKILL_RULES) {
    if (rule.pattern.test(text) && !seenSkillNames.has(rule.label)) {
      seenSkillNames.add(rule.label);
      skills.push({ name: rule.label, category: rule.category });
    }
  }

  const experienceHighlights: string[] = [];
  const educationHighlights: string[] = [];
  const projectDrafts: CvExtractionDraft["projectDrafts"] = [];
  const seenSlugs = new Set<string>();

  let section: "general" | "skills" | "experience" | "education" | "projects" = "general";

  for (const line of normalizedLines) {
    const lower = line.toLowerCase();
    if (/^(experience|work experience|career|employment)\b/.test(lower)) {
      section = "experience";
      continue;
    }
    if (/^(education|certifications?|academic)\b/.test(lower)) {
      section = "education";
      continue;
    }
    if (/^(projects?|case studies|selected work)\b/.test(lower)) {
      section = "projects";
      continue;
    }
    if (/^(skills?|technologies|capabilities|stack)\b/.test(lower)) {
      section = "skills";
      continue;
    }

    if (section === "education" || /\b(b\.?sc|m\.?sc|bachelor|master|university|polytechnic|degree)\b/i.test(line)) {
      if (educationHighlights.length < 10 && line.length <= 360) {
        educationHighlights.push(line);
      }
      continue;
    }

    if (section === "projects" && projectDrafts.length < 6) {
      const [rawTitle, rawSummary] = line.split(/:\s+|\s+[-—]\s+/, 2);
      const title = (rawTitle ?? line).slice(0, 120).trim();
      const summary = (rawSummary ?? line).trim();
      const slug = toSlug(title);
      if (title.length >= 3 && summary.length >= 10 && !seenSlugs.has(slug)) {
        seenSlugs.add(slug);
        const matchedTechs = skills.slice(0, 4).map((s) => s.name);
        projectDrafts.push({
          slug,
          title,
          summary: summary.slice(0, 380),
          category: "AI Engineering",
          technologies: matchedTechs.length > 0 ? matchedTechs : ["TypeScript", "AI Engineering"],
        });
      }
      continue;
    }

    if (
      (section === "experience" ||
        /\b(built|designed|engineered|led|automated|deployed|developed|architected)\b/i.test(line)) &&
      experienceHighlights.length < 15 &&
      line.length >= 12 &&
      line.length <= 380
    ) {
      experienceHighlights.push(line);
    }
  }

  return cvExtractionDraftSchema.parse({
    skills,
    experienceHighlights,
    educationHighlights,
    projectDrafts,
    rawTextPreview: text.trim().slice(0, 2500),
    warnings,
    extractorEngine: "local",
  });
}

export function extractCvDataFromBuffer(
  bytes: Uint8Array,
  mimeType: string,
  fileName: string,
): CvExtractionDraft {
  let text = "";
  if (mimeType === "application/pdf" || getExtension(fileName) === ".pdf") {
    const latin = Buffer.from(bytes).toString("latin1");
    text = decodePdfLiteralStrings(latin);
  } else {
    text = Buffer.from(bytes).toString("utf8");
  }
  return extractCvDataFromText(text);
}

export async function extractCvFromRawText(
  rawText: string,
  groqOpts?: GroqClientOptions,
): Promise<CvExtractionDraft> {
  if (rawText.trim().length < 30) {
    return extractCvDataFromText(rawText);
  }
  if (!groqOpts?.apiKey) {
    return extractCvDataFromText(rawText, [
      "Add your Groq API key in Settings & AI Keys for intelligent LLM extraction.",
    ]);
  }
  try {
    return await extractCvWithGroq(rawText, groqOpts);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Groq request failed";
    return extractCvDataFromText(rawText, [
      `Groq AI fallback used local extraction (${reason}).`,
    ]);
  }
}

export async function extractCvIntelligence(input: {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  groqOpts?: GroqClientOptions;
}): Promise<{ extractedData: CvExtractionDraft; rawText: string }> {
  const rawText = await extractRawTextFromCvBuffer(input.bytes, input.mimeType, input.fileName);
  const extractedData = await extractCvFromRawText(rawText, input.groqOpts);
  return {
    extractedData,
    rawText: rawText.slice(0, 18000),
  };
}
