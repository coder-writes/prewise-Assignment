import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { demoUsers, roles, type Role, type User } from "@/lib/domain";
import { AppError } from "@/lib/errors";
import type { NextRequest } from "next/server";

export const SESSION_COOKIE = "requestflow_session";
export const SESSION_MAX_AGE = 60 * 60 * 24;

const state = globalThis as typeof globalThis & { requestflowSessionSecret?: string };

function secret() {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  if (configured || process.env.VERCEL) {
    throw new AppError(503, "SESSION_CONFIGURATION", "Configure a session secret of at least 32 characters.");
  }
  state.requestflowSessionSecret ??= randomBytes(32).toString("hex");
  return state.requestflowSessionSecret;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSession(role: Role) {
  const payload = Buffer.from(JSON.stringify({ role, expires: Date.now() + SESSION_MAX_AGE * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readSession(token: string | undefined): User | null {
  if (!token) return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!roles.includes(parsed.role) || typeof parsed.expires !== "number" || parsed.expires <= Date.now()) return null;
    return demoUsers[parsed.role as Role];
  } catch {
    return null;
  }
}

export function currentUser(request: NextRequest) {
  return readSession(request.cookies.get(SESSION_COOKIE)?.value);
}

export function requireUser(request: NextRequest) {
  const user = currentUser(request);
  if (!user) throw new AppError(401, "UNAUTHENTICATED", "Select a demo role to continue.");
  return user;
}
