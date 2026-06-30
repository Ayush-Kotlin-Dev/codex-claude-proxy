/**
 * Model Mapper
 * Maps Anthropic/Claude model names to upstream OpenAI/Kilo model identifiers.
 */

import { getServerSettings } from './server-settings.js';

export const CLAUDE_MODEL_MAP = {
  // Current Claude 4.6 models (Feb 2026)
  'claude-opus-4-6': 'gpt-5.3-codex',
  'claude-opus-4-6-20250219': 'gpt-5.3-codex',
  'claude-sonnet-4-6': 'gpt-5.2',
  'claude-sonnet-4-6-20250219': 'gpt-5.2',
  'claude-haiku-4-5': 'kilo',
  'claude-haiku-4-5-20250219': 'kilo',

  // 1M context variants
  'claude-opus-4-6-1m': 'gpt-5.3-codex',
  'claude-sonnet-4-6-1m': 'gpt-5.2',

  // Legacy Claude 4.5 models (deprecated but still supported)
  'claude-opus-4-5': 'gpt-5.3-codex',
  'claude-opus-4-5-20250514': 'gpt-5.3-codex',
  'claude-sonnet-4-5': 'gpt-5.2',
  'claude-sonnet-4-5-20250514': 'gpt-5.2',
  'claude-sonnet-4-20250514': 'gpt-5.2',
  'claude-haiku-4-20250514': 'kilo',
  'claude-haiku-3-5-20250514': 'kilo',

  // Legacy Claude 3.x models
  'claude-3-5-sonnet-20240620': 'gpt-5.2',
  'claude-3-opus-20240229': 'gpt-5.3-codex',
  'claude-3-sonnet-20240229': 'gpt-5.2',
  'claude-3-haiku-20240307': 'kilo',

  // Short aliases
  'sonnet': 'gpt-5.2',
  'opus': 'gpt-5.3-codex',
  'haiku': 'kilo'
};

const DEFAULT_CODEX_MODEL = 'gpt-5.2';
const DEFAULT_KILO_MODEL = 'minimax/minimax-m2.5:free';
const DIRECT_GPT_MODEL_RE = /^gpt-[a-z0-9][a-z0-9._-]*(?::[a-z0-9._-]+)?$/i;

function getDefaultCodexModel(settings = getServerSettings()) {
  return settings.defaultCodexModel || DEFAULT_CODEX_MODEL;
}

function getEffectiveModelMap(settings = getServerSettings()) {
  return {
    ...CLAUDE_MODEL_MAP,
    ...(settings.modelMap || {})
  };
}

function lookupModelMap(model, modelMap) {
  if (!model || !modelMap) return null;

  if (modelMap[model]) {
    return modelMap[model];
  }

  const modelLower = model.toLowerCase();
  for (const [key, value] of Object.entries(modelMap)) {
    if (key.toLowerCase() === modelLower) {
      return value;
    }
  }

  return null;
}

function resolveFamilyAlias(alias, modelMap, fallback) {
  return lookupModelMap(alias, modelMap) || fallback;
}

/**
 * Maps a Claude/Anthropic model name to the upstream model identifier.
 *
 * Priority:
 * 1. User-defined settings.modelMap exact match.
 * 2. Built-in Claude aliases/model IDs.
 * 3. Direct gpt-* model passthrough.
 * 4. Claude family fallback through opus/sonnet/haiku aliases.
 * 5. settings.defaultCodexModel fallback.
 *
 * @param {string} model
 * @returns {string}
 */
export function mapClaudeModel(model) {
  const settings = getServerSettings();
  const fallback = getDefaultCodexModel(settings);
  const requestedModel = model || fallback;
  const modelMap = getEffectiveModelMap(settings);

  const exactMappedModel = lookupModelMap(requestedModel, modelMap);
  if (exactMappedModel) {
    return exactMappedModel;
  }

  const modelLower = requestedModel.toLowerCase();

  // Let users pass new GPT/Codex model IDs through without code changes.
  // This prevents "gpt-5.5" from being fuzzy-matched to the older "gpt-5".
  if (DIRECT_GPT_MODEL_RE.test(modelLower)) {
    return requestedModel;
  }

  if (modelLower.startsWith('claude-')) {
    const cleanModel = modelLower.replace(/^claude-/, '');
    if (cleanModel.includes('opus')) {
      return resolveFamilyAlias('opus', modelMap, fallback);
    }
    if (cleanModel.includes('sonnet')) {
      return resolveFamilyAlias('sonnet', modelMap, fallback);
    }
    if (cleanModel.includes('haiku')) {
      return resolveFamilyAlias('haiku', modelMap, 'kilo');
    }
  }

  // Backward-compatible fuzzy matching, but only for Claude keys.
  // Do not fuzzy match gpt-* keys; that caused gpt-5.5 to become gpt-5.
  for (const [key, value] of Object.entries(modelMap)) {
    const keyLower = key.toLowerCase();
    if (keyLower.startsWith('claude-') && modelLower.includes(keyLower)) {
      return value;
    }
  }

  return fallback;
}

/**
 * Returns true if the mapped model should be routed through Kilo.
 * @param {string} mappedModel
 * @returns {boolean}
 */
export function isKiloModel(mappedModel) {
  return mappedModel === 'kilo';
}

/**
 * Resolves the actual Kilo model identifier based on server settings.
 * The setting stores the full Kilo model ID (e.g. 'minimax/minimax-m2.5:free').
 * @returns {string}
 */
export function resolveKiloModel() {
  const settings = getServerSettings();
  return settings.haikuKiloModel || DEFAULT_KILO_MODEL;
}

/**
 * Resolves all model routing info from a requested model name.
 * @param {string} requestedModel
 * @returns {{ mappedModel: string, isKilo: boolean, kiloTarget: string|null, upstreamModel: string }}
 */
export function resolveModelRouting(requestedModel) {
  const settings = getServerSettings();
  const mappedModel = mapClaudeModel(requestedModel || getDefaultCodexModel(settings));
  const isKilo = isKiloModel(mappedModel);
  const kiloTarget = isKilo ? resolveKiloModel() : null;
  const upstreamModel = isKilo ? kiloTarget : mappedModel;
  return { mappedModel, isKilo, kiloTarget, upstreamModel };
}

export default {
  mapClaudeModel,
  isKiloModel,
  resolveKiloModel,
  resolveModelRouting,
  CLAUDE_MODEL_MAP
};
