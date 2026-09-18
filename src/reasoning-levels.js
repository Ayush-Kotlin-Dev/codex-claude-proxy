/**
 * Reasoning-level helpers for models that expose discrete Codex effort tiers.
 */

import {
  GPT_6_ASTRA_DEFAULT_REASONING_LEVEL,
  GPT_6_ASTRA_REASONING_LEVELS
} from './model-catalog.js';

const REASONING_LEVEL_ALIASES = Object.freeze({
  xhigh: 'extra_high',
  extrahigh: 'extra_high'
});

/**
 * Normalizes a user-provided Astra reasoning level.
 * @param {unknown} level
 * @returns {string|null} A supported Codex value, or null when invalid.
 */
export function normalizeAstraReasoningLevel(level) {
  if (typeof level !== 'string') return null;

  const normalized = level.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const canonical = REASONING_LEVEL_ALIASES[normalized] || normalized;
  return GPT_6_ASTRA_REASONING_LEVELS.includes(canonical) ? canonical : null;
}

/**
 * Retrieves a reasoning effort from the supported request shapes.
 * @param {object} request
 * @returns {string|null}
 */
export function getRequestedReasoningLevel(request = {}) {
  return normalizeAstraReasoningLevel(
    request.reasoning_effort ?? request.reasoning_level ?? request.reasoning?.effort
  );
}

/**
 * Resolves the effort sent to GPT-6 Astra. Astra defaults to Medium when an
 * effort is omitted; invalid values deliberately fall back to that safe default.
 * @param {object} request
 * @returns {string}
 */
export function resolveAstraReasoningLevel(request = {}) {
  return getRequestedReasoningLevel(request) || GPT_6_ASTRA_DEFAULT_REASONING_LEVEL;
}

export default {
  normalizeAstraReasoningLevel,
  getRequestedReasoningLevel,
  resolveAstraReasoningLevel
};
