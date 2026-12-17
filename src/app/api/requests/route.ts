import type { NextRequest } from "next/server";
import { createRequestSchema } from "@/lib/domain";
import { readBody, respond, success } from "@/server/http";
import { getRequestService } from "@/server/services";
import { requireUser } from "@/server/session";

export function GET(request: NextRequest) {
  return respond(async () => {
    const user = requireUser(request);
    return success(await getRequestService().list(user));
  });
}

export function POST(request: NextRequest) {
  return respond(async () => {
    const user = requireUser(request);
    const input = await readBody(request, createRequestSchema);
    return success(await getRequestService().create(input, user), 201);
  });
}
