// Browse public GitHub repositories at a fixed commit. Repository content is displayed as text.
const byId = id => document.getElementById(id);
const encodePath = path => path.split('/').map(encodeURIComponent).join('/');
let session = null, selected = null, previewBytes = null, serial = 0, meshView = null;
const treeCache = new Map();
function message(text) { byId('repoStatus').textContent = text; }
async function api(path) {
  const response = await fetch('https://api.github.com' + path, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) {
    if (response.status === 403 || response.status === 429) throw new Error('GitHub API rate limit or access restriction. Try again later.');
    throw new Error('GitHub API returned ' + response.status + '. Check the public repository and ref.');
  }
  return response.json();
}
function parseInput(value) {
  let text = value.trim();
  if (!text) throw new Error('Enter a GitHub repository URL or owner/repo.');
  if (!/^https?:\/\//i.test(text)) text = 'https://github.com/' + text;
  const url = new URL(text);
  if (url.hostname !== 'github.com' || url.username || url.password) throw new Error('Use a github.com repository URL.');
  const pieces = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  if (pieces.length < 2 || !/^[\w.-]+$/.test(pieces[0]) || !/^[\w.-]+$/.test(pieces[1])) throw new Error('Invalid repository URL.');
  const [owner, repoRaw, kind, ...rest] = pieces;
  const repo = repoRaw.replace(/\.git$/, '');
  if (kind && !['tree', 'blob'].includes(kind)) throw new Error('Use a repository, tree or blob URL.');
  return { owner, repo, kind, rest, ref: url.searchParams.get('ref') };
}
async function getTree(sha) {
  const key = session.owner + '/' + session.repo + '/' + sha;
  if (!treeCache.has(key)) {
    const result = await api('/repos/' + session.owner + '/' + session.repo + '/git/trees/' + sha);
    if (result.truncated) throw new Error('This directory exceeds GitHub’s tree response limit.');
    treeCache.set(key, result.tree);
  }
  return treeCache.get(key);
}
function clearPreview() {
  selected = null; previewBytes = null;
  byId('repoPreview').hidden = true;
  byId('repoFrame').hidden = true; byId('repoFrame').removeAttribute('srcdoc');
  byId('repoCanvas').hidden = true; byId('repoSource').hidden = true;
}
async function directory(path, ticket = ++serial) {
  clearPreview();
  message('Loading repository…');
  let sha = session.tree, entries = await getTree(sha);
  for (const segment of path.split('/').filter(Boolean)) {
    const dir = entries.find(e => e.path === segment && e.type === 'tree');
    if (!dir) throw new Error('Directory not found at this commit.');
    sha = dir.sha; entries = await getTree(sha);
  }
  if (ticket !== serial) return;
  session.path = path;
  const root = byId('repoPath'); root.replaceChildren();
  const crumbs = ['', ...path.split('/').filter(Boolean)];
  crumbs.forEach((segment, i) => {
    const button = document.createElement('button');
    button.textContent = i ? segment : session.repo;
    button.onclick = () => navigate(crumbs.slice(1, i + 1).join('/'));
    root.append(button);
  });
  const list = byId('repoList'); list.replaceChildren();
  const sorted = entries.slice().sort((a, b) => (a.type === 'tree' ? 0 : 1) - (b.type === 'tree' ? 0 : 1) || a.path.localeCompare(b.path));
  for (const entry of sorted) {
    const button = document.createElement('button');
    button.textContent = (entry.type === 'tree' ? '▸ ' : '') + entry.path;
    button.onclick = () => {
      const full = [path, entry.path].filter(Boolean).join('/');
      if (entry.type === 'tree') navigate(full);
      else if (entry.type === 'blob' && entry.mode !== '120000') preview(full, entry);
      else message('Submodules and symbolic links are not opened.');
    };
    list.append(button);
  }
  message(sorted.length + ' entries · ' + session.sha.slice(0, 12));
}
function navigate(path) {
  const ticket = ++serial;
  directory(path, ticket).catch(e => { if (ticket === serial) message(e.message); });
}
async function bytesFor(path, entry) {
  if ((entry.size || 0) > 20000000) throw new Error('Files larger than 20 MB are not opened here.');
  const url = 'https://raw.githubusercontent.com/' + session.owner + '/' + session.repo + '/' + session.sha + '/' + encodePath(path);
  const response = await fetch(url);
  if (!response.ok) throw new Error('File download failed (' + response.status + ').');
  return response.arrayBuffer();
}
async function preview(path, entry) {
  const ticket = ++serial;
  clearPreview(); message('Loading ' + path + '…');
  try {
    const bytes = await bytesFor(path, entry);
    if (ticket !== serial) return;
    selected = path; previewBytes = bytes;
    byId('repoPreview').hidden = false;
    byId('repoName').textContent = path;
    const stl = /\.stl$/i.test(path), engineering = /\.(stl|step|stp|json)$/i.test(path);
    const html = /\.html?$/i.test(path);
    byId('repoOpen').hidden = !engineering;
    byId('repoRender').hidden = !html;
    byId('repoDownload').hidden = false;
    if (stl) {
      byId('repoCanvas').hidden = false;
      if (!meshView) meshView = new Viewport(byId('repoCanvas'), () => {}, message);
      const mesh = Geometry.parseSTL(bytes);
      meshView.update(mesh, null); meshView.fit(mesh);
      requestAnimationFrame(() => meshView.drawSoon());
    } else if (/\.(md|txt|js|mjs|ts|tsx|jsx|json|html?|css|ya?ml|toml|py|c|h|cpp|hpp|v|sv|vhd|sh|xml|svg|csv|kicad_sch|kicad_pcb)$/i.test(path) && bytes.byteLength < 1500000) {
      byId('repoSource').textContent = new TextDecoder().decode(bytes);
      byId('repoSource').hidden = false;
    } else {
      byId('repoSource').textContent = 'Binary or large file. Download to inspect it.';
      byId('repoSource').hidden = false;
    }
    message('Opened at ' + session.sha.slice(0, 12));
  } catch (e) { if (ticket === serial) message(e.message); }
}
async function connect(value) {
  const ticket = ++serial;
  clearPreview(); byId('repoList').replaceChildren(); byId('repoPath').replaceChildren();
  session = null; message('Connecting to GitHub…');
  try {
    const input = parseInput(value);
    const base = '/repos/' + encodeURIComponent(input.owner) + '/' + encodeURIComponent(input.repo);
    const repo = await api(base);
    let ref = input.ref || repo.default_branch, rest = input.rest.slice();
    if (input.kind && !input.ref) {
      const defaultParts = repo.default_branch.split('/');
      if (rest.slice(0, defaultParts.length).join('/') === repo.default_branch) rest.splice(0, defaultParts.length);
      else ref = rest.shift();
    } else if (input.kind && input.ref) {
      if (rest.slice(0, ref.split('/').length).join('/') === ref) rest.splice(0, ref.split('/').length);
    }
    if (!ref) throw new Error('Missing branch or commit.');
    const commit = await api(base + '/commits/' + encodeURIComponent(ref));
    if (ticket !== serial) return;
    session = { owner: input.owner, repo: input.repo, sha: commit.sha, tree: commit.commit.tree.sha, path: '' };
    const full = rest.join('/');
    if (input.kind === 'blob' && full) {
      const segments = rest.slice(), file = segments.pop();
      await directory(segments.join('/'), ticket);
      if (ticket !== serial) return;
      const tree = await getTree(session.tree);
      let entries = tree;
      for (const segment of segments) {
        const dir = entries.find(e => e.path === segment && e.type === 'tree');
        if (!dir) throw new Error('Directory not found.');
        entries = await getTree(dir.sha);
      }
      const entry = entries.find(e => e.path === file && e.type === 'blob' && e.mode !== '120000');
      if (!entry) throw new Error('File not found.');
      await preview(full, entry);
    } else await directory(full, ticket);
  } catch (e) { if (ticket === serial) message(e.message); }
}
byId('repoForm').onsubmit = e => { e.preventDefault(); connect(byId('repoUrl').value); };
byId('repoOpen').onclick = () => { if (selected && previewBytes) window.openEngineeringFile(selected, previewBytes); };
byId('repoDownload').onclick = () => {
  if (!selected || !previewBytes) return;
  const url = URL.createObjectURL(new Blob([previewBytes]));
  const a = document.createElement('a'); a.href = url; a.download = selected.split('/').pop(); a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
byId('repoRender').onclick = () => {
  if (!selected || !previewBytes) return;
  const base = 'https://cdn.jsdelivr.net/gh/' + session.owner + '/' + session.repo + '@' + session.sha + '/' + encodePath(selected).replace(/[^/]*$/, '');
  const frame = byId('repoFrame');
  frame.srcdoc = '<base href="' + base + '">' + new TextDecoder().decode(previewBytes);
  frame.hidden = false;
};
const initial = new URL(location.href).searchParams.get('repo');
if (initial) {
  byId('repoPanel').open = true;
  byId('repoUrl').value = initial;
  connect(initial);
}
