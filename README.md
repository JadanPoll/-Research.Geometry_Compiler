# Geometry Compiler

A portable browser workspace for practicing 3D modeling and PCB design. The immediate use case is opening an STL at a maker space, inspecting and editing it with familiar controls, and taking the result back to the printer.

See the [engineering engine roadmap](Engineering.Engines.md) for capabilities, candidate solvers and development priorities.

## Open the workspace

Serve this directory as static files. For local development, run

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. A static HTTPS host can serve the same files to an iPad. No build step or account is required. The optional KiCanvas module needs HTTP or HTTPS. The browser needs WebGL for the 3D viewport.

## Transfer existing modeling skills

The motivating experience was opening an STL at a maker space and encountering Blender after learning another modeling application in high school. The workspace helps translate familiar operations into available controls. The earlier application is unknown, so the search accepts general terms such as **resize**, **push/pull** and **frame model**.

Choose **Find action**, search for the operation and select it. The workspace reveals its controls and the corresponding Blender-style shortcut where applicable. Choose **Dimensions** to inspect the mesh bounding box in millimetres. Blender behavior can differ, especially for selection, topology and extrusion.

## 3D model

- Open an ASCII or binary STL, or a saved project. STL coordinates are treated as millimetres.
- Drag to orbit, pinch or scroll to zoom, and shift-drag to pan. Tap to select a face in Face mode.
- Use Move, Rotate, Scale and Extrude face with a numeric amount. Rotation is in degrees, scale is a factor and movement is in millimetres.
- Keyboard shortcuts support a small Blender-style subset. Tab switches Object/Face, G moves, R rotates, S scales and E extrudes a selected face. Type X/Y/Z and a value, then Enter. Escape cancels.
- Export a binary STL or save the editable project as JSON. Undo and redo cover edits.

The editor uses polygon meshes. Imported STL triangles remain individual faces, so extrusion can affect a single triangle. It has no solid-model validity checks, mesh repair, booleans, modifiers or complete Blender compatibility. A visually correct STL still needs inspection in the slicer.

## PCB

The sample board supports dragging and rotating parts, adding two-pin parts with named nets, and routing straight traces between pads on the same net. Route by tapping two pads. Moving a part moves its attached trace endpoints. Check reports disconnected nets and a limited set of pad/trace clearance and board-boundary problems.

This is a single-layer practice model with straight, pad-to-pad traces. It has no schematic capture, arbitrary trace bends, vias, complete DRC, Gerber export or manufacturing signoff. Save the project as JSON for continued practice.

## KiCad files

Expand **KiCad viewer** and open local `.kicad_sch` or `.kicad_pcb` files. The bundled KiCanvas viewer is loaded on demand. Its support for particular file features and mobile browsers varies. It is read-only and does not import files into the practice editor. See [upstream notices](vendor/kicanvas/NOTICE.md).

## AI review and commands

Expand **AI review & commands**, prepare a review and copy it into a chat. Large meshes are summarized; attach the saved project when the full geometry matters. Paste a JSON command or array into the workspace and apply it. A command batch rolls back if an operation fails.

```json
[
  {"op":"move","object":true,"axis":"x","value":5},
  {"op":"rotate","object":true,"axis":"z","value":30}
]
```

CAD operations are `move`, `rotate`, `scale` and `extrude`. Set `object:true` for the whole mesh, or `face` to a zero-based face index. Extrude takes a positive distance in `value`. PCB operations are `movePart` with `id,x,y`, `rotatePart` with `id,degrees`, `route` with `from,to,width`, `addPart` with `id,net1,net2,spacing,x,y`, and `removePart` with `id`.

The same interface is available to local tooling as `window.GeometryWorkspace.review()` and `window.GeometryWorkspace.apply(commands)`. There is no background AI connection or API key. Review commands before applying them.

## Files

| File | Responsibility |
|---|---|
| [actions.js](actions.js) | Search familiar operation names and reveal controls |
| [engine.js](engine.js) | Mesh operations and STL import/export |
| [viewport.js](viewport.js) | WebGL rendering, orbit, zoom and picking |
| [pcb.js](pcb.js) | Practice board, connectivity and clearance checks |
| [app.js](app.js) | Controls, history, local save and AI commands |
| [kicad-viewer.js](kicad-viewer.js) | Optional KiCanvas integration |
| [Browser.Engine_Study.md](Browser.Engine_Study.md) | Source investigation plan and performance decisions |

The workspace saves to browser local storage when available. Save a project file for a portable backup. Use the Performance panel to inspect the last CPU-side mesh rebuild and draw submission times. These exclude GPU execution time.
