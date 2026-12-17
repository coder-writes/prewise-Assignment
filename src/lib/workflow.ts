import type { Action, RequestRecord, Role, Status, User } from "./domain";
import { AppError } from "./errors";

const transitions: Record<Action, { role: Role; from: readonly Status[]; to: Status }> = {
  submit: { role: "Creator", from: ["Draft"], to: "Submitted" },
  approve: { role: "Reviewer", from: ["Submitted"], to: "Approved" },
  reject: { role: "Reviewer", from: ["Submitted"], to: "Rejected" },
  cancel: { role: "Creator", from: ["Draft", "Submitted"], to: "Cancelled" },
};

export function canView(request: RequestRecord, user: User): boolean {
  return user.role === "Creator" ? request.createdBy === user.id : request.status !== "Draft";
}

export function validateTransition(request: RequestRecord, user: User, action: Action): Status {
  const rule = transitions[action];
  if (user.role !== rule.role) {
    throw new AppError(403, "FORBIDDEN", `Only a ${rule.role.toLowerCase()} can ${action} requests.`);
  }
  if (user.role === "Creator" && request.createdBy !== user.id) {
    throw new AppError(403, "FORBIDDEN", "You can only change requests you created.");
  }
  if (!rule.from.includes(request.status)) {
    throw new AppError(409, "INVALID_TRANSITION", `Cannot ${action} a request with status ${request.status}.`, {
      currentStatus: request.status,
      allowedStatuses: rule.from,
    });
  }
  return rule.to;
}

export function availableActions(request: RequestRecord, user: User): Action[] {
  return (Object.keys(transitions) as Action[]).filter((action) => {
    const rule = transitions[action];
    return user.role === rule.role
      && (user.role !== "Creator" || request.createdBy === user.id)
      && rule.from.includes(request.status);
  });
}
