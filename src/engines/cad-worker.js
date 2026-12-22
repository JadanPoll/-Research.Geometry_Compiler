import * as replicad from 'replicad';
import initOpenCascade from 'replicad-opencascadejs';
import wasmUrl from 'replicad-opencascadejs/wasm?url';
import { evaluateCad } from './cad.js';
let ready;
function initialize() {
  if (!ready) ready = initOpenCascade({ locateFile: () => wasmUrl }).then(oc => replicad.setOC(oc)).catch(e => { ready = null; throw e; });
  return ready;
}
let queue = Promise.resolve();
self.onmessage = ({ data }) => {
  queue = queue.then(async () => {
  try {
    await initialize();
    self.postMessage({ id: data.id, result: await evaluateCad(replicad, data.document) });
  } catch (e) { self.postMessage({ id: data.id, error: e.message || String(e) }); }
  });
};
