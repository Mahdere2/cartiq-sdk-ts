// Run with: CARTIQ_API_KEY=... npx tsx examples/quickstart.ts
import { CartIQ, CartIQError } from "../src/index.js";

const cartiq = new CartIQ(); // reads CARTIQ_API_KEY, CARTIQ_MARKET (default "sg")

async function main() {
  try {
    const grammar = await cartiq.describe();
    console.log("hard facets:", grammar.hard_facets.join(", "));

    const { hits, exhaustive } = await cartiq.search({ q: "usb-c charger 65w", limit: 5 });
    for (const hit of hits) console.log(hit.sku_id, hit.title, hit.price_minor);
    console.log("ordering is a true sort:", exhaustive);

    const first = hits[0];
    if (first) {
      const offers = await cartiq.offers({ sku_id: first.sku_id });
      console.log("cheapest:", offers.cheapest, offers.price_currency);
    }
  } catch (err) {
    if (err instanceof CartIQError) {
      console.error(`${err.code} (${err.status}, retry: ${err.retry}) request ${err.requestId}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
