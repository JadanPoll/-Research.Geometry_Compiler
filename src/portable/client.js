// Browser-only runtime loader. Assets are content-addressed and loaded on demand.
const manifest = __RUNTIME_MANIFEST__;
const assets = new Map();
const rawBase = 'https://raw.githubusercontent.com/JadanPoll/-Research.Geometry_Compiler/main/portable/runtime/';
const localBase = location.protocol === 'http:' || location.protocol === 'https:'
  ? new URL('./portable/runtime/', location.href).href : null;
const progress = (detail) => window.dispatchEvent(new CustomEvent('runtime-progress', { detail }));
async function part(name) {
  const bases = [...new Set([localBase, rawBase].filter(Boolean))];
  let error;
  for (const base of bases) {
    try {
      const response = await fetch(new URL(name, base));
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      // GitHub Pages returns an HTML error page for missing files.
      if (response.headers.get('content-type')?.includes('text/html')) throw new Error('Unexpected HTML response');
      return bytes;
    } catch (e) { error = e; }
  }
  throw new Error('Runtime download failed: ' + (error?.message || name));
}
async function asset(name) {
  if (!assets.has(name)) {
    const promise = (async () => {
      const item = manifest.assets[name];
      if (!item) throw new Error('Unknown runtime asset: ' + name);
      let count = 0;
      const chunks = new Array(item.parts.length);
      let next = 0;
      async function download() {
        while (next < item.parts.length) {
          const i = next++;
          chunks[i] = await part(item.parts[i]);
          progress('Downloading engine ' + (++count) + '/' + item.parts.length);
        }
      }
      await Promise.all(Array.from({ length: Math.min(4, item.parts.length) }, download));
      if (!globalThis.DecompressionStream) throw new Error('This browser needs gzip decompression support.');
      const stream = new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'));
      const bytes = await new Response(stream).arrayBuffer();
      if (bytes.byteLength !== item.size) throw new Error('Runtime size mismatch.');
      if (globalThis.crypto?.subtle) {
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        const hex = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
        if (hex !== item.hash) throw new Error('Runtime integrity check failed.');
      }
      return URL.createObjectURL(new Blob([bytes], { type: item.mime }));
    })();
    assets.set(name, promise);
    promise.catch(() => assets.delete(name));
  }
  return assets.get(name);
}
async function workerFor(kind) {
  const wasmName = Object.keys(manifest.assets).find(n =>
    n.endsWith('.wasm') && (kind === 'cad' ? n.startsWith('replicad_single') : n.startsWith('manifold')));
  const [wasm, script] = await Promise.all([asset(wasmName), asset(manifest.engines[kind])]);
  const bootstrap = 'globalThis.__portableWasm=' + JSON.stringify({ [wasmName]: wasm }) +
    ';const queued=[];self.onmessage=e=>queued.push(e);' +
    'try{await import(' + JSON.stringify(script) + ');' +
    'const receive=self.onmessage;for(const event of queued)receive.call(self,event);}' +
    'catch(e){self.postMessage({fatal:e.message||String(e)});}';
  const url = URL.createObjectURL(new Blob([bootstrap], { type: 'text/javascript' }));
  try { return new Worker(url, { type: 'module' }); }
  finally { setTimeout(() => URL.revokeObjectURL(url), 30000); }
}
export class EngineClient {
  constructor(kind) { this.kind = kind; this.pending = new Map(); this.nextId = 0; this.epoch = 0; }
  async start() {
    if (this.worker) return this.worker;
    if (!this.starting) {
      const epoch = this.epoch;
      this.starting = workerFor(this.kind).then(w => {
        if (epoch !== this.epoch) { w.terminate(); throw new Error('Engine stopped.'); }
        this.worker = w;
        w.onmessage = ({ data }) => {
          if (data.fatal) { this.stop(new Error(data.fatal)); return; }
          const request = this.pending.get(data.id);
          if (!request) return;
          this.pending.delete(data.id);
          data.error ? request.reject(new Error(data.error)) : request.resolve(data.result);
        };
        w.onerror = e => this.stop(new Error(e.message || 'Engine worker failed to load.'));
        return w;
      }).finally(() => { if (epoch === this.epoch) this.starting = null; });
    }
    return this.starting;
  }
  async request(document, action = 'evaluate', options = {}) {
    const worker = await this.start(), id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      try { worker.postMessage({ id, document, action, ...options }); }
      catch (e) { this.pending.delete(id); reject(e); }
    });
  }
  stop(error = new Error('Engine stopped.')) {
    this.epoch++; this.starting = null;
    this.worker?.terminate(); this.worker = null;
    for (const p of this.pending.values()) p.reject(error);
    this.pending.clear();
  }
}
