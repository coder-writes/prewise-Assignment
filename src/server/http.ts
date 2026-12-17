import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";

export function success<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function respond(handler: () => Promise<NextResponse> | NextResponse) {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message, ...(error.details === undefined ? {} : { details: error.details }) } },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    console.error("Unhandled API error:", error);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." } },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AppError(400, "INVALID_JSON", "Send a valid JSON request body.");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Check the supplied fields.", z.flattenError(parsed.error));
  }
  return parsed.data;
}

export function requestId(id: string) {
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Request ID must be a UUID.");
  return parsed.data;
}
