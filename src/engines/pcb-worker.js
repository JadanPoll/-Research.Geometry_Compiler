import { Buffer } from 'buffer/index.js';
import process from 'process/browser.js';
globalThis.Buffer ??= Buffer;
globalThis.process ??= process;
const engine = import('./pcb.js');
let last;
let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  queue = queue.then(async () => {
  try {
    if (data.action === 'gerbers') {
      if (!last) throw new Error('Generate a board first.');
      if (last.issues.length && !data.allowIssues) throw new Error('Resolve reported design errors before exporting.');
      self.postMessage({ id: data.id, result: await (await engine).exportGerbers(last.circuitJson) });
    } else {
      last = null;
      last = await (await engine).evaluatePcb(data.document);
      self.postMessage({ id: data.id, result: last });
    }
  } catch (e) { self.postMessage({ id: data.id, error: e.message || String(e) }); }
  });
};
