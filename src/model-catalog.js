/**
 * Pure model catalog shared by routing, format conversion, and API discovery.
 * Keep this module free of filesystem/network dependencies.
 */

export const DEFAULT_OPENAI_MODEL = 'gpt-5.6-terra';

/** GPT-6 Astra reasoning effort values accepted by the Codex Responses API. */
export const GPT_6_ASTRA_REASONING_LEVELS = Object.freeze([
  'light',
  'medium',
  'high',
  'extra_high',
  'ultra'
]);

export const GPT_6_ASTRA_DEFAULT_REASONING_LEVEL = 'medium';

export const OPENAI_MODEL_IDS = Object.freeze([
  'gpt-6-astra',
  'gpt-5.6-sol',
  'gpt-5.6-terra',
  'gpt-5.6-luna',
  'gpt-5.3-codex',
  'gpt-5.2-codex',
  'gpt-5.1-codex-max',
  'gpt-5.1-codex',
  'gpt-5-codex',
  'gpt-5.2',
  'gpt-5.1',
  'gpt-5',
  'gpt-5.1-codex-mini',
  'gpt-5-codex-mini'
]);

// Model IDs exposed by the proxy even when the account model-discovery API has
// not started advertising them yet. `gpt-5.6` is a proxy alias for Sol.
export const DISCOVERABLE_OPENAI_MODEL_IDS = Object.freeze([
  'gpt-5.6',
  ...OPENAI_MODEL_IDS
]);

export default {
  DEFAULT_OPENAI_MODEL,
  GPT_6_ASTRA_REASONING_LEVELS,
  GPT_6_ASTRA_DEFAULT_REASONING_LEVEL,
  OPENAI_MODEL_IDS,
  DISCOVERABLE_OPENAI_MODEL_IDS
};
