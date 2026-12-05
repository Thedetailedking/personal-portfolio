import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawVal = trimmed.slice(eqIndex + 1).trim();
    const value = rawVal.replace(/^['"]|['"]$/g, "");
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  loadLocalEnv();
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const serverSecret = process.env.CONVEX_SERVER_SECRET;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!convexUrl || !serverSecret) {
    console.error("Missing NEXT_PUBLIC_CONVEX_URL or CONVEX_SERVER_SECRET in .env.local.");
    process.exit(1);
  }
  if (!adminEmail || !adminPassword || adminPassword.length < 8) {
    console.error(
      "Provide ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars), e.g. ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/seed-convex.mjs",
    );
    process.exit(1);
  }

  const client = new ConvexHttpClient(convexUrl);
  const upsertAdminRef = makeFunctionReference("auth:upsertAdminUser");
  const result = await client.mutation(upsertAdminRef, {
    serverSecret,
    email: adminEmail.trim().toLowerCase(),
    passwordHash: hashPassword(adminPassword),
    createdAt: new Date().toISOString(),
  });

  console.log(`Admin user ready: ${result.email} (${result.created ? "created" : "updated"})`);
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
