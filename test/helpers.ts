import { CartIQ, type CartIQOptions } from "../src/index.js";

export interface Call {
  url: URL;
  init: RequestInit;
  headers: Headers;
}

export type Reply = Response | Error | (() => Response | Promise<Response>);

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

export function refusal(
  code: string,
  status: number,
  headers: Record<string, string> = {},
): Response {
  return json({ code, error: `refused: ${code}` }, status, headers);
}

/** A fetch that answers from a queue and records every call. */
export function mockFetch(...replies: Reply[]) {
  const calls: Call[] = [];
  const queue = [...replies];
  const fn = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    calls.push({ url: new URL(String(input)), init, headers: new Headers(init.headers) });
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next === undefined) throw new Error("mockFetch: no reply queued");
    if (next instanceof Error) throw next;
    if (typeof next === "function") return next();
    return next.clone();
  };
  return { fetch: fn as typeof fetch, calls };
}

export function client(options: CartIQOptions = {}, ...replies: Reply[]) {
  const mock = mockFetch(...(replies.length ? replies : [json({})]));
  const cartiq = new CartIQ({
    apiKey: "test-key",
    market: "sg",
    baseUrl: "https://api.example.com",
    ...options,
    fetch: mock.fetch,
  });
  return { cartiq, calls: mock.calls };
}
