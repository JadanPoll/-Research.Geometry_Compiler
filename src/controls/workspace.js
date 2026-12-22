import { commands, keymaps, keyName, toolbars } from './commands.js';

export function installControls({ getSnapshot, restore, getView, getMode, getPivot, isMeshOnly, read, write, generate }) {
  const $ = id => document.getElementById(id);
  if (!$('commandBar')) return null;
  let preset = 'blender', navigation = 'trackpad', bindings = { ...keymaps.blender }, toolbar = toolbars.blender;
  let modal = null, undo = [], redo = [], lastTyping = 0, typingMode = null;
  const tell = text => { $('status').textContent = text; };
  function checkpoint() {
    const state = getSnapshot(), last = undo.at(-1);
    if (!last || last.mode !== state.mode || last.text !== state.text) undo.push(state);
    if (undo.length > 60) undo.shift();
    redo = []; lastTyping = 0;
  }
  function history(direction) {
    const from = direction === 'undo' ? undo : redo, to = direction === 'undo' ? redo : undo;
    if (!from.length) { tell('No document edits to ' + direction + '.'); return; }
    to.push(getSnapshot()); restore(from.pop()); lastTyping = 0;
  }
  function syncNavigation() {
    getView()?.setNavigation({ navigation, keymap: preset });
    $('pcbStage').dataset.navigation = navigation;
  }
  function renderToolbar() {
    const bar = $('commandToolbar'); bar.replaceChildren();
    for (const [label, id] of toolbar) {
      const button = document.createElement('button'); button.textContent = label;
      const keys = Object.entries(bindings).filter(([,v]) => v === id).map(([k]) => k);
      button.title = commands[id] + (keys.length ? ' · ' + keys.join(', ') : '');
      button.onclick = () => execute(id); bar.append(button);
    }
  }
  const validToolbar = t => Array.isArray(t) && t.length > 0 && t.length <= 20 &&
    t.every(row => Array.isArray(row) && row.length === 2 && typeof row[0] === 'string' &&
      row[0].length > 0 && row[0].length <= 32 && typeof row[1] === 'string' && Object.hasOwn(commands,row[1]));
  function setPreset(next, custom, customToolbar) {
    preset = next;
    bindings = { ...(custom || keymaps[next] || keymaps.blender) };
    toolbar = validToolbar(customToolbar) ? customToolbar : toolbars[next];
    $('keymapPreset').value = preset;
    $('keymapText').value = JSON.stringify(bindings, null, 2);
    $('toolbarText').value = JSON.stringify(toolbar, null, 2);
    renderToolbar(); syncNavigation();
  }
  try {
    const saved = JSON.parse(localStorage.getItem('geometry-controls-v1') || 'null');
    if (saved && ['blender','fusion'].includes(saved.preset)) {
      navigation = saved.navigation === 'mouse' ? 'mouse' : 'trackpad';
      const custom = saved.bindings && Object.values(saved.bindings).every(id => id in commands) ? saved.bindings : null;
      setPreset(saved.preset, custom, saved.toolbar);
    }
  } catch {}
  if (!$('keymapText').value) setPreset('blender');
  $('navigationMode').value = navigation; syncNavigation();
  function persist() {
    try { localStorage.setItem('geometry-controls-v1', JSON.stringify({ preset, navigation, bindings, toolbar })); } catch {}
  }
  $('keymapPreset').onchange = e => { setPreset(e.target.value); persist(); };
  $('navigationMode').onchange = e => { navigation = e.target.value; syncNavigation(); persist(); };
  $('applyKeymap').onclick = () => {
    try {
      const map = JSON.parse($('keymapText').value);
      if (!map || Array.isArray(map) || typeof map !== 'object' ||
          !Object.entries(map).every(([k,v]) => k.length < 50 && k.length > 0 && typeof v === 'string' && Object.hasOwn(commands,v)))
        throw new Error('Use key names mapped to listed command IDs.');
      const nextToolbar = JSON.parse($('toolbarText').value);
      if (!validToolbar(nextToolbar)) throw new Error('Toolbar rows need a label and a valid command ID.');
      bindings = { ...map }; toolbar = nextToolbar; renderToolbar(); persist();
      $('keymapStatus').textContent = 'Controls saved.';
    } catch (e) { $('keymapStatus').textContent = e.message; }
  };
  $('resetKeymap').onclick = () => { setPreset(preset); persist(); $('keymapStatus').textContent = 'Preset restored.'; };
  function closeModal() { modal = null; $('transformPanel').hidden = true; }
  function openTransform(kind) {
    if (getMode() !== 'cad') { tell('Open a solid CAD document first.'); return; }
    if (isMeshOnly()) { tell('STL is a mesh preview. Open a solid document to transform CAD features.'); return; }
    const pivot = kind === 'move' ? null : getPivot();
    if (kind !== 'move' && !pivot) { tell('Generate the current solid before rotating or scaling.'); return; }
    try {
      const doc = read();
      if (!Array.isArray(doc.features) || !doc.features.length) throw new Error();
    } catch { tell('Enter a valid CAD feature document first.'); return; }
    modal = { kind, axis: 'x', pivot };
    $('transformTitle').textContent = commands['transform.' + kind];
    $('transformValue').value = '';
    $('transformValue').placeholder = kind === 'scale' ? 'Factor, e.g. 1.5' : kind === 'rotate' ? 'Degrees' : 'Millimetres';
    $('transformAxes').hidden = kind === 'scale';
    $('transformHint').textContent = kind === 'move' ? 'Move along the selected world axis.' : 'Pivot is the model bounds center.';
    $('transformPanel').hidden = false; updateAxes();
    if (matchMedia('(pointer:coarse)').matches) $('transformValue').focus();
  }
  function updateAxes() {
    for (const axis of ['x','y','z']) $('axis' + axis).setAttribute('aria-pressed', modal?.axis === axis);
  }
  function commitTransform() {
    if (!modal) return;
    const raw = $('transformValue').value.trim(), value = Number(raw);
    if (!raw || !Number.isFinite(value) || Math.abs(value) > 1e6 || (modal.kind === 'scale' && value <= 0)) {
      tell('Enter a valid value. Scale must be positive.'); return;
    }
    try {
      const doc = read(), source = doc.output || doc.features.at(-1).id;
      let id = 'edit1', i = 1;
      while (doc.features.some(f => f.id === id)) id = 'edit' + (++i);
      const axis = ['x','y','z'].map(a => a === modal.axis ? 1 : 0);
      let feature;
      if (modal.kind === 'move') feature = { id, op:'translate', source, vector:axis.map(v => v * value) };
      if (modal.kind === 'rotate') feature = { id, op:'rotate', source, angle:value, axis, origin:modal.pivot };
      if (modal.kind === 'scale') feature = { id, op:'scale', source, factor:value, origin:modal.pivot };
      checkpoint(); doc.features.push(feature); doc.output = id;
      write(doc); closeModal(); generate();
    } catch (e) { tell(e.message); }
  }
  for (const axis of ['x','y','z']) $('axis' + axis).onclick = () => { if (modal) { modal.axis = axis; updateAxes(); } };
  $('transformApply').onclick = commitTransform; $('transformCancel').onclick = closeModal;
  function search() {
    $('commandSearchPanel').hidden = false; $('commandQuery').value = ''; renderSearch(); $('commandQuery').focus();
  }
  function renderSearch() {
    const q = $('commandQuery').value.toLowerCase();
    const list = $('commandResults'); list.replaceChildren();
    for (const [id,label] of Object.entries(commands)) {
      if (id === 'command.search' || !(id + ' ' + label).toLowerCase().includes(q)) continue;
      const b = document.createElement('button'); b.textContent = label;
      const shortcut = Object.entries(bindings).find(([,v]) => v === id)?.[0];
      if (shortcut) b.title = shortcut;
      b.onclick = () => { $('commandSearchPanel').hidden = true; execute(id); };
      list.append(b);
    }
  }
  function execute(id) {
    if (id.startsWith('transform.')) return openTransform(id.split('.')[1]);
    if (id === 'command.search') return search();
    if (id.startsWith('history.')) return history(id.split('.')[1]);
    if (getMode() !== 'cad') return;
    const view = getView(); if (!view) return;
    const action = id.split('.')[1];
    if (action === 'frame') view.fit(view.mesh);
    else if (action === 'projection') view.toggleProjection();
    else if (action.startsWith('orbit')) {
      const delta = { orbitLeft:[19,0], orbitRight:[-19,0], orbitUp:[0,-19], orbitDown:[0,19] }[action];
      if (delta) view.orbit(...delta);
    } else view.setView(action);
  }
  document.querySelectorAll('[data-command]').forEach(b => b.onclick = () => execute(b.dataset.command));
  $('commandQuery').oninput = renderSearch;
  $('closeCommandSearch').onclick = () => { $('commandSearchPanel').hidden = true; };
  $('commandIds').textContent = Object.entries(commands).map(([id,label]) => id + '  —  ' + label).join('\n');
  const editor = $('document');
  editor.addEventListener('beforeinput', () => {
    const now = Date.now();
    if (now - lastTyping > 700 || typingMode !== getMode()) checkpoint();
    lastTyping = now; typingMode = getMode();
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented) return;
    const target = e.target, typing = target instanceof Element && (target.matches('input,textarea,select') || target.isContentEditable);
    if (modal) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key === 'Enter') { e.preventDefault(); commitTransform(); return; }
      if (target === $('transformValue')) return;
      if (['x','y','z'].includes(e.key.toLowerCase()) && modal.kind !== 'scale') {
        e.preventDefault(); modal.axis = e.key.toLowerCase(); updateAxes(); return;
      }
      if (/^[0-9.\-]$/.test(e.key)) { e.preventDefault(); $('transformValue').value += e.key; }
      else if (e.key === 'Backspace') { e.preventDefault(); $('transformValue').value = $('transformValue').value.slice(0,-1); }
      return;
    }
    if (e.key === 'Escape' && !$('commandSearchPanel').hidden) { $('commandSearchPanel').hidden = true; return; }
    if (typing || e.repeat && !e.key.startsWith('Arrow')) return;
    const id = bindings[keyName(e)];
    if (id) { e.preventDefault(); execute(id); }
  });
  return { checkpoint, execute };
}
