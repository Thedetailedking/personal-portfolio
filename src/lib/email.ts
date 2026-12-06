import { Resend } from "resend";
import { getResendEnv, type ResendEnv } from "./env";
import type { Enquiry } from "./schemas/content";
import type { NewsletterBroadcastInput, NewsletterBroadcastResult } from "./schemas/phase4";

export interface EmailSendPayload {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailClientLike {
  emails: {
    send(payload: EmailSendPayload): Promise<{
      data?: { id?: string } | null;
      error?: { message?: string } | null;
    }>;
  };
}

export interface EmailNotificationResult {
  sent: boolean;
  id?: string;
  reason?: string;
}

export interface EmailNotifierDeps {
  getEnv?: () => ResendEnv | null;
  createClient?: (apiKey: string) => EmailClientLike;
  onWarning?: (message: string) => void;
}

export function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const ENQUIRY_TYPE_LABELS: Record<Enquiry["type"], string> = {
  mentorship: "1-on-1 Personal Training (₦100,000)",
  organization: "Organizational Engagement",
  general: "General Contact",
};

function resolveEmailContext(deps: EmailNotifierDeps): {
  env: ResendEnv | null;
  client: EmailClientLike | null;
  warn: (message: string) => void;
  failureReason?: string;
} {
  const warn = deps.onWarning ?? ((msg: string) => console.warn(msg));
  let env: ResendEnv | null = null;

  try {
    env = (deps.getEnv ?? (() => getResendEnv()))();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid Resend environment";
    warn(`[email] Skipping email delivery: ${message}`);
    return { env: null, client: null, warn, failureReason: "ENV_INVALID" };
  }

  if (!env) {
    return { env: null, client: null, warn, failureReason: "RESEND_NOT_CONFIGURED" };
  }

  const client = (deps.createClient ?? ((apiKey: string) => new Resend(apiKey)))(env.apiKey);
  return { env, client, warn };
}

async function sendSafeEmail(
  client: EmailClientLike,
  payload: EmailSendPayload,
  warn: (msg: string) => void,
): Promise<EmailNotificationResult> {
  try {
    const response = await client.emails.send(payload);
    if (response.error) {
      warn(`[email] Resend returned an error: ${response.error.message ?? "Unknown error"}`);
      return { sent: false, reason: response.error.message ?? "RESEND_ERROR" };
    }
    return { sent: true, id: response.data?.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    warn(`[email] Failed to send email: ${message}`);
    return { sent: false, reason: message };
  }
}

export function formatEnquiryEmail(
  enquiry: Enquiry,
): Omit<EmailSendPayload, "from" | "to"> {
  const safeName = stripHeaderBreaks(enquiry.fullName);
  const safeEmail = stripHeaderBreaks(enquiry.email);
  const safeOrg = enquiry.organizationName ? stripHeaderBreaks(enquiry.organizationName) : undefined;
  const safeRoleOrGoal = enquiry.roleOrGoal ? stripHeaderBreaks(enquiry.roleOrGoal) : undefined;
  const typeLabel = ENQUIRY_TYPE_LABELS[enquiry.type];

  const subject = stripHeaderBreaks(`[Portfolio Enquiry] ${typeLabel} — ${safeName}`);

  const textLines = [
    `New ${typeLabel} enquiry received on your portfolio:`,
    "",
    `Name: ${safeName}`,
    `Email: ${safeEmail}`,
    safeOrg ? `Organization: ${safeOrg}` : null,
    safeRoleOrGoal ? `Role / Goal: ${safeRoleOrGoal}` : null,
    `Submitted: ${enquiry.createdAt}`,
    "",
    "Message:",
    enquiry.message,
  ].filter((line): line is string => line !== null);

  const html = [
    `<div style="font-family:Inter,system-ui,sans-serif;color:#111412;max-width:600px;line-height:1.55;">`,
    `<p style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#15803d;font-weight:600;margin:0 0 8px;">${escapeHtml(typeLabel)}</p>`,
    `<h2 style="font-size:20px;margin:0 0 16px;">New enquiry from ${escapeHtml(safeName)}</h2>`,
    `<table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:14px;">`,
    `<tr><td style="padding:6px 0;color:#47504b;width:130px;">Email</td><td style="padding:6px 0;">${escapeHtml(safeEmail)}</td></tr>`,
    safeOrg
      ? `<tr><td style="padding:6px 0;color:#47504b;">Organization</td><td style="padding:6px 0;">${escapeHtml(safeOrg)}</td></tr>`
      : "",
    safeRoleOrGoal
      ? `<tr><td style="padding:6px 0;color:#47504b;">Role / Goal</td><td style="padding:6px 0;">${escapeHtml(safeRoleOrGoal)}</td></tr>`
      : "",
    `<tr><td style="padding:6px 0;color:#47504b;">Submitted</td><td style="padding:6px 0;">${escapeHtml(enquiry.createdAt)}</td></tr>`,
    `</table>`,
    `<div style="padding:14px 16px;border-radius:8px;background:#f1f3f1;border:1px solid rgba(17,20,18,0.12);white-space:pre-wrap;font-size:14px;">${escapeHtml(enquiry.message)}</div>`,
    `</div>`,
  ].join("");

  return {
    replyTo: safeEmail,
    subject,
    text: textLines.join("\n"),
    html,
  };
}

export function formatNewsletterWelcomeEmail(
  unsubscribeUrl: string,
): Omit<EmailSendPayload, "from" | "to"> {
  const safeUnsubscribeUrl = stripHeaderBreaks(unsubscribeUrl);
  const subject = "Subscribed to Augustine Ezekiel Updates";
  const text = [
    "Thanks for subscribing to updates from Augustine Ezekiel (AI Engineer & Product Developer).",
    "",
    "You will receive occasional notes on practical AI engineering, new case studies, and free tools.",
    "",
    `Unsubscribe anytime: ${safeUnsubscribeUrl}`,
  ].join("\n");

  const html = [
    `<div style="font-family:Inter,system-ui,sans-serif;color:#111412;max-width:600px;line-height:1.6;">`,
    `<p style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#15803d;font-weight:600;margin:0 0 8px;">Augustine Ezekiel · Newsletter</p>`,
    `<h2 style="font-size:20px;margin:0 0 12px;">You are subscribed</h2>`,
    `<p style="font-size:14px;color:#434d47;margin:0 0 16px;">Thank you for subscribing. You will receive concise updates whenever new AI engineering case studies, articles, or free tools go live.</p>`,
    `<p style="font-size:12px;color:#5d6862;border-top:1px solid rgba(17,20,18,0.12);padding-top:12px;">Don't want these emails? <a href="${escapeHtml(safeUnsubscribeUrl)}" style="color:#15803d;">Unsubscribe</a>.</p>`,
    `</div>`,
  ].join("");

  return { subject, text, html };
}

export function formatNewsletterBroadcastEmail(
  input: NewsletterBroadcastInput,
  unsubscribeUrl: string,
): Omit<EmailSendPayload, "from" | "to"> {
  const safeSubject = stripHeaderBreaks(input.subject);
  const safePreview = input.previewText ? stripHeaderBreaks(input.previewText) : undefined;
  const safeUnsubscribeUrl = stripHeaderBreaks(unsubscribeUrl);

  const paragraphs = input.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const text = [
    safePreview ? `${safePreview}\n` : "",
    input.body,
    "",
    "---",
    `Unsubscribe: ${safeUnsubscribeUrl}`,
  ]
    .filter(Boolean)
    .join("\n");

  const htmlParagraphs = paragraphs
    .map(
      (p) =>
        `<p style="font-size:15px;color:#111412;margin:0 0 14px;white-space:pre-wrap;">${escapeHtml(p)}</p>`,
    )
    .join("");

  const html = [
    `<div style="font-family:Inter,system-ui,sans-serif;color:#111412;max-width:600px;line-height:1.6;">`,
    `<p style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#15803d;font-weight:600;margin:0 0 10px;">Augustine Ezekiel</p>`,
    safePreview
      ? `<p style="font-size:13px;color:#434d47;margin:0 0 16px;">${escapeHtml(safePreview)}</p>`
      : "",
    htmlParagraphs,
    `<p style="font-size:12px;color:#5d6862;border-top:1px solid rgba(17,20,18,0.12);padding-top:12px;margin-top:20px;">You received this because you subscribed on Augustine Ezekiel's portfolio. <a href="${escapeHtml(safeUnsubscribeUrl)}" style="color:#15803d;">Unsubscribe</a>.</p>`,
    `</div>`,
  ].join("");

  return { subject: safeSubject, text, html };
}

export async function sendEnquiryNotification(
  enquiry: Enquiry,
  deps: EmailNotifierDeps = {},
): Promise<EmailNotificationResult> {
  const { env, client, warn, failureReason } = resolveEmailContext(deps);
  if (!env || !client) {
    return { sent: false, reason: failureReason ?? "RESEND_NOT_CONFIGURED" };
  }
  const formatted = formatEnquiryEmail(enquiry);
  return sendSafeEmail(
    client,
    {
      from: stripHeaderBreaks(env.fromEmail),
      to: stripHeaderBreaks(env.adminEmail),
      ...formatted,
    },
    warn,
  );
}

export async function sendNewsletterWelcomeEmail(
  recipientEmail: string,
  unsubscribeUrl: string,
  deps: EmailNotifierDeps = {},
): Promise<EmailNotificationResult> {
  const { env, client, warn, failureReason } = resolveEmailContext(deps);
  if (!env || !client) {
    return { sent: false, reason: failureReason ?? "RESEND_NOT_CONFIGURED" };
  }
  const formatted = formatNewsletterWelcomeEmail(unsubscribeUrl);
  return sendSafeEmail(
    client,
    {
      from: stripHeaderBreaks(env.fromEmail),
      to: stripHeaderBreaks(recipientEmail),
      replyTo: stripHeaderBreaks(env.adminEmail),
      ...formatted,
    },
    warn,
  );
}

export async function sendNewsletterBroadcast(
  recipients: Array<{ email: string; unsubscribeUrl: string }>,
  input: NewsletterBroadcastInput,
  deps: EmailNotifierDeps = {},
): Promise<NewsletterBroadcastResult> {
  if (recipients.length === 0) {
    return { totalRecipients: 0, sentCount: 0, failedCount: 0 };
  }

  const { env, client, warn, failureReason } = resolveEmailContext(deps);
  if (!env || !client) {
    return {
      totalRecipients: recipients.length,
      sentCount: 0,
      failedCount: 0,
      skippedReason: failureReason ?? "RESEND_NOT_CONFIGURED",
    };
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    const formatted = formatNewsletterBroadcastEmail(input, recipient.unsubscribeUrl);
    const result = await sendSafeEmail(
      client,
      {
        from: stripHeaderBreaks(env.fromEmail),
        to: stripHeaderBreaks(recipient.email),
        replyTo: stripHeaderBreaks(env.adminEmail),
        ...formatted,
      },
      warn,
    );
    if (result.sent) {
      sentCount++;
    } else {
      failedCount++;
    }
  }

  return {
    totalRecipients: recipients.length,
    sentCount,
    failedCount,
  };
}
