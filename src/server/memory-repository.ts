import { randomUUID } from "node:crypto";
import { demoUsers, type CreateRequestInput, type RequestRecord, type Status } from "@/lib/domain";
import type { RequestRepository } from "./repository";

const sampleRequests: Array<{ title: string; description: string; status: Status; daysAgo: number }> = [
  { title: "Purchase design software", description: "Request approval for an annual design software subscription for the product team.", status: "Draft", daysAgo: 0 },
  { title: "Upgrade meeting room equipment", description: "Replace the existing conference room microphone and camera to improve remote meetings.", status: "Submitted", daysAgo: 1 },
  { title: "Customer research workshop", description: "Allocate a budget for a customer interviews workshop and participant incentives.", status: "Submitted", daysAgo: 2 },
  { title: "Developer conference attendance", description: "Request registration approval for the engineering team to attend the annual developer conference.", status: "Approved", daysAgo: 3 },
  { title: "Additional cloud storage", description: "Increase shared storage capacity for archived project files.", status: "Rejected", daysAgo: 4 },
  { title: "Office supplies order", description: "Order additional notebooks and stationery for the team.", status: "Cancelled", daysAgo: 5 },
];

function seedRecords(): RequestRecord[] {
  return sampleRequests.map((sample, index) => {
    const timestamp = new Date(Date.now() - sample.daysAgo * 86400000).toISOString();
    return {
      id: `20000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      title: sample.title,
      description: sample.description,
      status: sample.status,
      createdBy: demoUsers.Creator.id,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  });
}

export class MemoryRepository implements RequestRepository {
  private records: Map<string, RequestRecord>;

  constructor(initial: RequestRecord[] = seedRecords()) {
    this.records = new Map(initial.map((record) => [record.id, { ...record }]));
  }

  async list() {
    return Array.from(this.records.values(), (record) => ({ ...record }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async find(id: string) {
    const record = this.records.get(id);
    return record ? { ...record } : null;
  }

  async create(input: CreateRequestInput, createdBy: string) {
    const timestamp = new Date().toISOString();
    const record: RequestRecord = {
      ...input, id: randomUUID(), status: "Draft", createdBy, createdAt: timestamp, updatedAt: timestamp,
    };
    this.records.set(record.id, record);
    return { ...record };
  }

  async transition(id: string, expected: Status, target: Status) {
    const record = this.records.get(id);
    if (!record || record.status !== expected) return null;
    const updated = { ...record, status: target, updatedAt: new Date().toISOString() };
    this.records.set(id, updated);
    return { ...updated };
  }
}
