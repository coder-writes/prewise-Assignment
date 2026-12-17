import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { CreateRequestInput, RequestRecord, Status } from "@/lib/domain";
import { AppError } from "@/lib/errors";
import type { RequestRepository } from "./repository";

type RequestRow = {
  id: string;
  title: string;
  description: string;
  status: Status;
  created_by: string;
  created_at: string;
  updated_at: string;
};

function toRecord(row: RequestRow): RequestRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const columns = "id,title,description,status,created_by,created_at,updated_at";

export class SupabaseRepository implements RequestRepository {
  private client: SupabaseClient;

  constructor(url: string, key: string) {
    this.client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  async list() {
    const records: RequestRecord[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await this.client.from("requests").select(columns)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + pageSize - 1);
      if (error) this.fail(error.message);
      const rows = (data ?? []) as RequestRow[];
      records.push(...rows.map(toRecord));
      if (rows.length < pageSize) return records;
    }
  }

  async find(id: string) {
    const { data, error } = await this.client.from("requests").select(columns).eq("id", id).maybeSingle();
    if (error) this.fail(error.message);
    return data ? toRecord(data as RequestRow) : null;
  }

  async create(input: CreateRequestInput, createdBy: string) {
    const { data, error } = await this.client.from("requests")
      .insert({ ...input, created_by: createdBy, status: "Draft" })
      .select(columns).single();
    if (error) this.fail(error.message);
    return toRecord(data as RequestRow);
  }

  async transition(id: string, expected: Status, target: Status) {
    const { data, error } = await this.client.from("requests")
      .update({ status: target, updated_at: new Date().toISOString() })
      .eq("id", id).eq("status", expected).select(columns).maybeSingle();
    if (error) this.fail(error.message);
    return data ? toRecord(data as RequestRow) : null;
  }

  private fail(message: string): never {
    console.error("Supabase request failed:", message);
    throw new AppError(503, "DATABASE_ERROR", "The request database is unavailable. Please try again.");
  }
}
