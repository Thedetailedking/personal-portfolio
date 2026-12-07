import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

function constantTimeEqualStrings(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

// Guard every privileged Convex function with a server-only secret so browser clients
// cannot invoke admin queries or mutations directly against the public Convex URL.
function assertServerSecret(provided: string): void {
  const expected = process.env.CONVEX_SERVER_SECRET;
  if (!expected || !constantTimeEqualStrings(provided, expected)) {
    throw new Error("UNAUTHORIZED_SERVER_CALL");
  }
}

export const getAdminByEmail = queryGeneric({
  args: {
    serverSecret: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    return await ctx.db
      .query("adminUsers")
      .withIndex("by_email", (q) => q.eq("email", args.email.toLowerCase()))
      .unique();
  },
});

export const createSession = mutationGeneric({
  args: {
    serverSecret: v.string(),
    adminUserId: v.id("adminUsers"),
    email: v.string(),
    tokenHash: v.string(),
    expiresAt: v.number(),
    createdAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    await ctx.db.insert("adminSessions", {
      tokenHash: args.tokenHash,
      adminUserId: args.adminUserId,
      email: args.email,
      expiresAt: args.expiresAt,
      createdAt: args.createdAt,
    });
    return { ok: true };
  },
});

export const getSessionByTokenHash = queryGeneric({
  args: {
    serverSecret: v.string(),
    tokenHash: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_token_hash", (q) => q.eq("tokenHash", args.tokenHash))
      .unique();

    if (!session || session.expiresAt <= Date.now()) {
      return null;
    }

    return {
      id: String(session.adminUserId),
      email: session.email,
    };
  },
});

export const deleteSessionByTokenHash = mutationGeneric({
  args: {
    serverSecret: v.string(),
    tokenHash: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const session = await ctx.db
      .query("adminSessions")
      .withIndex("by_token_hash", (q) => q.eq("tokenHash", args.tokenHash))
      .unique();

    if (session) {
      await ctx.db.delete(session._id);
    }
    return { ok: true };
  },
});

export const upsertAdminUser = mutationGeneric({
  args: {
    serverSecret: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    createdAt: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const normalizedEmail = args.email.toLowerCase();
    const existing = await ctx.db
      .query("adminUsers")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        passwordHash: args.passwordHash,
      });
      return { id: String(existing._id), email: normalizedEmail, created: false };
    }

    const id = await ctx.db.insert("adminUsers", {
      email: normalizedEmail,
      passwordHash: args.passwordHash,
      createdAt: args.createdAt,
    });
    return { id: String(id), email: normalizedEmail, created: true };
  },
});

export const getLoginRateLimit = queryGeneric({
  args: {
    serverSecret: v.string(),
    key: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const record = await ctx.db
      .query("loginRateLimits")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();

    if (!record) {
      return null;
    }

    return {
      failures: record.failures,
      lockedUntil: record.lockedUntil,
      lastFailureAt: record.lastFailureAt,
    };
  },
});

export const recordLoginRateLimitFailure = mutationGeneric({
  args: {
    serverSecret: v.string(),
    key: v.string(),
    nowMs: v.number(),
    maxFailures: v.number(),
    lockoutMs: v.number(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await ctx.db
      .query("loginRateLimits")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();

    const shouldReset =
      !existing ||
      (existing.lockedUntil !== null && args.nowMs >= existing.lockedUntil) ||
      (existing.lockedUntil === null && args.nowMs - existing.lastFailureAt >= args.lockoutMs);

    const nextFailures = (shouldReset ? 0 : existing.failures) + 1;
    const lockedUntil = nextFailures >= args.maxFailures ? args.nowMs + args.lockoutMs : null;

    if (existing) {
      await ctx.db.patch(existing._id, {
        failures: nextFailures,
        lockedUntil,
        lastFailureAt: args.nowMs,
      });
    } else {
      await ctx.db.insert("loginRateLimits", {
        key: args.key,
        failures: nextFailures,
        lockedUntil,
        lastFailureAt: args.nowMs,
      });
    }

    return { failures: nextFailures, locked: lockedUntil !== null };
  },
});

export const resetLoginRateLimit = mutationGeneric({
  args: {
    serverSecret: v.string(),
    key: v.string(),
  },
  handler: async (ctx, args) => {
    assertServerSecret(args.serverSecret);
    const existing = await ctx.db
      .query("loginRateLimits")
      .withIndex("by_key", (q) => q.eq("key", args.key))
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return { ok: true };
  },
});
