/** Lazy worker client. Each engine owns its state and can be terminated independently. */
export class EngineClient {
  constructor(kind) { this.kind = kind; this.pending = new Map(); this.nextId = 0; }
  start() {
    if (this.worker) return;
    this.worker = this.kind === 'cad'
      ? new Worker(new URL('./cad-worker.js', import.meta.url), { type: 'module' })
      : new Worker(new URL('./pcb-worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }) => {
      const request = this.pending.get(data.id);
      if (!request) return;
      this.pending.delete(data.id);
      data.error ? request.reject(new Error(data.error)) : request.resolve(data.result);
    };
    this.worker.onerror = e => this.stop(new Error(e.message || 'Engine worker failed to load.'));
  }
  request(document, action = 'evaluate', options = {}) {
    this.start();
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      try { this.worker.postMessage({ id, document, action, ...options }); }
      catch (e) { this.pending.delete(id); reject(e); }
    });
  }
  stop(error = new Error('Engine stopped.')) {
    this.worker?.terminate(); this.worker = null;
    for (const p of this.pending.values()) p.reject(error);
    this.pending.clear();
  }
}
