import { AppError } from "@/lib/errors";
import { MemoryRepository } from "./memory-repository";
import { SupabaseRepository } from "./supabase-repository";
import { RequestService } from "./request-service";

const state = globalThis as typeof globalThis & { requestflowMemory?: MemoryRepository };

export function storageMode() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (Boolean(url) !== Boolean(key)) {
    throw new AppError(503, "DATABASE_CONFIGURATION", "Both Supabase environment variables must be configured.");
  }
  return url && key ? "supabase" : "memory";
}

export function getRequestService() {
  if (storageMode() === "supabase") {
    return new RequestService(new SupabaseRepository(
      process.env.SUPABASE_URL!.trim(), process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
    ));
  }
  state.requestflowMemory ??= new MemoryRepository();
  return new RequestService(state.requestflowMemory);
}
