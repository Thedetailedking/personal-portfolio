import { z } from "zod";
import { HttpError } from "./http-error";

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional(),
);

const optionalUrlString = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : typeof value === "string"
        ? value.trim().replace(/\/+$/, "")
        : value,
  z.string().url("Must be a valid http(s) URL").optional(),
);

const envSchema = z.object({
  NEXT_PUBLIC_CONVEX_URL: optionalUrlString,
  NEXT_PUBLIC_SITE_URL: optionalUrlString,
  VERCEL_URL: optionalNonEmptyString,
  // Server-only secrets: never expose with a NEXT_PUBLIC_ prefix.
  CONVEX_SERVER_SECRET: optionalNonEmptyString,
  CONVEX_DEPLOY_KEY: optionalNonEmptyString,
  RESEND_API_KEY: optionalNonEmptyString,
  RESEND_FROM_EMAIL: optionalNonEmptyString,
  GROQ_API_KEY: optionalNonEmptyString,
  DEEPGRAM_API_KEY: optionalNonEmptyString,
  ADMIN_NOTIFICATION_EMAIL: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().email("ADMIN_NOTIFICATION_EMAIL must be a valid email").optional(),
  ),
});

export type AppEnv = z.infer<typeof envSchema>;

export interface ConvexEnv {
  url: string;
  serverSecret?: string;
}

export interface ResendEnv {
  apiKey: string;
  fromEmail: string;
  adminEmail: string;
}

export function parseEnv(rawEnv: Record<string, string | undefined> = process.env): AppEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "env",
      message: issue.message,
    }));
    throw new HttpError(500, "ENV_INVALID", "Invalid environment configuration", {
      details,
    });
  }
  return result.data;
}

export function getSiteUrl(
  rawEnv: Record<string, string | undefined> = process.env,
): string {
  const env = parseEnv(rawEnv);
  if (env.NEXT_PUBLIC_SITE_URL) {
    return env.NEXT_PUBLIC_SITE_URL;
  }
  if (env.VERCEL_URL) {
    return `https://${env.VERCEL_URL.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "https://augustine-ezekiel.vercel.app";
}

export function requireConvexEnv(
  rawEnv: Record<string, string | undefined> = process.env,
): ConvexEnv {
  const env = parseEnv(rawEnv);
  if (!env.NEXT_PUBLIC_CONVEX_URL) {
    throw new HttpError(
      503,
      "CONVEX_NOT_CONFIGURED",
      "Convex environment variables are not configured. Copy .env.example to .env.local and add NEXT_PUBLIC_CONVEX_URL.",
    );
  }
  return {
    url: env.NEXT_PUBLIC_CONVEX_URL,
    serverSecret: env.CONVEX_SERVER_SECRET,
  };
}

export function requireConvexServerSecret(
  rawEnv: Record<string, string | undefined> = process.env,
): string {
  const { serverSecret } = requireConvexEnv(rawEnv);
  if (!serverSecret) {
    throw new HttpError(
      503,
      "CONVEX_SERVER_SECRET_MISSING",
      "CONVEX_SERVER_SECRET is required for privileged server-to-Convex calls.",
    );
  }
  return serverSecret;
}

export function getResendEnv(
  rawEnv: Record<string, string | undefined> = process.env,
): ResendEnv | null {
  const env = parseEnv(rawEnv);
  if (!env.RESEND_API_KEY || !env.ADMIN_NOTIFICATION_EMAIL) {
    return null;
  }
  return {
    apiKey: env.RESEND_API_KEY,
    fromEmail: env.RESEND_FROM_EMAIL ?? "Augustine Portfolio <onboarding@resend.dev>",
    adminEmail: env.ADMIN_NOTIFICATION_EMAIL,
  };
}
