/**
 * Model Mapper
 * Maps Anthropic/Claude model names to upstream OpenAI/Kilo model identifiers.
 */

import { getServerSettings } from './server-settings.js';

const DEFAULT_CODEX_MODEL = 'gpt-5.5';
const DEFAULT_KILO_MODEL = 'kilo-auto/free';

const DIRECT_GPT_MODEL_RE = /^gpt-[a-z0-9][a-z0-9._-]*(?::[a-z0-9._-]+)?$/i;

function getDefaultCodexModel(settings = getServerSettings()) {
  return settings.defaultCodexModel || DEFAULT_CODEX_MODEL;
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

export function mapClaudeModel(model) {
  const settings = getServerSettings();
  const modelMap = settings.modelMap || {};
  const fallback = getDefaultCodexModel(settings);
  const requestedModel = model || fallback;
  const modelLower = requestedModel.toLowerCase();

  // 1. User-defined full keys take precedence.
  const exactMappedModel = lookupModelMap(requestedModel, modelMap);
  if (exactMappedModel) {
    return exactMappedModel;
  }

  // 2. Pass through `gpt-*` directly to prevent `gpt-5.5` from being mapped to `gpt-5`.
  if (DIRECT_GPT_MODEL_RE.test(modelLower)) {
    return requestedModel;
  }

  // 3. Claude full model names follow the family-based UI configuration.
  if (modelLower.startsWith('claude-')) {
    if (modelLower.includes('opus')) {
      return resolveFamilyAlias('opus', modelMap, fallback);
    }

    if (modelLower.includes('sonnet')) {
      return resolveFamilyAlias('sonnet', modelMap, fallback);
    }

    if (modelLower.includes('haiku')) {
      return resolveFamilyAlias('haiku', modelMap, 'kilo');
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
  resolveModelRouting
};
