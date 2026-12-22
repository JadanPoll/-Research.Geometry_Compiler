import { catalog } from './catalog.js';

export function installGallery(openExample) {
  const panel = document.getElementById('exampleGallery');
  if (!panel) return;
  const list = document.getElementById('exampleCards'), filter = document.getElementById('exampleFilter');
  function render() {
    list.replaceChildren();
    for (const entry of catalog.filter(x => filter.value === 'all' || x.kind === filter.value)) {
      const card = document.createElement('a');
      card.className = 'example-card';
      const link = new URL(location.href); link.hash = 'example=' + encodeURIComponent(entry.id); card.href = link.href;
      const title = document.createElement('strong'), type = document.createElement('small'), desc = document.createElement('span');
      title.textContent = entry.title; type.textContent = entry.kind === 'cad' ? 'Solid CAD' : 'PCB';
      desc.textContent = entry.description; card.append(type, title, desc);
      card.onclick = e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        try { history.replaceState(null, '', card.href); } catch { location.hash = 'example=' + entry.id; return; }
        openExample(entry.id);
        panel.open = false;
      };
      list.append(card);
    }
  }
  function fromHash() {
    const id = new URLSearchParams(location.hash.slice(1)).get('example');
    if (id && catalog.some(x => x.id === id)) { openExample(id); panel.open = false; }
  }
  filter.onchange = render; render();
  window.addEventListener('hashchange', fromHash); fromHash();
}
