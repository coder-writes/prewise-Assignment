import assert from "node:assert/strict";
import { test } from "node:test";
import { actions, createRequestSchema, demoUsers, statuses, type Action, type Role } from "../src/lib/domain";
import { AppError } from "../src/lib/errors";
import { availableActions, validateTransition } from "../src/lib/workflow";
import { MemoryRepository } from "../src/server/memory-repository";
import { RequestService } from "../src/server/request-service";
import { createSession, readSession } from "../src/server/session";

const creator = demoUsers.Creator;
const reviewer = demoUsers.Reviewer;

test("required fields are trimmed and unexpected fields rejected", () => {
  assert.deepEqual(createRequestSchema.parse({ title: "  New request ", description: " Details " }), {
    title: "New request", description: "Details",
  });
  assert.equal(createRequestSchema.safeParse({ title: "", description: " " }).success, false);
  assert.equal(createRequestSchema.safeParse({ title: "A", description: "B", status: "Approved" }).success, false);
});

test("all role, state and action combinations enforce the workflow", async () => {
  const record = await new MemoryRepository([]).create({ title: "Request", description: "Details" }, creator.id);
  const allowed: Record<string, string> = {
    "Creator/Draft/submit": "Submitted",
    "Creator/Draft/cancel": "Cancelled",
    "Creator/Submitted/cancel": "Cancelled",
    "Reviewer/Submitted/approve": "Approved",
    "Reviewer/Submitted/reject": "Rejected",
  };
  for (const role of ["Creator", "Reviewer"] as Role[]) {
    for (const status of statuses) {
      for (const action of actions as readonly Action[]) {
        const request = { ...record, status };
        const expected = allowed[`${role}/${status}/${action}`];
        if (expected) {
          assert.equal(validateTransition(request, demoUsers[role], action), expected);
          assert.ok(availableActions(request, demoUsers[role]).includes(action));
        } else {
          assert.throws(() => validateTransition(request, demoUsers[role], action), AppError);
          assert.ok(!availableActions(request, demoUsers[role]).includes(action));
        }
      }
    }
  }
});

test("creation, visibility, ownership and review are enforced by the service", async () => {
  const service = new RequestService(new MemoryRepository([]));
  const input = { title: "Conference", description: "Travel approval" };
  await assert.rejects(service.create(input, reviewer), (error: AppError) => error.status === 403);
  const draft = await service.create(input, creator);
  assert.equal(draft.status, "Draft");
  assert.equal(draft.createdBy, creator.id);
  assert.deepEqual(await service.list(reviewer), []);
  const otherCreator = { ...creator, id: "99999999-9999-4999-8999-999999999999" };
  await assert.rejects(service.transition(draft.id, otherCreator, "submit"), (error: AppError) => error.status === 403);
  const submitted = await service.transition(draft.id, creator, "submit");
  assert.equal(submitted.status, "Submitted");
  assert.equal((await service.get(draft.id, reviewer)).id, draft.id);
  await assert.rejects(service.transition(draft.id, creator, "approve"), (error: AppError) => error.status === 403);
  const approved = await service.transition(draft.id, reviewer, "approve");
  assert.equal(approved.status, "Approved");
  await assert.rejects(service.transition(draft.id, creator, "cancel"), (error: AppError) => error.status === 409);
});

test("competing transitions have a single winner", async () => {
  const service = new RequestService(new MemoryRepository([]));
  const draft = await service.create({ title: "Request", description: "Details" }, creator);
  await service.transition(draft.id, creator, "submit");
  const results = await Promise.allSettled([
    service.transition(draft.id, reviewer, "approve"),
    service.transition(draft.id, creator, "cancel"),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  const failure = results.find((result) => result.status === "rejected");
  assert.equal(failure?.reason.status, 409);
});

test("signed sessions reject tampered cookies", () => {
  const token = createSession("Reviewer");
  assert.deepEqual(readSession(token), reviewer);
  assert.equal(readSession(token + "x"), null);
  assert.equal(readSession(undefined), null);
});
