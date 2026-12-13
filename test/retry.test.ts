import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartIQError } from "../src/index.js";
import { client, json, refusal } from "./helpers.js";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

async function settle<T>(promise: Promise<T>): Promise<T | CartIQError> {
  const caught = promise.catch((e: CartIQError) => e);
  await vi.runAllTimersAsync();
  return caught;
}

describe("retries", () => {
  it.each(["jurisdiction_not_ready", "draining", "unavailable", "internal", "timeout"])(
    "retries %s (backoff) and then succeeds",
    async (code) => {
      const status = code === "internal" ? 500 : code === "timeout" ? 504 : 503;
      const { cartiq, calls } = client({}, refusal(code, status), json({ ok: true }));
      await expect(settle(cartiq.describe())).resolves.toEqual({ ok: true });
      expect(calls).toHaveLength(2);
    },
  );

  it("gives up after maxRetries and throws the last error", async () => {
    const { cartiq, calls } = client({ maxRetries: 2 }, refusal("jurisdiction_not_ready", 503));
    const e = (await settle(cartiq.describe())) as CartIQError;
    expect(e).toBeInstanceOf(CartIQError);
    expect(e.code).toBe("jurisdiction_not_ready");
    expect(e.retry).toBe("backoff");
    expect(calls).toHaveLength(3);
  });

  it("maxRetries: 0 disables retries", async () => {
    const { cartiq, calls } = client({ maxRetries: 0 }, refusal("draining", 503));
    await settle(cartiq.describe());
    expect(calls).toHaveLength(1);
  });

  it("a per-call maxRetries overrides the client's", async () => {
    const { cartiq, calls } = client({ maxRetries: 5 }, refusal("draining", 503));
    await settle(cartiq.describe({ maxRetries: 1 }));
    expect(calls).toHaveLength(2);
  });

  it("backs off exponentially between tries", async () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(1);
    const { cartiq, calls } = client({ maxRetries: 3 }, refusal("draining", 503));
    const pending = cartiq.describe().catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(499);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(2000);
    expect(calls).toHaveLength(4);
    await pending;
    random.mockRestore();
  });

  it("honours retry-after for after_header refusals", async () => {
    const { cartiq, calls } = client(
      {},
      refusal("rate_limited", 429, { "retry-after": "3" }),
      json({ ok: true }),
    );
    const pending = cartiq.describe();
    await vi.advanceTimersByTimeAsync(2999);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(calls).toHaveLength(2);
    await expect(pending).resolves.toEqual({ ok: true });
  });

  it("does not sleep past maxRetryDelayMs: throws with retryAfter instead", async () => {
    const { cartiq, calls } = client(
      { maxRetryDelayMs: 10_000 },
      refusal("app_budget_exhausted", 429, { "retry-after": "3600" }),
    );
    const e = (await settle(cartiq.describe())) as CartIQError;
    expect(e.code).toBe("app_budget_exhausted");
    expect(e.retry).toBe("after_header");
    expect(e.retryAfter).toBe(3600);
    expect(calls).toHaveLength(1);
  });

  it.each([
    ["quota_exhausted", 429],
    ["invalid_key", 401],
    ["capability_unavailable", 503],
  ] as const)("never retries %s", async (code, status) => {
    const { cartiq, calls } = client(
      { maxRetries: 5 },
      refusal(code, status, { "retry-after": "1" }),
    );
    const e = (await settle(cartiq.describe())) as CartIQError;
    expect(e.code).toBe(code);
    expect(calls).toHaveLength(1);
  });

  it("retries connection errors", async () => {
    const { cartiq, calls } = client({}, new TypeError("fetch failed"), json({ ok: true }));
    await expect(settle(cartiq.describe())).resolves.toEqual({ ok: true });
    expect(calls).toHaveLength(2);
  });

  it("an abort during the backoff wait stops retrying", async () => {
    const controller = new AbortController();
    const { cartiq, calls } = client({}, refusal("draining", 503));
    const pending = cartiq.describe({ signal: controller.signal }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(0);
    controller.abort(new Error("cancelled"));
    const e = await pending;
    expect((e as Error).message).toBe("cancelled");
    expect(calls).toHaveLength(1);
  });
});
