import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type CartIQ, VERSION } from "../src/index.js";
import { client } from "./helpers.js";

interface Param {
  name: string;
  in: string;
  required?: boolean;
  schema: { type?: string };
}

const spec = JSON.parse(readFileSync(new URL("../spec/openapi.json", import.meta.url), "utf8"));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const PREFIX = "/markets/{jurisdiction}/v1/";

const tools = Object.entries(spec.paths as Record<string, { get?: { parameters?: Param[] } }>)
  .filter(([path]) => path.startsWith(PREFIX))
  .map(([path, item]) => ({ tool: path.slice(PREFIX.length), params: item.get?.parameters ?? [] }));

const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function dummyArgs(params: Param[]): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  for (const p of params) {
    if (p.in !== "query" || !p.required) continue;
    args[p.name] = p.schema.type === "array" ? ["a", "b"] : "x";
  }
  return args;
}

describe("spec coverage", () => {
  it("finds the tool paths", () => {
    expect(tools.length).toBeGreaterThanOrEqual(18);
  });

  it.each(tools)("$tool has a client method that calls its path", async ({ tool, params }) => {
    const method = camel(tool) as keyof CartIQ;
    const { cartiq, calls } = client();
    expect(typeof cartiq[method], `CartIQ.${String(method)} is missing`).toBe("function");
    const fn = cartiq[method] as unknown as (...a: unknown[]) => Promise<unknown>;
    const hasQuery = params.some((p) => p.in === "query");
    await (hasQuery ? fn.call(cartiq, dummyArgs(params)) : fn.call(cartiq));
    expect(calls[0]!.url.pathname).toBe(`/markets/sg/v1/${tool}`);
    for (const p of params.filter((p) => p.in === "query" && p.required)) {
      expect(calls[0]!.url.searchParams.has(p.name), `${tool} sends ${p.name}`).toBe(true);
    }
  });

  it("only uses the production server", () => {
    expect(spec.servers).toEqual([{ description: "production", url: "https://serve.cartiq.net" }]);
  });

  it("VERSION matches package.json", () => {
    expect(VERSION).toBe(pkg.version);
  });
});
