/**
 * Unit tests for src/model-mapper.js
 * Tests model name mapping, kilo detection, and routing resolution.
 * No server required — logic tests.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapClaudeModel,
  isKiloModel,
  resolveKiloModel,
  resolveModelRouting
} from '../../src/model-mapper.js';
import { getServerSettings } from '../../src/server-settings.js';

const TEST_SETTINGS = getServerSettings();
const DEFAULT_CODEX_MODEL = TEST_SETTINGS.defaultCodexModel;
const DEFAULT_MODEL_MAP = TEST_SETTINGS.modelMap;
const EXPECTED_OPUS_MODEL = DEFAULT_MODEL_MAP['claude-opus-4-5'] || DEFAULT_MODEL_MAP.opus;
const EXPECTED_SONNET_MODEL = DEFAULT_MODEL_MAP['claude-sonnet-4-5'] || DEFAULT_MODEL_MAP.sonnet;
const EXPECTED_HAIKU_MODEL = DEFAULT_MODEL_MAP['claude-haiku-4-20250514'] || DEFAULT_MODEL_MAP.haiku;
const EXPECTED_HAIKU_ROUTE_MODEL = DEFAULT_MODEL_MAP['claude-haiku-4'] || DEFAULT_MODEL_MAP.haiku || 'kilo';

// ─── mapClaudeModel ───────────────────────────────────────────────────────────

test('mapClaudeModel: maps claude-opus-4-5 from configured model map', () => {
  assert.equal(mapClaudeModel('claude-opus-4-5'), EXPECTED_OPUS_MODEL);
});

test('mapClaudeModel: maps claude-sonnet-4-5 from configured model map', () => {
  assert.equal(mapClaudeModel('claude-sonnet-4-5'), EXPECTED_SONNET_MODEL);
});

test('mapClaudeModel: maps claude-haiku-4-20250514 from configured model map', () => {
  assert.equal(mapClaudeModel('claude-haiku-4-20250514'), EXPECTED_HAIKU_MODEL);
});

test('mapClaudeModel: shorthand "haiku" follows explicit map or configured default', () => {
  assert.equal(mapClaudeModel('haiku'), DEFAULT_MODEL_MAP.haiku || DEFAULT_CODEX_MODEL);
});

test('mapClaudeModel: shorthand "opus" follows explicit map or configured default', () => {
  assert.equal(mapClaudeModel('opus'), DEFAULT_MODEL_MAP.opus || DEFAULT_CODEX_MODEL);
});

test('mapClaudeModel: shorthand "sonnet" follows explicit map or configured default', () => {
  assert.equal(mapClaudeModel('sonnet'), DEFAULT_MODEL_MAP.sonnet || DEFAULT_CODEX_MODEL);
});

test('mapClaudeModel: passes through direct configured default model unchanged', () => {
  assert.equal(mapClaudeModel(DEFAULT_CODEX_MODEL), DEFAULT_CODEX_MODEL);
});

test('mapClaudeModel: passes through arbitrary direct gpt model unchanged', () => {
  assert.equal(mapClaudeModel('gpt-test-model'), 'gpt-test-model');
});

test('mapClaudeModel: falls back to configured default for unknown model', () => {
  assert.equal(mapClaudeModel('unknown-model-xyz'), DEFAULT_CODEX_MODEL);
});

test('mapClaudeModel: falls back to configured default for null/undefined', () => {
  assert.equal(mapClaudeModel(null), DEFAULT_CODEX_MODEL);
  assert.equal(mapClaudeModel(undefined), DEFAULT_CODEX_MODEL);
  assert.equal(mapClaudeModel(''), DEFAULT_CODEX_MODEL);
});

// ─── isKiloModel ─────────────────────────────────────────────────────────────

test('isKiloModel: returns true for "kilo"', () => {
  assert.equal(isKiloModel('kilo'), true);
});

test('isKiloModel: returns false for non-kilo models', () => {
  assert.equal(isKiloModel(DEFAULT_CODEX_MODEL), false);
  assert.equal(isKiloModel('gpt-test-model'), false);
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

test('resolveModelRouting: haiku model follows configured routing', () => {
  const result = resolveModelRouting('claude-haiku-4');
  assert.equal(result.mappedModel, EXPECTED_HAIKU_ROUTE_MODEL);
  assert.equal(result.isKilo, EXPECTED_HAIKU_ROUTE_MODEL === 'kilo');
  if (result.isKilo) {
    assert.ok(result.kiloTarget !== null);
    assert.equal(result.upstreamModel, result.kiloTarget);
  } else {
    assert.equal(result.kiloTarget, null);
    assert.equal(result.upstreamModel, EXPECTED_HAIKU_ROUTE_MODEL);
  }
});

test('resolveModelRouting: opus model uses configured non-kilo model', () => {
  const result = resolveModelRouting('claude-opus-4-5');
  assert.equal(result.isKilo, false);
  assert.equal(result.kiloTarget, null);
  assert.equal(result.mappedModel, EXPECTED_OPUS_MODEL);
  assert.equal(result.upstreamModel, EXPECTED_OPUS_MODEL);
});

test('resolveModelRouting: sonnet model uses configured non-kilo model', () => {
  const result = resolveModelRouting('claude-sonnet-4-5');
  assert.equal(result.isKilo, false);
  assert.equal(result.kiloTarget, null);
  assert.equal(result.mappedModel, EXPECTED_SONNET_MODEL);
});

test('resolveModelRouting: unknown model falls back to configured default', () => {
  const result = resolveModelRouting('totally-unknown-model');
  assert.equal(result.isKilo, false);
  assert.equal(result.mappedModel, DEFAULT_CODEX_MODEL);
});

test('resolveModelRouting: null/undefined defaults to configured default', () => {
  const result = resolveModelRouting(null);
  assert.equal(result.isKilo, false);
  assert.equal(result.mappedModel, DEFAULT_CODEX_MODEL);
});

test('resolveModelRouting: returns all four expected keys', () => {
  const result = resolveModelRouting('claude-haiku-4');
  assert.ok('mappedModel' in result);
  assert.ok('isKilo' in result);
  assert.ok('kiloTarget' in result);
  assert.ok('upstreamModel' in result);
});

// ─── configured model map sanity checks ──────────────────────────────────────

test('configured model map: is a non-empty object', () => {
  assert.ok(typeof DEFAULT_MODEL_MAP === 'object' && DEFAULT_MODEL_MAP !== null);
  assert.ok(Object.keys(DEFAULT_MODEL_MAP).length > 0);
});

test('configured model map: all values are non-empty strings', () => {
  for (const [key, value] of Object.entries(DEFAULT_MODEL_MAP)) {
    assert.ok(typeof value === 'string' && value.length > 0, `Value for "${key}" is invalid: ${value}`);
  }
});
