import { Resend } from "resend";
import { getResendEnv, type ResendEnv } from "./env";
import type { Enquiry } from "./schemas/content";

export interface EmailSendPayload {
  from: string;
  to: string;
  replyTo: string;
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
  mentorship: "Personal Mentorship (₦100,000)",
  organization: "Organizational Engagement",
  general: "General Contact",
};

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

export async function sendEnquiryNotification(
  enquiry: Enquiry,
  deps: EmailNotifierDeps = {},
): Promise<EmailNotificationResult> {
  const warn = deps.onWarning ?? ((msg: string) => console.warn(msg));
  let env: ResendEnv | null = null;

  try {
    env = (deps.getEnv ?? (() => getResendEnv()))();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid Resend environment";
    warn(`[email] Skipping enquiry notification: ${message}`);
    return { sent: false, reason: "ENV_INVALID" };
  }

  if (!env) {
    return { sent: false, reason: "RESEND_NOT_CONFIGURED" };
  }

  const client = (deps.createClient ?? ((apiKey: string) => new Resend(apiKey)))(env.apiKey);
  const formatted = formatEnquiryEmail(enquiry);

  try {
    const response = await client.emails.send({
      from: stripHeaderBreaks(env.fromEmail),
      to: stripHeaderBreaks(env.adminEmail),
      ...formatted,
    });

    if (response.error) {
      warn(`[email] Resend returned an error: ${response.error.message ?? "Unknown error"}`);
      return { sent: false, reason: response.error.message ?? "RESEND_ERROR" };
    }

    return { sent: true, id: response.data?.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    warn(`[email] Failed to send enquiry notification: ${message}`);
    return { sent: false, reason: message };
  }
}
