import test from 'node:test';
import assert from 'node:assert/strict';

import { parseResponsesAPIResponse } from '../../src/response-streamer.js';

function createSseResponse(events) {
  const body = events.map(event => `data: ${JSON.stringify(event)}\n\n`).join('');
  return new Response(body, {
    headers: { 'content-type': 'text/event-stream' }
  });
}

test('parseResponsesAPIResponse: restores text from deltas when completed output is empty', async () => {
  const response = createSseResponse([
    { type: 'response.output_text.delta', delta: 'GPT-5.6 ' },
    { type: 'response.output_text.delta', delta: 'Terra works.' },
    {
      type: 'response.completed',
      response: {
        output: [{ type: 'message', role: 'assistant', content: [] }],
        usage: { input_tokens: 7, output_tokens: 13 }
      }
    }
  ]);

  const result = await parseResponsesAPIResponse(response);

  assert.equal(result.output[0].content[0].type, 'output_text');
  assert.equal(result.output[0].content[0].text, 'GPT-5.6 Terra works.');
  assert.equal(result.usage.output_tokens, 13);
});

test('parseResponsesAPIResponse: keeps completed output instead of duplicating deltas', async () => {
  const response = createSseResponse([
    { type: 'response.output_text.delta', delta: 'Complete text' },
    {
      type: 'response.completed',
      response: {
        output: [{
          type: 'message',
          content: [{ type: 'output_text', text: 'Complete text' }]
        }]
      }
    }
  ]);

  const result = await parseResponsesAPIResponse(response);

  assert.equal(result.output.length, 1);
  assert.equal(result.output[0].content.length, 1);
  assert.equal(result.output[0].content[0].text, 'Complete text');
});
