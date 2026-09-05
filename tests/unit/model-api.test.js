import test from 'node:test';
import assert from 'node:assert/strict';

import { mergeProxyModels } from '../../src/model-api.js';

test('mergeProxyModels: adds the GPT-5.6 family and alias to upstream models', () => {
  const models = mergeProxyModels([{ id: 'upstream-model', name: 'Upstream model' }]);
  const ids = new Set(models.map(model => model.id));

  for (const id of ['gpt-5.6', 'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna']) {
    assert.ok(ids.has(id), `Missing discoverable model: ${id}`);
  }
  assert.ok(ids.has('upstream-model'));
});

test('mergeProxyModels: preserves upstream metadata and does not duplicate IDs', () => {
  const upstreamModel = {
    id: 'gpt-5.6-sol',
    name: 'GPT-5.6 Sol from upstream',
    description: 'Upstream description'
  };
  const models = mergeProxyModels([upstreamModel]);

  assert.equal(models.filter(model => model.id === upstreamModel.id).length, 1);
  assert.equal(models.find(model => model.id === upstreamModel.id), upstreamModel);
});

test('mergeProxyModels: advertises GPT-6 Astra reasoning metadata', () => {
  const astra = mergeProxyModels([]).find(model => model.id === 'gpt-6-astra');

  assert.ok(astra);
  assert.equal(astra.defaultReasoningLevel, 'medium');
  assert.deepEqual(astra.supportedReasoningLevels, ['light', 'medium', 'high', 'extra_high', 'ultra']);
});
