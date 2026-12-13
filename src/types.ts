import type { components, operations } from "./generated/openapi.js";

export type { components, operations, paths } from "./generated/openapi.js";

type Schemas = components["schemas"];
type QueryOf<Op extends keyof operations> = NonNullable<operations[Op]["parameters"]["query"]>;

// Parameters, one per tool. Generated from `spec/openapi.json`.
export type SearchParams = QueryOf<"search">;
export type MarketMapParams = QueryOf<"market_map">;
export type GapsParams = QueryOf<"gaps">;
export type ResolveParams = QueryOf<"resolve">;
export type LookupParams = QueryOf<"lookup">;
export type BrowseParams = QueryOf<"browse">;
export type ProductParams = QueryOf<"product">;
export type PositionParams = QueryOf<"position">;
export type AlternativesParams = QueryOf<"alternatives">;
export type CompareParams = QueryOf<"compare">;
export type WhyNotParams = QueryOf<"why_not">;
export type TrendParams = QueryOf<"trend">;
export type WhitespaceParams = QueryOf<"whitespace">;
export type OffersParams = QueryOf<"offers">;
export type PriceHistoryParams = QueryOf<"price_history">;
export type BrandBriefParams = QueryOf<"brand_brief">;
export type AssortmentGapParams = QueryOf<"assortment_gap">;

// Results, one per tool.
export type SearchResult = Schemas["SearchResponse"];
export type DescribeResult = Schemas["Describe"];
export type MarketMapResult = Schemas["MarketMap"];
export type GapsResult = Schemas["Gaps"];
export type ResolveResult = Schemas["Resolve"];
export type LookupResult = Schemas["Lookup"];
export type BrowseResult = Schemas["Browse"];
export type ProductResult = Schemas["Product"];
export type PositionResult = Schemas["Position"];
export type AlternativesResult = Schemas["Alternatives"];
export type CompareResult = Schemas["Compare"];
export type WhyNotResult = Schemas["WhyNot"];
export type TrendResult = Schemas["Trend"];
export type WhitespaceResult = Schemas["Whitespace"];
export type OffersResult = Schemas["Offers"];
export type PriceHistoryResult = Schemas["PriceHistory"];
export type BrandBriefResult = Schemas["BrandBrief"];
export type AssortmentGapResult = Schemas["AssortmentGap"];

// Frequently used building blocks.
export type Hit = Schemas["Hit"];
export type Decision = Schemas["Decision"];
export type Finding = Schemas["Finding"];
export type Quote = Schemas["Quote"];
export type Tool = Schemas["Tool"];
export type PriceConversion = Schemas["PriceConversion"];
export type ApiErrorBody = Schemas["Error"];

/** Every tool published under `/markets/{jurisdiction}/v1/<tool>`. */
export type ToolName =
  | "search"
  | "describe"
  | "market_map"
  | "gaps"
  | "resolve"
  | "lookup"
  | "browse"
  | "product"
  | "position"
  | "alternatives"
  | "compare"
  | "why_not"
  | "trend"
  | "whitespace"
  | "offers"
  | "price_history"
  | "brand_brief"
  | "assortment_gap";
