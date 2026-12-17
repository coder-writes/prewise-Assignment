import type { NextRequest } from "next/server";
import { extractionInputSchema } from "@/lib/domain";
import { AppError } from "@/lib/errors";
import { extractRequest } from "@/server/extraction";
import { readBody, respond, success } from "@/server/http";
import { requireUser } from "@/server/session";

export const maxDuration = 45;

export function POST(request: NextRequest) {
  return respond(async () => {
    const user = requireUser(request);
    if (user.role !== "Creator") {
      throw new AppError(403, "FORBIDDEN", "Only creators can extract request details.");
    }
    const { text } = await readBody(request, extractionInputSchema);
    return success(await extractRequest(text));
  });
}
