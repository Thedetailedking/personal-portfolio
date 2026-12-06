import { DEFAULT_SKILL_CATEGORIES, type Skill } from "./schemas/content";

const KNOWN_SKILL_LABELS = new Map<string, string>(
  DEFAULT_SKILL_CATEGORIES.map((item) => [item.value, item.label]),
);

const ROUTE_LABEL_MAP: Record<string, string> = {
  "/": "Home Page",
  "/about": "About",
  "/skills": "Skills & Capabilities",
  "/work": "Work Case Studies",
  "/insights": "Insights & Videos",
  "/resources": "Free Resources",
  "/training": "1-on-1 Personal Training",
  "/mentorship": "1-on-1 Personal Training",
  "/contact": "Contact & Enquiries",
  "/search": "Search",
};

/**
 * Formats preset keys (`ai_engineering`) and custom labels (`LLM Evaluation`) consistently.
 */
export function formatCategoryLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "Other";
  const known = KNOWN_SKILL_LABELS.get(trimmed.toLowerCase());
  if (known) return known;

  // Preserve custom casing if user intentionally entered spaced/capitalized words (e.g., "LLM Evaluation").
  if (/[A-Z]/.test(trimmed) && !trimmed.includes("_")) {
    return trimmed;
  }

  return trimmed
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export interface GroupedSkillSection {
  key: string;
  label: string;
  items: Skill[];
}

export function groupSkillsByCategory(skills: Skill[]): GroupedSkillSection[] {
  const buckets = new Map<string, GroupedSkillSection>();

  for (const preset of DEFAULT_SKILL_CATEGORIES) {
    buckets.set(preset.value, {
      key: preset.value,
      label: preset.label,
      items: [],
    });
  }

  for (const skill of skills) {
    const rawKey = skill.category.trim() || "other";
    const presetMatch = DEFAULT_SKILL_CATEGORIES.find(
      (p) => p.value === rawKey || p.label.toLowerCase() === rawKey.toLowerCase(),
    );
    const key = presetMatch ? presetMatch.value : rawKey;
    const label = presetMatch ? presetMatch.label : formatCategoryLabel(rawKey);
    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(skill);
    } else {
      buckets.set(key, { key, label, items: [skill] });
    }
  }

  return Array.from(buckets.values()).filter((group) => group.items.length > 0);
}

export interface SummarizedSkillSection {
  key: string;
  label: string;
  items: Skill[];
  totalCount: number;
  overflowCount: number;
}

export function summarizeSkillGroups(
  groups: GroupedSkillSection[],
  previewLimit: number = 6,
): SummarizedSkillSection[] {
  const limit = Math.max(1, previewLimit);
  return groups.map((group) => {
    const items = group.items.slice(0, limit);
    return {
      key: group.key,
      label: group.label,
      items,
      totalCount: group.items.length,
      overflowCount: Math.max(0, group.items.length - items.length),
    };
  });
}

/**
 * Normalizes tracked analytics paths so `/work/`, `/work?ref=x`, and empty strings never fragment or blank rows.
 */
export function normalizeAnalyticsPath(rawPath: string): string {
  const cleaned = rawPath
    .trim()
    .split("?")[0]
    ?.split("#")[0]
    ?.trim() ?? "";

  if (!cleaned || cleaned === "/") {
    return "/";
  }

  const withLeadingSlash = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  const withoutTrailingSlash = withLeadingSlash.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
}

export function formatRouteDisplay(path: string): { path: string; label: string } {
  const normalized = normalizeAnalyticsPath(path);
  const exact = ROUTE_LABEL_MAP[normalized];
  if (exact) {
    return { path: normalized, label: exact };
  }
  if (normalized.startsWith("/work/")) {
    return { path: normalized, label: "Project Case Study" };
  }
  if (normalized.startsWith("/insights/")) {
    return { path: normalized, label: "Insight Article" };
  }
  if (normalized.startsWith("/resources/")) {
    return { path: normalized, label: "Resource Detail" };
  }
  return { path: normalized, label: normalized };
}
