import type { NextRequest } from "next/server";
import { demoUsers, sessionSchema } from "@/lib/domain";
import { readBody, respond, success } from "@/server/http";
import { createSession, currentUser, SESSION_COOKIE, SESSION_MAX_AGE } from "@/server/session";
import { storageMode } from "@/server/services";

export function GET(request: NextRequest) {
  return respond(() => success({ user: currentUser(request), storage: storageMode(), aiEnabled: Boolean(process.env.LLM_API_KEY?.trim()) }));
}

export function POST(request: NextRequest) {
  return respond(async () => {
    const { role } = await readBody(request, sessionSchema);
    const response = success({ user: demoUsers[role], storage: storageMode(), aiEnabled: Boolean(process.env.LLM_API_KEY?.trim()) });
    response.cookies.set(SESSION_COOKIE, createSession(role), {
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return response;
  });
}
