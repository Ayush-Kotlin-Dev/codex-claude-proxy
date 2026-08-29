/**
 * Pure model catalog shared by routing, format conversion, and API discovery.
 * Keep this module free of filesystem/network dependencies.
 */

export const DEFAULT_OPENAI_MODEL = 'gpt-5.6-terra';

export const OPENAI_MODEL_IDS = Object.freeze([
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
  OPENAI_MODEL_IDS,
  DISCOVERABLE_OPENAI_MODEL_IDS
};
