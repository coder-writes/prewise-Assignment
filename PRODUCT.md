# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

An assessment evaluator trying both the Creator and Reviewer roles. The experience should feel like a real workplace request-management tool.

## Product Purpose

RequestFlow helps people manage requests from creation through a review decision. A successful demonstration allows the evaluator to create a draft, submit it, switch roles and approve or reject it without needing additional setup.

## Positioning

The application combines a controlled request lifecycle with server-validated role permissions and structured extraction of request details from notes.

## Operating Context

Creators browse their own requests, create drafts manually or with optional AI assistance, submit drafts and cancel active requests. Reviewers access submitted requests and make decisions. The request register and selected request's details are the primary working areas.

## Capabilities and Constraints

- Next.js, TypeScript, Zod and Supabase, with an in-memory local demonstration mode.
- Five states: Draft, Submitted, Approved, Rejected and Cancelled. The server enforces the allowed state transitions.
- Predefined demo Creator and Reviewer identities with signed sessions.
- Search, status filtering, date sorting, request details, optional LLM extraction, and responsive views.
- No organization, account management, analytics history, or notification capability has been specified.

## Brand Commitments

RequestFlow is the existing product name.

## Evidence on Hand

The existing application, seeded requests in `supabase/seed.sql`, workflow tests and source code, plus the assignment README.

## Product Principles

- Make the current state and permitted actions easy to recognize.
- Keep primary operational information together so review decisions require minimal navigation.
- Use real request data for dashboard statistics.
- Ensure both demo roles and all valid workflow actions remain easy to demonstrate.
