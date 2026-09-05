/**
 * Model Mapper
 * Maps Anthropic/Claude model names to upstream OpenAI/Kilo model identifiers.
 */

import { getServerSettings } from './server-settings.js';
import { DEFAULT_OPENAI_MODEL, OPENAI_MODEL_IDS } from './model-catalog.js';

export { DEFAULT_OPENAI_MODEL, OPENAI_MODEL_IDS } from './model-catalog.js';

export const CLAUDE_MODEL_MAP = Object.freeze({
  // Current Claude 4.6 models (Feb 2026)
  'claude-opus-4-6': 'gpt-5.6-sol',
  'claude-opus-4-6-20250219': 'gpt-5.6-sol',
  'claude-sonnet-4-6': 'gpt-5.6-terra',
  'claude-sonnet-4-6-20250219': 'gpt-5.6-terra',
  'claude-haiku-4-5': 'kilo',
  'claude-haiku-4-5-20250219': 'kilo',
  
  // 1M context variants
  'claude-opus-4-6-1m': 'gpt-5.6-sol',
  'claude-sonnet-4-6-1m': 'gpt-5.6-terra',
  
  // Legacy Claude 4.5 models (deprecated but still supported)
  'claude-opus-4-5': 'gpt-5.6-sol',
  'claude-opus-4-5-20250514': 'gpt-5.6-sol',
  'claude-sonnet-4-5': 'gpt-5.6-terra',
  'claude-sonnet-4-5-20250514': 'gpt-5.6-terra',
  'claude-sonnet-4-20250514': 'gpt-5.6-terra',
  'claude-haiku-4-20250514': 'kilo',
  'claude-haiku-3-5-20250514': 'kilo',
  
  // Legacy Claude 3.x models
  'claude-3-5-sonnet-20240620': 'gpt-5.6-terra',
  'claude-3-opus-20240229': 'gpt-5.6-sol',
  'claude-3-sonnet-20240229': 'gpt-5.6-terra',
  'claude-3-haiku-20240307': 'kilo',
  
  // Short aliases
  'sonnet': 'gpt-5.6-terra',
  'opus': 'gpt-5.6-sol',
  'haiku': 'kilo',
  'sol': 'gpt-5.6-sol',
  'terra': 'gpt-5.6-terra',
  'luna': 'gpt-5.6-luna',
  'astra': 'gpt-6-astra',
  'gpt-6-astra': 'gpt-6-astra',
  'gpt6-astra': 'gpt-6-astra',
  
  // Direct OpenAI models
  'gpt-5.6': 'gpt-5.6-sol',
  'gpt-5.6-sol': 'gpt-5.6-sol',
  'gpt-5.6-terra': 'gpt-5.6-terra',
  'gpt-5.6-luna': 'gpt-5.6-luna',
  'gpt-5.3-codex': 'gpt-5.3-codex',
  'gpt-5.2-codex': 'gpt-5.2-codex',
  'gpt-5.1-codex-max': 'gpt-5.1-codex-max',
  'gpt-5.1-codex': 'gpt-5.1-codex',
  'gpt-5-codex': 'gpt-5-codex',
  'gpt-5.2': 'gpt-5.2',
  'gpt-5.1': 'gpt-5.1',
  'gpt-5': 'gpt-5',
  'gpt-5.1-codex-mini': 'gpt-5.1-codex-mini',
  'gpt-5-codex-mini': 'gpt-5-codex-mini'
});

/**
 * Maps a Claude/Anthropic model name to the upstream model identifier.
 * Falls back to the balanced GPT-5.6 Terra tier for unknown models.
 * @param {string} model
 * @returns {string}
 */
export function mapClaudeModel(model) {
  if (typeof model !== 'string' || !model.trim()) return DEFAULT_OPENAI_MODEL;

  const modelLower = model.trim().toLowerCase();
  if (CLAUDE_MODEL_MAP[modelLower]) return CLAUDE_MODEL_MAP[modelLower];

  if (modelLower.startsWith('claude-')) {
    const cleanModel = modelLower.replace(/^claude-/, '');
    if (cleanModel.includes('opus')) return 'gpt-5.6-sol';
    if (cleanModel.includes('sonnet')) return 'gpt-5.6-terra';
    if (cleanModel.includes('haiku')) return 'kilo';
  }

  return DEFAULT_OPENAI_MODEL;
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
  return settings.haikuKiloModel || 'minimax/minimax-m2.5:free';
}

/**
 * Resolves all model routing info from a requested model name.
 * @param {string} requestedModel
 * @returns {{ mappedModel: string, isKilo: boolean, kiloTarget: string|null, upstreamModel: string }}
 */
export function resolveModelRouting(requestedModel) {
  const mappedModel = mapClaudeModel(requestedModel);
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
  DEFAULT_OPENAI_MODEL,
  OPENAI_MODEL_IDS,
  CLAUDE_MODEL_MAP
};




