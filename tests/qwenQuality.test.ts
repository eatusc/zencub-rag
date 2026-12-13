import { describe, expect, it } from "vitest";
import { qwenOutputCheck, reportQwenQuality } from "@/lib/answerProviders";

// Local Qwen quality alarm (agent-library qwen-quality.py, bd al-n18).
describe("qwenOutputCheck", () => {
  it("accepts a JSON answer, fenced or after a think block", () => {
    expect(qwenOutputCheck('{"answer":"Pin the far hip.","video_ids":["v1"]}', "stop").ok).toBe(true);
    expect(qwenOutputCheck('<think>x</think>```json\n{"answer":"a"}\n```', "stop").ok).toBe(true);
  });
  it("flags invalid JSON, prose, empty and truncated answers", () => {
    expect(qwenOutputCheck('{"answer": "cut off', "stop")).toMatchObject({ ok: false });
    expect(qwenOutputCheck('{"answer": nope}', "stop").reason).toMatch(/^invalid JSON/);
    expect(qwenOutputCheck("Sure, here is how to do a knee cut.", "stop").reason).toBe("no JSON object in the answer");
    expect(qwenOutputCheck("   ", "stop").reason).toBe("empty answer");
    expect(qwenOutputCheck('{"answer":"a"}', "length").reason).toBe("answer hit the token cap (truncated)");
  });
});

describe("reportQwenQuality", () => {
  it("never spawns the pager under vitest", () => {
    expect(process.env.VITEST).toBeTruthy();
    expect(() => reportQwenQuality(false, 1, "invalid JSON", "{")).not.toThrow();
  });
});
