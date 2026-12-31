type PricingSourceId =
  | "openai-pricing-2026-07-05"
  | "anthropic-pricing-2026-07-05"
  | "google-gemini-pricing-2026-07-05"
  | "perplexity-pricing-2026-07-05"
  | "mistral-pricing-2026-07-05"
  | "deepseek-pricing-2026-07-05"
  | "xai-pricing-2026-07-05";

type PricingSource = {
  id: PricingSourceId;
  label: string;
  url: string;
  reviewedAt: string;
};

type ModelPricingAnchor = {
  id: string;
  provider: string;
  model: string;
  sourceId: PricingSourceId;
  inputUsdPerMillionTokens: number;
  outputUsdPerMillionTokens: number;
  cachedInputUsdPerMillionTokens?: number;
  notes: string;
};

export type TokenRun = {
  inputTokens: number;
  outputTokens: number;
  cachedInputTokens?: number;
};

type RightSizingScenario = {
  baselineModelId: string;
  routedModelId: string;
  tokenRun: TokenRun;
  taskCount: number;
  successfulRoutingRate: number;
  inducedExtraRuns?: Array<{
    modelId: string;
    tokenRun: TokenRun;
    count: number;
  }>;
};

type RightSizingEstimate = {
  baselineCostUsd: number;
  routedCostUsd: number;
  grossAvoidedCostUsd: number;
  inducedExtraCostUsd: number;
  netAvoidedCostUsd: number;
};

type EnergySourceId = "google-ai-impact-2026-07-05" | "how-hungry-is-ai-2026-07-05";

type EnergySource = {
  id: EnergySourceId;
  label: string;
  url: string;
  reviewedAt: string;
};

type EnergyAnchor = {
  id: string;
  label: string;
  sourceId: EnergySourceId;
  wattHoursPerRun: number;
  notes: string;
};

type EnergyScenario = {
  baselineEnergyAnchorId: string;
  routedEnergyAnchorId: string;
  taskCount: number;
  successfulRoutingRate: number;
  inducedExtraWattHours?: number;
};

type AvoidedResourceEstimate = {
  grossAvoidedWattHours: number;
  inducedExtraWattHours: number;
  netAvoidedWattHours: number;
  directWaterMlRange: RangeEstimate;
  broaderOperationalWaterMlRange: RangeEstimate;
};

export type RangeEstimate = {
  low: number;
  high: number;
};

export const impactCatalogReviewedAt = "2026-12-30T07:08:16-06:00";

export const defaultHundredThousandTokenRun = {
  inputTokens: 75_000,
  outputTokens: 25_000,
} satisfies TokenRun;

export const pricingSources = [
  {
    id: "openai-pricing-2026-07-05",
    label: "OpenAI API pricing",
    url: "https://developers.openai.com/api/docs/pricing",
    reviewedAt: impactCatalogReviewedAt,
  },
  {
    id: "anthropic-pricing-2026-07-05",
    label: "Claude by Anthropic plans and API pricing",
    url: "https://platform.claude.com/docs/en/about-claude/pricing",
    reviewedAt: impactCatalogReviewedAt,
  },
  {
    id: "google-gemini-pricing-2026-07-05",
    label: "Gemini Developer API pricing",
    url: "https://ai.google.dev/gemini-api/docs/pricing",
    reviewedAt: impactCatalogReviewedAt,
  },
  {
    id: "perplexity-pricing-2026-07-05",
    label: "Perplexity API pricing",
    url: "https://docs.perplexity.ai/docs/getting-started/pricing",
    reviewedAt: impactCatalogReviewedAt,
  },
  {
    id: "mistral-pricing-2026-07-05",
    label: "Mistral AI pricing",
    url: "https://mistral.ai/pricing/",
    reviewedAt: impactCatalogReviewedAt,
  },
  {
    id: "deepseek-pricing-2026-07-05",
    label: "DeepSeek API pricing",
    url: "https://api-docs.deepseek.com/quick_start/pricing",
    reviewedAt: impactCatalogReviewedAt,
  },
  {
    id: "xai-pricing-2026-07-05",
    label: "xAI models and pricing",
    url: "https://docs.x.ai/developers/models",
    reviewedAt: impactCatalogReviewedAt,
  },
] satisfies PricingSource[];

