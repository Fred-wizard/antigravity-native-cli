import { createInterface } from 'node:readline';

function sumUsage(steps) {
  const usage = {};
  for (const step of steps) {
    for (const key of ['input_tokens', 'output_tokens', 'thinking_tokens', 'cache_read_tokens', 'cache_creation_tokens']) {
      const count = step[key];
      if (Number.isSafeInteger(count) && count >= 0) usage[key] = (usage[key] ?? 0) + count;
    }
  }
  return usage;
}

// Hold native stdin open so tools and later prompts share the upstream session.
export class HeadlessSession {
  constructor(child, onSession = () => {}, { ownsChild = true, expectedConversationId } = {}) {
    this.child = child;
    this.onSession = onSession;
    this.ownsChild = ownsChild;
    this.expectedConversationId = expectedConversationId;
    this.output = createInterface({ input: child.stdout });
    this.output.on('line', line => this.#receive(line));
    child.on('error', error => this.#stop(error));
    child.stdin.on('error', error => this.#stop(error));
    child.on('close', code => this.#stop(new Error(`agy exited (${code})`)));
  }

  prompt(content, onStep = () => {}, timeoutMs = 90_000) {
    if (this.error) return Promise.reject(this.error);
    if (this.pending) return Promise.reject(new Error('An agy prompt is already active'));
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => this.#stop(new Error('agy prompt timed out')), timeoutMs);
      this.pending = { resolve, reject, onStep, timeout, steps: new Map() };
      this.child.stdin.write(`${JSON.stringify({ event: 'user', message: { content } })}\n`);
    });
  }

  close(error = new Error('agy session closed')) {
    this.#stop(error);
  }

  #receive(line) {
    let event;
    try { event = JSON.parse(line); } catch { return; }
    try {
      if (event.event === 'init') {
        if (typeof event.conversation_id !== 'string' || !event.conversation_id ||
            (this.expectedConversationId && event.conversation_id !== this.expectedConversationId) ||
            (this.conversationId && event.conversation_id !== this.conversationId)) {
          throw new Error('agy returned a different conversation than the requested session');
        }
        this.conversationId = event.conversation_id;
        this.onSession(event);
      } else if (event.event === 'step_update' && this.pending) {
        const step = event.step_update;
        this.#checkSession(step?.conversation_id);
        if (step?.step_type === 'agent_response' && step.state === 'DONE' && step.usage) {
          this.pending.steps.set(step.step_index, step.usage);
        }
        this.pending.onStep(step);
      } else if (event.event === 'result' && this.pending) {
        this.#checkSession(event.result?.conversation_id);
        const pending = this.#settle();
        if (event.result?.status === 'SUCCESS') {
          pending.resolve({ ...event.result, turnUsage: sumUsage(pending.steps.values()) });
        } else {
          this.#stop(new Error(event.result?.error || 'Native agy prompt failed'));
          pending.reject(this.error);
        }
      }
    } catch (error) { this.#stop(error); }
  }

  #checkSession(id) {
    const expected = this.conversationId || this.expectedConversationId;
    if (id && expected && id !== expected) throw new Error('agy returned output for a different conversation');
  }

  #settle() {
    const pending = this.pending;
    if (pending) clearTimeout(pending.timeout);
    this.pending = null;
    return pending;
  }

  #stop(error) {
    if (this.error) return;
    this.error = error;
    this.#settle()?.reject(error);
    this.output.close();
    // The bridge knows how to stop the complete child tree. Avoid killing
    // its parent here, which can orphan an MCP subprocess on Windows.
    if (this.ownsChild) {
      this.child.stdin.destroy();
      if (this.child.exitCode == null && this.child.signalCode == null) this.child.kill();
    }
  }
}
