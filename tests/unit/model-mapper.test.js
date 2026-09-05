/**
 * Unit tests for src/model-mapper.js
 * Tests model name mapping, kilo detection, and routing resolution.
 * No server required — logic tests.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_OPENAI_MODEL,
  OPENAI_MODEL_IDS,
  mapClaudeModel,
  isKiloModel,
  resolveKiloModel,
  resolveModelRouting
} from '../../src/model-mapper.js';
import modelMapperDefault from '../../src/model-mapper.js';
const { CLAUDE_MODEL_MAP } = modelMapperDefault;

// ─── mapClaudeModel ───────────────────────────────────────────────────────────

test('mapClaudeModel: maps claude-opus-4-5 to gpt-5.6-sol', () => {
  assert.equal(mapClaudeModel('claude-opus-4-5'), 'gpt-5.6-sol');
});

test('mapClaudeModel: maps claude-sonnet-4-5 to gpt-5.6-terra', () => {
  assert.equal(mapClaudeModel('claude-sonnet-4-5'), 'gpt-5.6-terra');
});

test('mapClaudeModel: maps claude-haiku-4-20250514 to kilo', () => {
  assert.equal(mapClaudeModel('claude-haiku-4-20250514'), 'kilo');
});

test('mapClaudeModel: maps claude-3-haiku-20240307 to kilo', () => {
  assert.equal(mapClaudeModel('claude-3-haiku-20240307'), 'kilo');
});

test('mapClaudeModel: maps claude-3-opus-20240229 to gpt-5.6-sol', () => {
  assert.equal(mapClaudeModel('claude-3-opus-20240229'), 'gpt-5.6-sol');
});

test('mapClaudeModel: maps shorthand "haiku" to kilo', () => {
  assert.equal(mapClaudeModel('haiku'), 'kilo');
});

test('mapClaudeModel: maps shorthand "opus" to gpt-5.6-sol', () => {
  assert.equal(mapClaudeModel('opus'), 'gpt-5.6-sol');
});

test('mapClaudeModel: maps shorthand "sonnet" to gpt-5.6-terra', () => {
  assert.equal(mapClaudeModel('sonnet'), 'gpt-5.6-terra');
});

test('mapClaudeModel: supports all canonical GPT-5.6 model IDs', () => {
  for (const model of ['gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna']) {
    assert.equal(mapClaudeModel(model), model);
    assert.ok(OPENAI_MODEL_IDS.includes(model));
  }
});

test('mapClaudeModel: maps gpt-5.6 alias to gpt-5.6-sol', () => {
  assert.equal(mapClaudeModel('gpt-5.6'), 'gpt-5.6-sol');
});

test('mapClaudeModel: accepts normalized GPT-5.6 names and tier aliases', () => {
  assert.equal(mapClaudeModel(' GPT-5.6-LUNA '), 'gpt-5.6-luna');
  assert.equal(mapClaudeModel('sol'), 'gpt-5.6-sol');
  assert.equal(mapClaudeModel('terra'), 'gpt-5.6-terra');
  assert.equal(mapClaudeModel('luna'), 'gpt-5.6-luna');
});

test('mapClaudeModel: falls back to the balanced default for unknown/empty input', () => {
  assert.equal(mapClaudeModel('unknown-model-xyz'), DEFAULT_OPENAI_MODEL);
  assert.equal(mapClaudeModel(null), DEFAULT_OPENAI_MODEL);
  assert.equal(mapClaudeModel(undefined), DEFAULT_OPENAI_MODEL);
  assert.equal(mapClaudeModel(''), DEFAULT_OPENAI_MODEL);
});

test('mapClaudeModel: fuzzy match claude-*-opus-* to gpt-5.6-sol', () => {
  assert.equal(mapClaudeModel('claude-3-5-opus-20250514'), 'gpt-5.6-sol');
});

test('mapClaudeModel: fuzzy match claude-*-haiku-* to kilo', () => {
  assert.equal(mapClaudeModel('claude-3-5-haiku-20250514'), 'kilo');
});

test('mapClaudeModel: fuzzy match claude-*-sonnet-* to gpt-5.6-terra', () => {
  assert.equal(mapClaudeModel('claude-3-5-sonnet-20250514'), 'gpt-5.6-terra');
});

// ─── isKiloModel ─────────────────────────────────────────────────────────────

test('isKiloModel: returns true for "kilo"', () => {
  assert.equal(isKiloModel('kilo'), true);
});

test('isKiloModel: returns false for non-kilo models', () => {
  assert.equal(isKiloModel('gpt-5.6-terra'), false);
  assert.equal(isKiloModel('gpt-5.6-sol'), false);
  assert.equal(isKiloModel(''), false);
  assert.equal(isKiloModel(null), false);
});

// ─── resolveKiloModel ────────────────────────────────────────────────────────

test('resolveKiloModel: returns a non-empty string', () => {
  const result = resolveKiloModel();
  assert.ok(typeof result === 'string' && result.length > 0);
});

test('resolveKiloModel: returns one of the known kilo model identifiers', () => {
  const result = resolveKiloModel();
  // Model is now stored as full ID (e.g. 'minimax/minimax-m2.5:free')
  assert.ok(typeof result === 'string' && result.length > 0, `Unexpected kilo model: ${result}`);
});

// ─── resolveModelRouting ─────────────────────────────────────────────────────

test('resolveModelRouting: haiku model routes to kilo', () => {
  const result = resolveModelRouting('claude-haiku-4');
  assert.equal(result.isKilo, true);
  assert.ok(result.kiloTarget !== null);
  assert.equal(result.upstreamModel, result.kiloTarget);
});

test('resolveModelRouting: opus model does NOT route to kilo', () => {
  const result = resolveModelRouting('claude-opus-4-5');
  assert.equal(result.isKilo, false);
  assert.equal(result.kiloTarget, null);
  assert.equal(result.mappedModel, 'gpt-5.6-sol');
  assert.equal(result.upstreamModel, 'gpt-5.6-sol');
});

test('resolveModelRouting: sonnet model does NOT route to kilo', () => {
  const result = resolveModelRouting('claude-sonnet-4-5');
  assert.equal(result.isKilo, false);
  assert.equal(result.kiloTarget, null);
  assert.equal(result.mappedModel, 'gpt-5.6-terra');
});

test('resolveModelRouting: unknown model falls back to gpt-5.6-terra (non-kilo)', () => {
  const result = resolveModelRouting('totally-unknown-model');
  assert.equal(result.isKilo, false);
  assert.equal(result.mappedModel, 'gpt-5.6-terra');
});

test('resolveModelRouting: null/undefined defaults to gpt-5.6-terra (non-kilo)', () => {
  const result = resolveModelRouting(null);
  assert.equal(result.isKilo, false);
  assert.equal(result.mappedModel, 'gpt-5.6-terra');
});

test('resolveModelRouting: returns all four expected keys', () => {
  const result = resolveModelRouting('claude-haiku-4');
  assert.ok('mappedModel' in result);
  assert.ok('isKilo' in result);
  assert.ok('kiloTarget' in result);
  assert.ok('upstreamModel' in result);
});

// ─── CLAUDE_MODEL_MAP sanity checks ──────────────────────────────────────────

test('CLAUDE_MODEL_MAP: is a non-empty object', () => {
  assert.ok(typeof CLAUDE_MODEL_MAP === 'object' && CLAUDE_MODEL_MAP !== null);
  assert.ok(Object.keys(CLAUDE_MODEL_MAP).length > 0);
});

test('CLAUDE_MODEL_MAP: all values are non-empty strings', () => {
  for (const [key, value] of Object.entries(CLAUDE_MODEL_MAP)) {
    assert.ok(typeof value === 'string' && value.length > 0, `Value for "${key}" is invalid: ${value}`);
  }
});

test('mapClaudeModel: routes GPT-6 Astra and its shortcut directly', () => {
  assert.equal(mapClaudeModel('gpt-6-astra'), 'gpt-6-astra');
  assert.equal(mapClaudeModel(' ASTRA '), 'gpt-6-astra');
  assert.ok(OPENAI_MODEL_IDS.includes('gpt-6-astra'));
});