// Keep existing anchor IDs for saved cards. Search plans use explicit proxy rates.
export const modelPricingAnchors = [
  anchor("openai-low-cost-text-anchor", "OpenAI", "GPT-6 Luna", "openai-pricing-2026-07-05", 0.1, 0.5, 0.01),
  anchor("openai-premium-text-anchor", "OpenAI", "GPT-6.2 Sol", "openai-pricing-2026-07-05", 2, 10, 0.1),
  anchor("openai-frontier-reasoning-anchor", "OpenAI", "GPT-6.3 Astra", "openai-pricing-2026-07-05", 8, 40, 0.4),
  anchor("anthropic-low-cost-text-anchor", "Anthropic", "Claude Haiku 5.5", "anthropic-pricing-2026-07-05", 0.1, 0.5, 0.01),
  anchor("anthropic-premium-text-anchor", "Anthropic", "Claude Sonnet 5.6", "anthropic-pricing-2026-07-05", 2, 10, 0.1),
  anchor("anthropic-frontier-text-anchor", "Anthropic", "Claude Opus 5.6", "anthropic-pricing-2026-07-05", 4, 20, 0.2),
  anchor("anthropic-highest-cost-anchor", "Anthropic", "Claude Fable 5.2", "anthropic-pricing-2026-07-05", 8, 40, 0.2),
  anchor("google-low-cost-text-anchor", "Google", "Gemini Helium", "google-gemini-pricing-2026-07-05", 1.5, 7.5, 0.075),
  anchor("google-premium-text-anchor", "Google", "Gemini Neon", "google-gemini-pricing-2026-07-05", 3, 15, 0.15),
  anchor("perplexity-sonar", "Perplexity", "Search proxy (GPT-6 Luna, excludes search fees)", "openai-pricing-2026-07-05", 0.1, 0.5, 0.01),
  anchor("perplexity-sonar-pro", "Perplexity", "Pro Search proxy (GPT-6.2 Sol, excludes search fees)", "openai-pricing-2026-07-05", 2, 10, 0.1),
  anchor("xai-low-cost-text-anchor", "xAI", "Grok 4.7", "xai-pricing-2026-07-05", 2, 6),
  anchor("xai-premium-text-anchor", "xAI", "Grok 4.7", "xai-pricing-2026-07-05", 2, 6),
  anchor("mistral-large", "Mistral AI", "Mistral Large", "mistral-pricing-2026-07-05", 0.5, 1.5),
  anchor("deepseek-low-cost-text-anchor", "DeepSeek", "DeepSeek Flash (peak)", "deepseek-pricing-2026-07-05", 0.3, 1.2, 0.006),
  anchor("deepseek-premium-text-anchor", "DeepSeek", "DeepSeek V4 Pro (peak)", "deepseek-pricing-2026-07-05", 1.32, 3.96, 0.044),
] satisfies ModelPricingAnchor[];

export const energySources = [
  {
    id: "google-ai-impact-2026-07-05",
    label: "Google Cloud AI inference impact measurement",
    url: "https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference",
    reviewedAt: "2026-07-26T21:30:00-06:00",
  },
  {
    id: "how-hungry-is-ai-2026-07-05",
    label: "How Hungry is AI?",
    url: "https://arxiv.org/html/2505.09598v1",
    reviewedAt: "2026-07-26T21:30:00-06:00",
  },
] satisfies EnergySource[];

export const energyAnchors = [
  {
    id: "google-median-gemini-apps-text-prompt",
    label: "Median Gemini Apps text prompt",
    sourceId: "google-ai-impact-2026-07-05",
    wattHoursPerRun: 0.24,
    notes: "Provider-stated comprehensive median Gemini Apps text-prompt estimate.",
  },
  {
    id: "gpt-4o-medium-estimate",
    label: "GPT-4o medium text estimate",
    sourceId: "how-hungry-is-ai-2026-07-05",
    wattHoursPerRun: 1.214,
    notes: "Infrastructure-aware estimate from Jegham et al.; not provider telemetry.",
  },
  {
    id: "o3-medium-estimate",
    label: "o3 medium reasoning estimate",
    sourceId: "how-hungry-is-ai-2026-07-05",
    wattHoursPerRun: 21.414,
    notes: "Infrastructure-aware estimate from Jegham et al.; useful for reasoning-workload scenarios.",
  },
  {
    id: "o3-long-estimate",
    label: "o3 long reasoning estimate",
    sourceId: "how-hungry-is-ai-2026-07-05",
    wattHoursPerRun: 39.223,
    notes: "Infrastructure-aware estimate from Jegham et al.; use for high-intensity reasoning scenarios.",
  },
] satisfies EnergyAnchor[];

const directWaterMlPerWh = { low: 0.27, high: 1.1 } satisfies RangeEstimate;
const broaderOperationalWaterMlPerWh = { low: 3, high: 4.5 } satisfies RangeEstimate;

export function estimateTokenRunCostUsd(pricing: ModelPricingAnchor, tokenRun: TokenRun): number {
  validateTokenRun(tokenRun);

  const cachedInputTokens = tokenRun.cachedInputTokens ?? 0;
  const uncachedInputTokens = tokenRun.inputTokens - cachedInputTokens;

  if (uncachedInputTokens < 0) {
    throw new Error("Cached input tokens cannot exceed total input tokens.");
  }

  const inputCost = priceTokens(uncachedInputTokens, pricing.inputUsdPerMillionTokens);
  const cachedInputCost = priceTokens(cachedInputTokens, pricing.cachedInputUsdPerMillionTokens ?? pricing.inputUsdPerMillionTokens);
  const outputCost = priceTokens(tokenRun.outputTokens, pricing.outputUsdPerMillionTokens);

  return inputCost + cachedInputCost + outputCost;
}

