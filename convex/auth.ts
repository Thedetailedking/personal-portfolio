import { mutationGeneric, queryGeneric } from "convex/server";
import { v } from "convex/values";

// Guard every privileged Convex function with a server-only secret so browser clients
// cannot invoke admin queries or mutations directly against the public Convex URL.
function assertServerSecret(provided: string): void {
  const expected = process.env.CONVEX_SERVER_SECRET;
  if (!expected || provided !== expected) {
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
