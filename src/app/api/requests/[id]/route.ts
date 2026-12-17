import type { NextRequest } from "next/server";
import { transitionSchema } from "@/lib/domain";
import { readBody, requestId, respond, success } from "@/server/http";
import { getRequestService } from "@/server/services";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

export function GET(request: NextRequest, { params }: Context) {
  return respond(async () => {
    const user = requireUser(request);
    const id = requestId((await params).id);
    return success(await getRequestService().get(id, user));
  });
}

export function PATCH(request: NextRequest, { params }: Context) {
  return respond(async () => {
    const user = requireUser(request);
    const id = requestId((await params).id);
    const { action } = await readBody(request, transitionSchema);
    return success(await getRequestService().transition(id, user, action));
  });
}