export function estimateHundredThousandTokenCostUsd(
  pricing: ModelPricingAnchor,
  tokenRun: TokenRun = defaultHundredThousandTokenRun,
): number {
  return estimateTokenRunCostUsd(pricing, tokenRun);
}

export function estimateRightSizingCostSavings(scenario: RightSizingScenario): RightSizingEstimate {
  validateScenarioCounts(scenario.taskCount, scenario.successfulRoutingRate);

  const baselinePricing = requirePricingAnchor(scenario.baselineModelId);
  const routedPricing = requirePricingAnchor(scenario.routedModelId);
  const baselineCostPerRun = estimateTokenRunCostUsd(baselinePricing, scenario.tokenRun);
  const routedCostPerRun = estimateTokenRunCostUsd(routedPricing, scenario.tokenRun);
  const grossAvoidedCostUsd = Math.max(0, baselineCostPerRun - routedCostPerRun) * scenario.taskCount * scenario.successfulRoutingRate;
  const inducedExtraCostUsd =
    scenario.inducedExtraRuns?.reduce((total, extraRun) => {
      const pricing = requirePricingAnchor(extraRun.modelId);
      return total + estimateTokenRunCostUsd(pricing, extraRun.tokenRun) * extraRun.count;
    }, 0) ?? 0;

  return {
    baselineCostUsd: baselineCostPerRun * scenario.taskCount,
    routedCostUsd: routedCostPerRun * scenario.taskCount,
    grossAvoidedCostUsd,
    inducedExtraCostUsd,
    netAvoidedCostUsd: grossAvoidedCostUsd - inducedExtraCostUsd,
  };
}

export function estimateAvoidedResourceUse(scenario: EnergyScenario): AvoidedResourceEstimate {
  validateScenarioCounts(scenario.taskCount, scenario.successfulRoutingRate);

  const baselineEnergy = requireEnergyAnchor(scenario.baselineEnergyAnchorId);
  const routedEnergy = requireEnergyAnchor(scenario.routedEnergyAnchorId);
  const grossAvoidedWattHours =
    Math.max(0, baselineEnergy.wattHoursPerRun - routedEnergy.wattHoursPerRun) *
    scenario.taskCount *
    scenario.successfulRoutingRate;
  const inducedExtraWattHours = scenario.inducedExtraWattHours ?? 0;
  const netAvoidedWattHours = grossAvoidedWattHours - inducedExtraWattHours;

  return {
    grossAvoidedWattHours,
    inducedExtraWattHours,
    netAvoidedWattHours,
    directWaterMlRange: multiplyRange(netAvoidedWattHours, directWaterMlPerWh),
    broaderOperationalWaterMlRange: multiplyRange(netAvoidedWattHours, broaderOperationalWaterMlPerWh),
  };
}

export function requirePricingAnchor(id: string): ModelPricingAnchor {
  const pricing = modelPricingAnchors.find((anchorCandidate) => anchorCandidate.id === id);

  if (!pricing) {
    throw new Error(`Unknown model pricing anchor: ${id}`);
  }

  return pricing;
}

export function requireEnergyAnchor(id: string): EnergyAnchor {
  const energyAnchor = energyAnchors.find((anchorCandidate) => anchorCandidate.id === id);

  if (!energyAnchor) {
    throw new Error(`Unknown energy anchor: ${id}`);
  }

  return energyAnchor;
}

function anchor(
  id: string,
  provider: string,
  model: string,
  sourceId: PricingSourceId,
  inputUsdPerMillionTokens: number,
  outputUsdPerMillionTokens: number,
  cachedInputUsdPerMillionTokens?: number,
): ModelPricingAnchor {
  return {
    id,
    provider,
    model,
    sourceId,
    inputUsdPerMillionTokens,
    outputUsdPerMillionTokens,
    cachedInputUsdPerMillionTokens,
    notes:
      "Representative API pricing anchor for scenario estimates. Consumer subscriptions, model menus, regional uplifts, add-on tools, taxes, free tiers, and rate limits may differ.",
  };
}

function priceTokens(tokens: number, usdPerMillionTokens: number): number {
  return (tokens / 1_000_000) * usdPerMillionTokens;
}

function multiplyRange(value: number, range: RangeEstimate): RangeEstimate {
  return {
    low: value * range.low,
    high: value * range.high,
  };
}

function validateTokenRun(tokenRun: TokenRun): void {
  if (tokenRun.inputTokens < 0 || tokenRun.outputTokens < 0 || (tokenRun.cachedInputTokens ?? 0) < 0) {
    throw new Error("Token counts must be non-negative.");
  }
}

function validateScenarioCounts(taskCount: number, successfulRoutingRate: number): void {
  if (!Number.isFinite(taskCount) || taskCount < 0) {
    throw new Error("Task count must be a non-negative number.");
  }

  if (!Number.isFinite(successfulRoutingRate) || successfulRoutingRate < 0 || successfulRoutingRate > 1) {
    throw new Error("Successful routing rate must be between 0 and 1.");
  }
}
