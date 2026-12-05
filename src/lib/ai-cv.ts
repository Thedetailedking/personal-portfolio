import { cvExtractionDraftSchema, type CvExtractionDraft } from "./schemas/admin";
import type { SocialPlatform } from "./schemas/studio";

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const GROQ_FALLBACK_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"] as const;
const RETIRED_GROQ_MODELS = new Set(["mixtral-8x7b-32768", "gemma2-9b-it"]);
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

export function resolveGroqModelCandidates(requestedModel?: string): string[] {
  const cleaned = requestedModel?.trim();
  const primary =
    cleaned && !RETIRED_GROQ_MODELS.has(cleaned) ? cleaned : DEFAULT_GROQ_MODEL;
  return Array.from(new Set([primary, ...GROQ_FALLBACK_MODELS]));
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function estimateReadingTimeMinutes(text?: string): number {
  if (!text) return 1;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function deriveYouTubeThumbnail(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    let videoId: string | null = null;
    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        videoId = parsed.searchParams.get("v");
      } else if (parsed.pathname.startsWith("/shorts/") || parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/").filter(Boolean)[1] ?? null;
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export interface GroqClientOptions {
  apiKey: string;
  model?: string;
  fetchImpl?: typeof fetch;
}

async function callGroqJson(
  systemPrompt: string,
  userPrompt: string,
  opts: GroqClientOptions,
): Promise<unknown> {
  const fetchFn = opts.fetchImpl ?? fetch;
  const candidates = resolveGroqModelCandidates(opts.model);
  let lastError: Error | null = null;

  for (let index = 0; index < candidates.length; index++) {
    const candidateModel = candidates[index]!;
    const response = await fetchFn(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: candidateModel,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      lastError = new Error(`Groq API error (${response.status}): ${errorText.slice(0, 180)}`);
      // Retry with fallback model only on model/availability errors, never on auth errors (401/403).
      const isModelIssue = response.status === 400 || response.status === 404 || response.status === 410;
      if (isModelIssue && index < candidates.length - 1) {
        continue;
      }
      throw lastError;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Groq API returned empty completion content");
    }
    return JSON.parse(content) as unknown;
  }

  throw lastError ?? new Error("Groq API request failed");
}

export async function extractCvWithGroq(
  rawText: string,
  opts: GroqClientOptions,
): Promise<CvExtractionDraft> {
  const systemPrompt = [
    "You extract structured portfolio data from a CV/resume into strict JSON.",
    "Return ONLY valid JSON with these exact keys:",
    `- "skills": array of { "name": string, "category": "ai_engineering" | "ai_automation" | "product_development" | "workflow_automation" } (max 25)`,
    `- "experienceHighlights": array of concise role/impact strings (max 12)`,
    `- "educationHighlights": array of concise degree/certification strings (max 8)`,
    `- "projectDrafts": array of { "slug": lowercase-hyphen-slug, "title": string, "summary": string (15-350 chars), "category": string, "technologies": string[] } (max 6)`,
    `- "aboutSuggestion": concise 2-sentence first-person professional highlight (max 400 chars)`,
    "Never invent experience or skills not present in the CV text.",
  ].join("\n");

  const parsedRaw = (await callGroqJson(
    systemPrompt,
    `CV TEXT:\n${rawText.slice(0, 14000)}`,
    opts,
  )) as Record<string, unknown>;

  const rawDrafts = Array.isArray(parsedRaw.projectDrafts) ? parsedRaw.projectDrafts : [];
  const normalizedDrafts = rawDrafts
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const slug = slugifyTitle(typeof obj.slug === "string" ? obj.slug : title) || "cv-project";
      const summary = typeof obj.summary === "string" ? obj.summary.trim() : "";
      const category = typeof obj.category === "string" ? obj.category.trim() : "AI Engineering";
      const technologies = Array.isArray(obj.technologies)
        ? obj.technologies.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
        : [];
      if (title.length < 2 || summary.length < 10) return null;
      return {
        slug: slug.length >= 2 ? slug : "cv-project",
        title: title.slice(0, 140),
        summary: summary.slice(0, 400),
        category: (category || "AI Engineering").slice(0, 60),
        technologies: technologies.length > 0 ? technologies.slice(0, 12) : ["AI Engineering"],
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return cvExtractionDraftSchema.parse({
    skills: Array.isArray(parsedRaw.skills) ? parsedRaw.skills : [],
    experienceHighlights: Array.isArray(parsedRaw.experienceHighlights)
      ? parsedRaw.experienceHighlights
      : [],
    educationHighlights: Array.isArray(parsedRaw.educationHighlights)
      ? parsedRaw.educationHighlights
      : [],
    projectDrafts: normalizedDrafts,
    rawTextPreview: rawText.trim().slice(0, 2500),
    warnings: [],
    extractorEngine: "groq",
    aboutSuggestion:
      typeof parsedRaw.aboutSuggestion === "string" && parsedRaw.aboutSuggestion.trim().length >= 10
        ? parsedRaw.aboutSuggestion.trim().slice(0, 1800)
        : undefined,
  });
}

export function buildDeterministicSocialDrafts(input: {
  title: string;
  summary: string;
  url?: string;
  platforms: SocialPlatform[];
}): Record<SocialPlatform, string> {
  const linkLine = input.url ? `\n\nRead more: ${input.url}` : "";
  const drafts = {} as Record<SocialPlatform, string>;

  for (const platform of input.platforms) {
    if (platform === "x") {
      const compact = `${input.title}\n\n${input.summary}`;
      const maxSummary = input.url ? 230 - input.url.length : 270;
      drafts[platform] = `${compact.slice(0, Math.max(80, maxSummary))}${input.url ? `\n\n${input.url}` : ""}`;
    } else if (platform === "linkedin") {
      drafts[platform] = `${input.title}\n\n${input.summary}\n\nKey takeaway: practical AI systems succeed when architecture, evaluation, and workflow clarity come first.${linkLine}`;
    } else if (platform === "instagram" || platform === "tiktok") {
      drafts[platform] = `${input.title}\n\n${input.summary}${linkLine}\n\n#AIEngineering #ProductDevelopment #Automation`;
    } else {
      drafts[platform] = `${input.title}\n\n${input.summary}${linkLine}`;
    }
  }
  return drafts;
}

export async function draftSocialPostsWithGroq(
  input: {
    title: string;
    summary: string;
    kind: string;
    url?: string;
    platforms: SocialPlatform[];
  },
  opts?: Partial<GroqClientOptions>,
): Promise<{ drafts: Record<SocialPlatform, string>; engine: "groq" | "template" }> {
  const fallback = buildDeterministicSocialDrafts(input);
  if (!opts?.apiKey) {
    return { drafts: fallback, engine: "template" };
  }

  try {
    const systemPrompt = [
      "You write crisp, authentic, non-hyped social media posts for an AI Engineer & Product Developer.",
      "Return ONLY JSON mapping each requested platform name to a ready-to-publish post string.",
      "Keep X posts under 275 characters. Include the URL if provided. Avoid emojis or buzzword fluff.",
    ].join("\n");

    const parsed = (await callGroqJson(
      systemPrompt,
      JSON.stringify({
        title: input.title,
        summary: input.summary,
        contentType: input.kind,
        url: input.url,
        platforms: input.platforms,
      }),
      { apiKey: opts.apiKey, model: opts.model, fetchImpl: opts.fetchImpl },
    )) as Record<string, unknown>;

    const merged = { ...fallback };
    for (const platform of input.platforms) {
      const val = parsed[platform];
      if (typeof val === "string" && val.trim().length >= 5) {
        merged[platform] = val.trim().slice(0, 2800);
      }
    }
    return { drafts: merged, engine: "groq" };
  } catch {
    return { drafts: fallback, engine: "template" };
  }
}
