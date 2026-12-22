import type { NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { db } from "./db";
import { ZodError } from "zod";
const env = process.env;
if (env.AUTH_URL) process.env.NEXTAUTH_URL = env.AUTH_URL;
export const configured = !!(
  env.AUTH_SECRET &&
  env.AUTH_GOOGLE_ID &&
  env.AUTH_GOOGLE_SECRET &&
  env.DATABASE_URL &&
  env.AUTH_URL
);
export const auth: NextAuthOptions = {
  secret: env.AUTH_SECRET,
  providers: [
    Google({
      clientId: env.AUTH_GOOGLE_ID || "",
      clientSecret: env.AUTH_GOOGLE_SECRET || "",
      checks: ["pkce", "state"],
    }),
  ],
  session: { strategy: "jwt", maxAge: 604800 },
  callbacks: {
    async signIn({ profile }) {
      return (
        configured &&
        !!profile?.sub &&
        "email_verified" in profile &&
        profile.email_verified === true
      );
    },
    async jwt({ token, account }) {
      if (account) {
        const a = await db.account.upsert({
          where: { subject: account.providerAccountId },
          update: {},
          create: { subject: account.providerAccountId, user: { create: {} } },
        });
        token.sid = (
          await db.session.create({
            data: {
              userId: a.userId,
              expires: new Date(Date.now() + 604800000),
            },
          })
        ).id;
      }
      return token;
    },
  },
  events: {
    async signOut({ token }) {
      if (typeof token?.sid === "string")
        await db.session.deleteMany({ where: { id: token.sid } });
    },
  },
  logger: {
    error(code) {
      console.error(code);
    },
    warn(code) {
      console.warn(code);
    },
  },
};
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function requireSession(s?: { userId: string; expires: Date } | null) {
  if (!s || s.expires.getTime() <= Date.now())
    throw new Problem("Sign in again", 401);
  return s.userId;
}
const rate = new Map<string, { until: number; n: number }>();
export function protect(
  fn: (r: NextRequest, user: string) => Promise<Response>,
) {
  return async (r: NextRequest) => {
    try {
      if (!configured)
        throw new Problem("Google sign-in needs administrator setup", 401);
      if (
        r.method !== "GET" &&
        r.headers.get("origin") !== new URL(env.AUTH_URL!).origin
      )
        throw new Problem("Invalid origin", 403);
      const token = await getToken({
        req: r,
        secret: env.AUTH_SECRET,
        secureCookie: env.AUTH_URL!.startsWith("https:"),
      });
      const user = requireSession(
        typeof token?.sid === "string"
          ? await db.session.findUnique({ where: { id: token.sid } })
          : null,
      );
      if (rate.size > 1000)
        for (const [key, value] of rate)
          if (value.until < Date.now()) rate.delete(key);
      const key = user + r.nextUrl.pathname;
      let slot = rate.get(key);
      if (!slot || slot.until < Date.now()) {
        slot = { until: Date.now() + 60000, n: 0 };
        rate.set(key, slot);
      }
      if (
        ++slot.n > (key.endsWith("/ai") ? 6 : key.endsWith("/sync") ? 4 : 120)
      )
        throw new Problem("Try again in a minute", 429);
      return await fn(r, user);
    } catch (e) {
      return NextResponse.json(
        {
          error:
            e instanceof Problem
              ? e.message
              : e instanceof ZodError
                ? "Check the form fields"
                : "Service unavailable. Please retry.",
        },
        {
          status:
            e instanceof Problem ? e.status : e instanceof ZodError ? 400 : 503,
        },
      );
    }
  };
}
