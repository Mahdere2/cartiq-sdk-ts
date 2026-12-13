// Run with: CARTIQ_API_KEY=... npx tsx examples/lookup.ts 0012345678905
import { CartIQ } from "../src/index.js";

const cartiq = new CartIQ();
const gtin = process.argv[2] ?? "0012345678905";

const result = await cartiq.lookup({ gtin });
if (result.resolved && "sku_id" in result) {
  console.log(result.sku_id, result.title, result.decision.action);
} else if ("refusal" in result) {
  console.log("not resolved:", result.refusal, result.candidates);
}
