import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { HeadlessSession } from '../headless-turn.mjs';
import { generationIdentity, whoOf } from '../signin.mjs';

function child() {
  const process = new EventEmitter();
  process.stdin = new PassThrough();
  process.stdout = new PassThrough();
  process.killed = false;
  process.kill = () => { process.killed = true; };
  process.event = value => process.stdout.write(JSON.stringify(value) + '\n');
  return process;
}

test('a saved Google account requires a confirmed matching login', () => {
  const email = 'fixture@example.com';
  assert.equal(generationIdentity({ state: 'present', who: whoOf(email) }, email.toUpperCase()), 'matched');
  assert.equal(generationIdentity({ state: 'present', who: whoOf('other@example.com') }, email), 'mismatch');
  assert.equal(generationIdentity({ state: 'present', who: '' }, email), 'unverified');
  assert.equal(generationIdentity({ state: 'unknown' }, ''), 'unspecified');
});

test('a resumed prompt rejects a newly created conversation instead of serving it as the old one', async () => {
  const p = child();
  const session = new HeadlessSession(p, () => assert.fail('unexpected session callback'), { ownsChild: false, expectedConversationId: 'saved' });
  const result = session.prompt([{ type: 'text', text: 'synthetic probe' }]);
  p.event({ event: 'init', conversation_id: 'new' });
  await assert.rejects(result, /different conversation/);
  assert.equal(p.killed, false);
  p.stdin.destroy();
  p.stdout.destroy();
});

test('two prompts keep the native conversation and retain usage from the response', async () => {
  const p = child(), seen = [];
  const session = new HeadlessSession(p, x => seen.push(x.conversation_id), { ownsChild: false, expectedConversationId: 'saved' });
  for (let turn = 0; turn < 2; turn++) {
    const steps = [];
    const done = session.prompt('hello', x => steps.push(x));
    if (turn === 0) p.event({ event: 'init', conversation_id: 'saved' });
    p.event({ event: 'step_update', step_update: { conversation_id: 'saved', step_type: 'agent_response', state: 'DONE', step_index: 2, usage: { input_tokens: 3, output_tokens: 1 } } });
    p.event({ event: 'result', result: { conversation_id: 'saved', status: 'SUCCESS', response: 'OK' } });
    assert.deepEqual((await done).turnUsage, { input_tokens: 3, output_tokens: 1 });
    assert.equal(steps.length, 1);
  }
  session.close();
  assert.deepEqual(seen, ['saved']);
  assert.equal(p.killed, false);
  p.stdin.destroy();
  p.stdout.destroy();
});

test('output from a different conversation cannot be emitted into the active turn', async () => {
  const p = child();
  const session = new HeadlessSession(p);
  const result = session.prompt('hello', () => assert.fail('foreign output was forwarded'));
  p.event({ event: 'init', conversation_id: 'native' });
  p.event({ event: 'step_update', step_update: { conversation_id: 'foreign', text_delta: 'other data' } });
  await assert.rejects(result, /different conversation/);
  assert.equal(p.killed, true);
  p.stdout.destroy();
});
