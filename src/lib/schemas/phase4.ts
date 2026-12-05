import { z } from "zod";

const singleLineText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`)
    .refine((value) => !/[\r\n]/.test(value), `${label} cannot contain line breaks`);

export function sanitizeSearchQuery(rawQuery: string): string {
  // Strip control characters and regex/special punctuation while keeping natural search terms.
  return rawQuery
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/[.*+?^${}()|[\]\\<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export type SearchResultType = "project" | "insight" | "resource";

export interface SearchResultItem {
  id: string;
  type: SearchResultType;
  typeLabel: string;
  title: string;
  summary: string;
  href: string;
  external?: boolean;
  meta?: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResultItem[];
}

export const newsletterStatusSchema = z.enum(["active", "unsubscribed"]);

export const newsletterSubscribeSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address")
    .max(160, "Email address is too long")
    .refine((value) => !/[\r\n]/.test(value), "Email cannot contain line breaks"),
  // Optional hidden honeypot to block automated spam bots.
  website: z.string().max(200).optional(),
});

export const newsletterUnsubscribeSchema = z.object({
  token: z
    .string()
    .trim()
    .min(12, "Invalid unsubscribe token")
    .max(128, "Invalid unsubscribe token")
    .regex(/^[a-zA-Z0-9_-]+$/, "Invalid unsubscribe token"),
});

export const newsletterBroadcastSchema = z.object({
  subject: singleLineText(3, 140, "Subject"),
  previewText: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    singleLineText(3, 200, "Preview text").optional(),
  ),
  body: z
    .string()
    .trim()
    .min(20, "Newsletter content must be at least 20 characters")
    .max(20000, "Newsletter content must be 20,000 characters or fewer"),
});

export type NewsletterSubscribeInput = z.infer<typeof newsletterSubscribeSchema>;
export type NewsletterUnsubscribeInput = z.infer<typeof newsletterUnsubscribeSchema>;
export type NewsletterBroadcastInput = z.infer<typeof newsletterBroadcastSchema>;

export interface NewsletterSubscriber {
  id: string;
  email: string;
  status: z.infer<typeof newsletterStatusSchema>;
  unsubscribeToken: string;
  subscribedAt: string;
  unsubscribedAt?: string;
}

export type PublicNewsletterSubscriber = Omit<NewsletterSubscriber, "unsubscribeToken">;

export interface NewsletterBroadcastResult {
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedReason?: string;
}
