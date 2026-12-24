import '../diagnostics.js';
import '../../engine.js';
import '../../viewport.js';
import '../workbench.js';
import './repository.js';
window.addEventListener('runtime-progress', ({ detail }) => {
  const status = document.getElementById('status');
  if (status && !document.getElementById('cancel').disabled) status.textContent = detail;
});
