import type { Action, CreateRequestInput, User } from "@/lib/domain";
import { AppError } from "@/lib/errors";
import { canView, validateTransition } from "@/lib/workflow";
import type { RequestRepository } from "./repository";

export class RequestService {
  constructor(private readonly repository: RequestRepository) {}

  async list(user: User) {
    const records = await this.repository.list();
    return records.filter((record) => canView(record, user));
  }

  async get(id: string, user: User) {
    const record = await this.repository.find(id);
    if (!record || !canView(record, user)) {
      throw new AppError(404, "NOT_FOUND", "Request could not be found.");
    }
    return record;
  }

  async create(input: CreateRequestInput, user: User) {
    if (user.role !== "Creator") {
      throw new AppError(403, "FORBIDDEN", "Only creators can create requests.");
    }
    return this.repository.create(input, user.id);
  }

  async transition(id: string, user: User, action: Action) {
    const record = await this.repository.find(id);
    if (!record) {
      throw new AppError(404, "NOT_FOUND", "Request could not be found.");
    }
    const target = validateTransition(record, user, action);
    const updated = await this.repository.transition(id, record.status, target);
    if (!updated) {
      throw new AppError(409, "CONFLICT", "The request changed. Refresh and try again.");
    }
    return updated;
  }
}
