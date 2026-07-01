import test from 'node:test';
import assert from 'node:assert/strict';
import { streamResponsesAPI } from '../../src/response-streamer.js';

function createSseResponse(events) {
  const body = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      for (const event of events) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      }
      controller.close();
    }
  });

  return { body };
}

async function collectStreamEvents(events) {
  const output = [];
  for await (const event of streamResponsesAPI(createSseResponse(events), 'test-model')) {
    output.push(event);
  }
  return output;
}

test('streamResponsesAPI: sanitizes Read pages only after arguments done', async () => {
  const events = await collectStreamEvents([
    {
      type: 'response.output_item.added',
      item: { type: 'function_call', id: 'fc_read', call_id: 'fc_read', name: 'Read' }
    },
    { type: 'response.function_call_arguments.delta', delta: '{"file_path":"/tmp/a.js",' },
    { type: 'response.function_call_arguments.delta', delta: '"pages":"","offset":1}' },
    { type: 'response.function_call_arguments.done' },
    { type: 'response.completed', response: { usage: { input_tokens: 1, output_tokens: 1 } } }
  ]);

  const inputDeltas = events
    .filter(event => event.data?.delta?.type === 'input_json_delta')
    .map(event => event.data.delta.partial_json);

  assert.deepEqual(inputDeltas, ['{"file_path":"/tmp/a.js","offset":1}']);
});

test('streamResponsesAPI: streams non-Read tool deltas immediately', async () => {
  const events = await collectStreamEvents([
    {
      type: 'response.output_item.added',
      item: { type: 'function_call', id: 'fc_search', call_id: 'fc_search', name: 'search' }
    },
    { type: 'response.function_call_arguments.delta', delta: '{"query":' },
    { type: 'response.function_call_arguments.delta', delta: '""}' },
    { type: 'response.function_call_arguments.done' },
    { type: 'response.completed', response: { usage: { input_tokens: 1, output_tokens: 1 } } }
  ]);

  const inputDeltas = events
    .filter(event => event.data?.delta?.type === 'input_json_delta')
    .map(event => event.data.delta.partial_json);

  assert.deepEqual(inputDeltas, ['{"query":', '""}']);
});
