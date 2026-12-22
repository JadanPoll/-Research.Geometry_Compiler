// UI adapters bind these commands to the workspace. Keymaps can be replaced independently.
export const commands = {
  'transform.move': 'Move solid',
  'transform.rotate': 'Rotate solid',
  'transform.scale': 'Scale solid uniformly',
  'view.frame': 'Frame model',
  'view.front': 'Front view',
  'view.back': 'Back view',
  'view.right': 'Right view',
  'view.left': 'Left view',
  'view.top': 'Top view',
  'view.bottom': 'Bottom view',
  'view.isometric': 'Isometric view',
  'view.projection': 'Toggle perspective / orthographic',
  'view.orbitLeft': 'Orbit left',
  'view.orbitRight': 'Orbit right',
  'view.orbitUp': 'Orbit up',
  'view.orbitDown': 'Orbit down',
  'history.undo': 'Undo document edit',
  'history.redo': 'Redo document edit',
  'command.search': 'Search commands'
};
export const keymaps = {
  blender: {
    g:'transform.move', r:'transform.rotate', s:'transform.scale',
    home:'view.frame', NumpadDecimal:'view.frame', Numpad1:'view.front', 'ctrl+Numpad1':'view.back',
    Numpad3:'view.right', 'ctrl+Numpad3':'view.left', Numpad7:'view.top', 'ctrl+Numpad7':'view.bottom',
    Numpad5:'view.projection', Numpad4:'view.orbitLeft', Numpad6:'view.orbitRight',
    Numpad8:'view.orbitUp', Numpad2:'view.orbitDown',
    'ctrl+z':'history.undo', 'ctrl+shift+z':'history.redo', F3:'command.search'
  },
  fusion: {
    m:'transform.move', r:'transform.rotate', s:'command.search', F6:'view.frame',
    'ctrl+z':'history.undo', 'ctrl+shift+z':'history.redo', f:'view.frame'
  }
};
export function keyName(e) {
  let key = e.code?.startsWith('Numpad') ? e.code : e.key.length === 1 ? e.key.toLowerCase() :
    e.key === ' ' ? 'space' : e.key.toLowerCase() === 'home' ? 'home' : e.key;
  return (e.ctrlKey || e.metaKey ? 'ctrl+' : '') + (e.altKey ? 'alt+' : '') +
    (e.shiftKey ? 'shift+' : '') + key;
}

// Each UI adapter chooses the commands exposed on its toolbar.
export const toolbars = {
  blender: [
    ['Move','transform.move'], ['Rotate','transform.rotate'], ['Scale','transform.scale'],
    ['Frame','view.frame'], ['Commands','command.search'], ['Undo','history.undo'], ['Redo','history.redo']
  ],
  fusion: [
    ['Move','transform.move'], ['Rotate','transform.rotate'], ['Scale','transform.scale'],
    ['Fit','view.frame'], ['Search','command.search'], ['Undo','history.undo'], ['Redo','history.redo']
  ]
};
