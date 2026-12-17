import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../src/lib/errors";
import { extractRequest } from "../src/server/extraction";

test("extracts structured draft fields and rejects invalid model output", async (context) => {
  const originalEnv = process.env;
  process.env = {
    ...originalEnv,
    LLM_PROVIDER: "compatible",
    LLM_API_KEY: "test-key",
    LLM_BASE_URL: "https://example.test/v1",
    LLM_MODEL: "test-model",
    LLM_RESPONSE_FORMAT: "json_schema",
  };
  context.after(() => { process.env = originalEnv; });

  const fields = { title: "Team training", description: "Request funding for a TypeScript workshop." };
  const provider = context.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, "https://example.test/v1/chat/completions");
    const payload = JSON.parse(String(options.body));
    assert.equal(payload.model, "test-model");
    assert.equal(payload.response_format.type, "json_schema");
    assert.deepEqual(payload.response_format.json_schema.schema.required, ["title", "description"]);
    return Response.json({ choices: [{ message: { content: JSON.stringify(fields) } }] });
  });
  assert.deepEqual(await extractRequest("Please fund a TypeScript workshop for our team."), fields);

  provider.mock.mockImplementation(async () => Response.json({
    choices: [{ message: { content: JSON.stringify({ ...fields, status: "Approved" }) } }],
  }));
  await assert.rejects(extractRequest("An invalid model result"), (error: AppError) => error.code === "AI_INVALID_RESPONSE");

  provider.mock.mockImplementation(async () => Response.json({}, { status: 429 }));
  await assert.rejects(extractRequest("A rate-limited request"), (error: AppError) => error.status === 429);
});
