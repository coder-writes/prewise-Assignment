import { z } from "zod";

export const roles = ["Creator", "Reviewer"] as const;
export const statuses = ["Draft", "Submitted", "Approved", "Rejected", "Cancelled"] as const;
export const actions = ["submit", "approve", "reject", "cancel"] as const;

export type Role = (typeof roles)[number];
export type Status = (typeof statuses)[number];
export type Action = (typeof actions)[number];

export type User = {
  id: string;
  name: string;
  role: Role;
};

export const demoUsers: Record<Role, User> = {
  Creator: { id: "10000000-0000-4000-8000-000000000001", name: "Alex Morgan", role: "Creator" },
  Reviewer: { id: "10000000-0000-4000-8000-000000000002", name: "Jamie Patel", role: "Reviewer" },
};

export type RequestRecord = {
  id: string;
  title: string;
  description: string;
  status: Status;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export const createRequestSchema = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(120, "Use at most 120 characters."),
  description: z.string().trim().min(1, "Enter a description.").max(4000, "Use at most 4000 characters."),
}).strict();

export const transitionSchema = z.object({
  action: z.enum(actions),
}).strict();

export const sessionSchema = z.object({
  role: z.enum(roles),
}).strict();

export const extractionInputSchema = z.object({
  text: z.string().trim().min(10, "Enter at least 10 characters.").max(8000, "Use at most 8000 characters."),
}).strict();

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const actionLabels: Record<Action, string> = {
  submit: "Submit for review",
  approve: "Approve",
  reject: "Reject",
  cancel: "Cancel request",
};
