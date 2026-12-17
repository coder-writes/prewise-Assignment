# RequestFlow

RequestFlow is a small request management application built for the Prewise Digital full-stack assessment. A Creator prepares requests and submits them for review. A Reviewer makes approval or rejection decisions. The server controls permissions, validates every payload, and enforces the workflow.

- [Live deployment](https://prewise-assignment-seven.vercel.app)
- [Screen-recorded demo walkthrough](https://github.com/coder-writes/prewise-Assignment/releases/tag/v1.1.0)

## Quick start

Requires Node.js 22 or newer and npm.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app runs with seeded in-memory storage and two demo identities by default. Use the role switch in the header to try both dashboards. Manual request creation works without external services.

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

The tests cover validation, the complete role/status/action matrix, ownership, visibility, concurrent transitions, signed sessions, and structured extraction error handling.

## Workflow

| Starting status | Action | Role | Result |
| --- | --- | --- | --- |
| Draft | Submit | Creator (owner) | Submitted |
| Draft | Cancel | Creator (owner) | Cancelled |
| Submitted | Approve | Reviewer | Approved |
| Submitted | Reject | Reviewer | Rejected |
| Submitted | Cancel | Creator (owner) | Cancelled |

Approved, Rejected, and Cancelled are terminal. The PRD says Creators can cancel before approval. This implementation treats Draft and Submitted as active requests and rejection as a final decision.

Creators see their own requests. Reviewers see requests outside the draft state. For an interactive demo, the app provides one predefined identity per role. A signed, HTTP-only cookie identifies the current demo user. The server derives the actor and role from that cookie on every request. The demo role switch deliberately grants access to both sample identities for evaluation. A production organization would replace the demo session issuer with an authenticated user identity (for example, Supabase Auth).

## Environment variables

Copy `.env.example` to `.env.local` and configure the integrations you want. The file is ignored by Git. On Vercel, configure the same variables in the project settings.

| Variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-side secret/service-role key. Required with the project URL. |
| `SESSION_SECRET` | Random string, at least 32 characters. Required on Vercel. |
| `LLM_PROVIDER` | `gemini` (default), `openai`, or `compatible`. |
| `LLM_API_KEY` | API key for the selected provider. |
| `LLM_MODEL` | Model ID. Overrides the provider preset. Required for `compatible`. |
| `LLM_BASE_URL` | OpenAI-compatible API base URL, including its version path. Required for `compatible`. |
| `LLM_RESPONSE_FORMAT` | `json_schema` (default) or `json_object` for a provider with JSON mode only. |

Generate a session secret using:

```bash
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

### Supabase setup

1. Create a Supabase project.
2. In its SQL Editor, execute [the initial migration](supabase/migrations/001_initial.sql).
3. Optionally execute [the seed script](supabase/seed.sql) to populate six sample requests.
4. Set the project URL and server-side service key in `.env.local`.
5. Restart the application. The register footer displays **Supabase connected** when the persistent repository is selected.

The migration defines users and requests, constraints, foreign keys, and indexes. Row-level security is enabled. Only the server's service role can access the tables. The request service validates transitions and the repository uses a conditional update on the previous status to prevent competing transitions from succeeding together.

If both Supabase variables are absent, the app uses a process-local repository. Its sample records and changes reset when the server restarts. Set both variables for persistent deployments.

### Structured LLM extraction

The Creator can choose **Draft with AI** in the request form, paste unstructured request notes, and extract a title and description. The fields remain editable before saving a Draft.

The extraction endpoint uses a provider's Chat Completions API with a JSON Schema response format. Every result is independently parsed and validated with the same Zod schema used for manual creation. Output never assigns the owner or workflow status. Invalid, incomplete, rate-limited, or unavailable responses return structured errors.

Provider examples:

```dotenv
# Google Gemini (OpenAI-compatible API)
LLM_PROVIDER=gemini
LLM_API_KEY=your-gemini-key
# The default model is gemini-3.5-flash-lite. Override with a model enabled for your key.
LLM_MODEL=gemini-3.5-flash-lite

# OpenAI
# LLM_PROVIDER=openai
# LLM_API_KEY=your-openai-key
# LLM_MODEL=gpt-4o-mini

# Another provider with an OpenAI-compatible Chat Completions endpoint
# LLM_PROVIDER=compatible
# LLM_API_KEY=your-provider-key
# LLM_BASE_URL=https://provider.example/v1
# LLM_MODEL=your-model-id
# LLM_RESPONSE_FORMAT=json_schema
```

If the chosen model provides ordinary JSON mode, set `LLM_RESPONSE_FORMAT=json_object`. Zod still enforces the extraction contract.

## API reference

All successful responses use `{ "data": ... }`. Errors use `{ "error": { "code": "...", "message": "...", "details": ... } }`, with details when available.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/session` | Get the current demo session and integration configuration. |
| POST | `/api/session` | Select a demo role with `{ "role": "Creator" }` or `Reviewer`. Sets the session cookie. |
| GET | `/api/requests` | List requests visible to the current role. |
| POST | `/api/requests` | Create a draft using title and description. Creator only. |
| GET | `/api/requests/:id` | Retrieve a request by UUID. |
| PATCH | `/api/requests/:id` | Perform `submit`, `approve`, `reject`, or `cancel`. |
| POST | `/api/extract` | Extract draft fields from `{ "text": "..." }`. Creator only. |

Example sequence, using a cookie jar to retain the trusted demo session:

```bash
curl -c cookies.txt -H "Content-Type: application/json" \
  -d '{"role":"Creator"}' http://localhost:3000/api/session

curl -b cookies.txt -H "Content-Type: application/json" \
  -d '{"title":"Training budget","description":"Request approval for a team workshop."}' \
  http://localhost:3000/api/requests

curl -b cookies.txt -X PATCH -H "Content-Type: application/json" \
  -d '{"action":"submit"}' http://localhost:3000/api/requests/<request-id>
```

HTTP 201 indicates creation, 400 indicates malformed or invalid input, 401 indicates a missing or invalid session, 403 indicates a role or ownership violation, 404 indicates a missing or hidden record, and 409 indicates an invalid or concurrent transition. Integration failures return 502 or 503, and upstream rate limits return 429.

## Architecture

```text
src/app/                  Next.js App Router pages and route handlers
src/components/           Responsive Creator and Reviewer dashboard
src/lib/domain.ts         Shared entity types and Zod schemas
src/lib/workflow.ts       Centralized state-machine and role checks
src/server/request-service.ts
                          Request business logic and visibility
src/server/repository.ts  Interface for in-memory and Supabase adapters
src/server/session.ts     Signed demo session management
src/server/extraction.ts  Provider configuration and validated LLM extraction
supabase/                 Database migration and optional seeds
tests/                    Workflow and session tests
```

API handlers are thin: read the session, validate the input, call the service, and return a consistent response. The workflow module is independent of either storage adapter. Both the UI and the server reference the same transition rules. Only the server can execute the mutation.

## UI design

[DESIGN.md](DESIGN.md) records the visual tokens, register layout, and component rules. [PRODUCT.md](PRODUCT.md) records the confirmed audience, workflows, and constraints.

For future UI changes, install Impeccable's project-local design skill and configure its checks:

```bash
npx impeccable@4.13.16 install --providers=codex --scope=project --yes
npx impeccable@4.13.16 hooks on
```

In Codex, approve the two Impeccable hooks in Settings → Hooks if prompted.

## Deployment

1. Push the repository to GitHub.
2. Import the repository in Vercel and select the Next.js framework preset.
3. Apply the Supabase migration and configure the environment variables above in Vercel's production environment.
4. Deploy and open the generated URL. Confirm the demo role switch, create/submit/review flow, and AI extraction.

Documentation: [Next.js](https://nextjs.org/docs), [Supabase](https://supabase.com/docs), [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai), [OpenAI structured outputs](https://platform.openai.com/docs/guides/structured-outputs).
