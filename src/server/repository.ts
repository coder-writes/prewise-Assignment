import type { CreateRequestInput, RequestRecord, Status } from "@/lib/domain";

export interface RequestRepository {
  list(): Promise<RequestRecord[]>;
  find(id: string): Promise<RequestRecord | null>;
  create(input: CreateRequestInput, createdBy: string): Promise<RequestRecord>;
  transition(id: string, expected: Status, target: Status): Promise<RequestRecord | null>;
}
