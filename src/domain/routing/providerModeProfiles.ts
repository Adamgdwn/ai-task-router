import type { EverydayToolAccountId } from "../defaults/everydayToolCatalog";

type ProviderGuidanceLabels = {
  minimumModelLabel: string;
  promptBuilderModelLabel: string;
  executionModelLabel: string;
  upgradeModelLabel: string;
};

export function chatGptGuidanceLabels(accountId: EverydayToolAccountId): ProviderGuidanceLabels {
  const luna = accountId === "basic" || accountId === "go";
  const instant = luna ? "GPT-6 Luna on Instant" : "ChatGPT Instant";
  const thinking = luna
    ? "the highest GPT-6 Luna thinking level your picker offers"
    : accountId === "plus" ? "ChatGPT High when available" : "ChatGPT Extra High when available";
  return {
    minimumModelLabel: instant,
    promptBuilderModelLabel: `${thinking} for the master prompt`,
    executionModelLabel: `${instant} after the master prompt is clear`,
    upgradeModelLabel: "a higher thinking level in your picker, or a human reviewer if you are at the limit",
  };
}

export function claudeGuidanceLabels(accountId: EverydayToolAccountId): ProviderGuidanceLabels {
  const high = ["max-5x", "max-20x", "team", "enterprise"].includes(accountId);
  return {
    minimumModelLabel: "Claude Haiku 5.5 or the fastest available Claude model",
    promptBuilderModelLabel: high
      ? "Claude Opus 5.6 if available for the master prompt"
      : "Claude Sonnet 5.6 if available for the master prompt",
    executionModelLabel: "Claude Haiku 5.5 or the fastest available Claude model after the prompt is clear",
    upgradeModelLabel: "Claude Opus 5.6 or the strongest reasoning model in your picker",
  };
}

export function geminiGuidanceLabels(accountId: EverydayToolAccountId): ProviderGuidanceLabels {
  const advanced = ["google-ai-pro", "google-ai-ultra", "team", "enterprise"].includes(accountId);
  return {
    minimumModelLabel: "Gemini Auto or Helium",
    promptBuilderModelLabel: advanced ? "Gemini Neon if available for the master prompt" : "Gemini Helium with thinking for the master prompt",
    executionModelLabel: "Gemini Auto or Helium after the prompt is clear",
    upgradeModelLabel: "Gemini Neon if available, or the highest thinking level in your picker",
  };
}

export function perplexityGuidanceLabels(accountId: EverydayToolAccountId): ProviderGuidanceLabels {
  const paid = ["pro", "max", "enterprise-pro", "enterprise-max"].includes(accountId);
  return {
    minimumModelLabel: "Perplexity Search for evidence checks",
    promptBuilderModelLabel: paid ? "Perplexity Pro Search for source checks"
      : "Perplexity Search for source checks",
    executionModelLabel: "Perplexity Search for evidence checks",
    upgradeModelLabel: "Perplexity Research if available, then verify the original sources yourself",
  };
}

export function grokGuidanceLabels(accountId: EverydayToolAccountId): ProviderGuidanceLabels {
  const model = accountId === "basic" ? "the available Grok model" : "Grok 4.7";
  return {
    minimumModelLabel: model,
    promptBuilderModelLabel: `${model} with higher reasoning if available for the master prompt`,
    executionModelLabel: `${model} with low reasoning after the prompt is clear`,
    upgradeModelLabel: "Grok 4.7 with higher reasoning where available",
  };
}
